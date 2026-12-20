import { PickType } from '@nestjs/swagger';
import { LoginDto } from './login.dto.js';

export class ResetPasswordDto extends PickType(LoginDto, [
  'password',
] as const) {}
