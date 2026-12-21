import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentVet } from '../auth/decorators/current-vet.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth/jwt-auth.guard.js';
import type { VetDocument } from '../veterinarios/entities/veterinario.entity.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { UpdatePatientDto } from './dto/update-patient.dto.js';
import { PatientsService } from './patients.service.js';

@Controller('pacientes')
@UseGuards(JwtAuthGuard)
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Post()
  @HttpCode(200)
  create(
    @CurrentVet() veterinario: VetDocument,
    @Body() createPacienteDto: CreatePatientDto,
  ) {
    return this.patientsService.create(veterinario, createPacienteDto);
  }

  @Get()
  findAll(@CurrentVet() veterinario: VetDocument) {
    return this.patientsService.findAll(veterinario);
  }

  @Get(':id')
  findOne(@CurrentVet() veterinario: VetDocument, @Param('id') id: string) {
    return this.patientsService.findOne(veterinario, id);
  }

  @Put(':id')
  update(
    @CurrentVet() veterinario: VetDocument,
    @Param('id') id: string,
    @Body() updatePatientDto: UpdatePatientDto,
  ) {
    return this.patientsService.update(veterinario, id, updatePatientDto);
  }

  @Delete(':id')
  remove(@CurrentVet() veterinario: VetDocument, @Param('id') id: string) {
    return this.patientsService.remove(veterinario, id);
  }
}
