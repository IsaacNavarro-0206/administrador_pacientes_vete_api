import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { CurrentVet } from '../auth/decorators/current-vet.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard.js';
import { UpdateVetDto } from './dto/update-vet.dto.js';
import type { VetDocument } from './entities/vet.entity.js';
import { VetsService } from './vets.service.js';

@Controller('veterinarios')
@UseGuards(JwtAuthGuard)
export class VetsController {
  constructor(private readonly vetsService: VetsService) {}

  @Get('perfil')
  perfil(@CurrentVet() vet: VetDocument) {
    return vet;
  }

  @Put('perfil/:id')
  updateProfile(
    @Param('id') id: string,
    @CurrentVet() vet: VetDocument,
    @Body() updateVetDto: UpdateVetDto,
  ) {
    return this.vetsService.updateProfile(id, vet.id, updateVetDto);
  }
}
