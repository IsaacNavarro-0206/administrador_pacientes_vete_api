import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { generateToken } from '../common/generate-token.js';
import { MailService } from '../mail/mail.service.js';
import { CreateVetDto } from '../veterinarios/dto/create-vet.dto.js';
import { VetsService } from '../veterinarios/vets.service.js';
import { UpdatePasswordDto } from './dto/update-password.dto.js';
import { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly vetsService: VetsService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
  ) {}

  async register(dto: CreateVetDto) {
    if (await this.vetsService.findByEmail(dto.email)) {
      throw new BadRequestException({ msg: 'User already registered' });
    }

    const vet = await this.vetsService.create(dto);

    // Not awaited, so that sending does not delay the response
    void this.mailService.sendConfirmation({
      nombre: vet.name,
      email: vet.email,
      token: vet.token!,
    });

    return vet;
  }

  async confirm(token: string) {
    const vet = await this.vetsService.findByToken(token);
    if (!vet) {
      throw new NotFoundException({ msg: 'Invalid token' });
    }

    vet.token = null;
    vet.confirmed = true;
    await vet.save();

    return { msg: 'User confirmed successfully' };
  }

  async login({ email, password }: LoginDto) {
    const vet = await this.vetsService.findByEmail(email);
    if (!vet) {
      throw new NotFoundException({ msg: 'User does not exist' });
    }

    if (!vet.confirmed) {
      throw new ForbiddenException({
        msg: 'Your account has not been confirmed yet',
      });
    }

    if (!(await bcrypt.compare(password, vet.password))) {
      throw new ForbiddenException({ msg: 'Incorrect password' });
    }

    return {
      _id: vet._id,
      name: vet.name,
      email: vet.email,
      token: await this.jwtService.signAsync({ id: vet.id }),
    };
  }

  async forgotPassword(email: string) {
    const vet = await this.vetsService.findByEmail(email);
    if (!vet) {
      throw new BadRequestException({ msg: 'User does not exist' });
    }

    const token = generateToken();
    vet.token = token;
    await vet.save();

    void this.mailService.sendPasswordReset({
      nombre: vet.name,
      email: vet.email,
      token,
    });

    return { msg: 'We have sent an email with the instructions' };
  }

  async checkResetToken(token: string) {
    if (!(await this.vetsService.findByToken(token))) {
      throw new BadRequestException({ msg: 'Invalid token' });
    }

    return { msg: 'The token is valid and the user exists' };
  }

  async resetPassword(token: string, password: string) {
    const vet = await this.vetsService.findByToken(token);
    if (!vet) {
      throw new BadRequestException({ msg: 'Something went wrong' });
    }

    vet.token = null;
    vet.password = password;
    await vet.save();

    return { msg: 'Password changed successfully' };
  }

  async updatePassword(
    id: string,
    { currentPassword, newPassword }: UpdatePasswordDto,
  ) {
    const vet = await this.vetsService.findById(id);
    if (!vet) {
      throw new BadRequestException({ msg: 'Something went wrong' });
    }

    if (!(await bcrypt.compare(currentPassword, vet.password))) {
      throw new BadRequestException({
        msg: 'The current password is incorrect',
      });
    }

    vet.password = newPassword;
    await vet.save();

    return { msg: 'Password updated' };
  }
}
