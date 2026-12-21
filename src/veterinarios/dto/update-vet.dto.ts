import { OmitType } from '@nestjs/swagger';
import { CreateVetDto } from './create-vet.dto.js';

// The password is changed in PUT /veterinarios/actualizar-password
export class UpdateVetDto extends OmitType(CreateVetDto, [
  'password',
] as const) {}
