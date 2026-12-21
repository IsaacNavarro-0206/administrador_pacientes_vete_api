import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';

export class CreateVetDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  name: string;

  @Trim()
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @Trim()
  @IsOptional()
  @IsString()
  phoneNumber?: string | null;

  @IsOptional()
  @IsString()
  web?: string | null;
}
