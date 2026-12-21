import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { isDuplicateKeyError } from '../common/duplicate-key.js';
import { CreateVetDto } from './dto/create-vet.dto.js';
import { UpdateVetDto } from './dto/update-vet.dto.js';
import { Vet, type VetDocument } from './entities/vet.entity.js';

@Injectable()
export class VetsService {
  constructor(
    @InjectModel(Vet.name)
    private readonly vetModel: Model<Vet>,
  ) {}

  async create(createVetDto: CreateVetDto): Promise<VetDocument> {
    try {
      return await this.vetModel.create(createVetDto);
    } catch (error) {
      // Two simultaneous sign-ups can both pass the previous email check
      if (isDuplicateKeyError(error)) {
        throw new BadRequestException({ msg: 'User already registered' });
      }
      throw error;
    }
  }

  findByEmail(email: string): Promise<VetDocument | null> {
    return this.vetModel.findOne({ email }).exec();
  }

  findByToken(token: string): Promise<VetDocument | null> {
    return this.vetModel.findOne({ token }).exec();
  }

  findById(id: string): Promise<VetDocument | null> {
    return this.vetModel.findById(id).exec();
  }

  // Authenticated vet's data, without sensitive fields
  findProfile(id: string): Promise<VetDocument | null> {
    return this.vetModel
      .findById(id)
      .select('-password -token -confirmado')
      .exec();
  }

  async updateProfile(
    id: string,
    vetId: string,
    dto: UpdateVetDto,
  ): Promise<VetDocument> {
    if (id !== vetId) {
      throw new ForbiddenException({ msg: 'Action not allowed' });
    }

    const vet = await this.findById(id);
    if (!vet) {
      throw new BadRequestException({ msg: 'Something went wrong' });
    }

    if (vet.email !== dto.email && (await this.findByEmail(dto.email))) {
      throw new ForbiddenException({ msg: 'That email is already registered' });
    }

    vet.name = dto.name;
    vet.email = dto.email;
    vet.web = dto.web;
    vet.phoneNumber = dto.phoneNumber;

    try {
      return await vet.save();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ForbiddenException({
          msg: 'That email is already registered',
        });
      }
      throw error;
    }
  }
}
