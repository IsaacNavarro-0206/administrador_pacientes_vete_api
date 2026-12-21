import { Test } from '@nestjs/testing';
import { PatientsController } from './patients.controller.js';
import { PatientsService } from './patients.service.js';

describe('PatientsController', () => {
  it('should be defined', async () => {
    const module = await Test.createTestingModule({
      controllers: [PatientsController],
      providers: [{ provide: PatientsService, useValue: {} }],
    }).compile();

    expect(module.get(PatientsController)).toBeDefined();
  });
});
