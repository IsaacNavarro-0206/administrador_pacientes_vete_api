import { Type } from 'class-transformer';
import {
  IsDate,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';

export class CreatePatientDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  name: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  owner: string;

  @Trim()
  @IsEmail()
  email: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  dischargeDate?: Date | null;

  @Trim()
  @IsString()
  @IsNotEmpty()
  symptoms: string;
}
