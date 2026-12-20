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
import { CreateVeterinarioDto } from '../veterinarios/dto/create-veterinario.dto.js';
import { VeterinariosService } from '../veterinarios/veterinarios.service.js';
import { UpdatePasswordDto } from './dto/update-password.dto.js';
import { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly veterinariosService: VeterinariosService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
  ) {}

  async register(dto: CreateVeterinarioDto) {
    if (await this.veterinariosService.findByEmail(dto.email)) {
      throw new BadRequestException({ msg: 'User already registered' });
    }

    const veterinario = await this.veterinariosService.create(dto);

    // Not awaited, so that sending does not delay the response
    void this.mailService.sendConfirmation({
      nombre: veterinario.nombre,
      email: veterinario.email,
      token: veterinario.token!,
    });

    return veterinario;
  }

  async confirm(token: string) {
    const veterinario = await this.veterinariosService.findByToken(token);
    if (!veterinario) {
      throw new NotFoundException({ msg: 'Invalid token' });
    }

    veterinario.token = null;
    veterinario.confirmado = true;
    await veterinario.save();

    return { msg: 'User confirmed successfully' };
  }

  async login({ email, password }: LoginDto) {
    const veterinario = await this.veterinariosService.findByEmail(email);
    if (!veterinario) {
      throw new NotFoundException({ msg: 'User does not exist' });
    }

    if (!veterinario.confirmado) {
      throw new ForbiddenException({
        msg: 'Your account has not been confirmed yet',
      });
    }

    if (!(await bcrypt.compare(password, veterinario.password))) {
      throw new ForbiddenException({ msg: 'Incorrect password' });
    }

    return {
      _id: veterinario._id,
      nombre: veterinario.nombre,
      email: veterinario.email,
      token: await this.jwtService.signAsync({ id: veterinario.id }),
    };
  }

  async forgotPassword(email: string) {
    const veterinario = await this.veterinariosService.findByEmail(email);
    if (!veterinario) {
      throw new BadRequestException({ msg: 'User does not exist' });
    }

    const token = generateToken();
    veterinario.token = token;
    await veterinario.save();

    void this.mailService.sendPasswordReset({
      nombre: veterinario.nombre,
      email: veterinario.email,
      token,
    });

    return { msg: 'We have sent an email with the instructions' };
  }

  async checkResetToken(token: string) {
    if (!(await this.veterinariosService.findByToken(token))) {
      throw new BadRequestException({ msg: 'Invalid token' });
    }

    return { msg: 'The token is valid and the user exists' };
  }

  async resetPassword(token: string, password: string) {
    const veterinario = await this.veterinariosService.findByToken(token);
    if (!veterinario) {
      throw new BadRequestException({ msg: 'Something went wrong' });
    }

    veterinario.token = null;
    veterinario.password = password;
    await veterinario.save();

    return { msg: 'Password changed successfully' };
  }

  async updatePassword(
    id: string,
    { currentPassword, newPassword }: UpdatePasswordDto,
  ) {
    const veterinario = await this.veterinariosService.findById(id);
    if (!veterinario) {
      throw new BadRequestException({ msg: 'Something went wrong' });
    }

    if (!(await bcrypt.compare(currentPassword, veterinario.password))) {
      throw new BadRequestException({
        msg: 'The current password is incorrect',
      });
    }

    veterinario.password = newPassword;
    await veterinario.save();

    return { msg: 'Password updated' };
  }
}
