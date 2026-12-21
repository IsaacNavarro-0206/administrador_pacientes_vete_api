import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Types } from 'mongoose';
import type { VetDocument } from '../veterinarios/entities/veterinario.entity.js';
import { Patient } from './entities/patient.entity.js';
import { PatientsService } from './patients.service.js';

describe('PatientsService.findOne', () => {
  const exec = vi.fn();
  const vet = { _id: new Types.ObjectId() } as VetDocument;
  const id = new Types.ObjectId().toString();
  let service: PatientsService;

  beforeEach(async () => {
    exec.mockReset();
    const module = await Test.createTestingModule({
      providers: [
        PatientsService,
        {
          provide: getModelToken(Patient.name),
          useValue: { findById: () => ({ exec }) },
        },
      ],
    }).compile();

    service = module.get(PatientsService);
  });

  it('returns own patient', async () => {
    const paciente = { veterinario: vet._id };
    exec.mockResolvedValue(paciente);
    expect(await service.findOne(vet, id)).toBe(paciente);
  });

  it('rejects a patient of another vet or without a vet', async () => {
    for (const veterinario of [new Types.ObjectId(), undefined]) {
      exec.mockResolvedValue({ veterinario });
      await expect(service.findOne(vet, id)).rejects.toThrow(
        ForbiddenException,
      );
    }
  });

  it('responds 404 when it does not exist or the id is invalid', async () => {
    exec.mockResolvedValue(null);
    await expect(service.findOne(vet, id)).rejects.toThrow(NotFoundException);
    await expect(service.findOne(vet, 'x')).rejects.toThrow(NotFoundException);
  });
});
