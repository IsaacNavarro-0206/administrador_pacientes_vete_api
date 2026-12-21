import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, type Model } from 'mongoose';
import type { VetDocument } from '../veterinarios/entities/veterinario.entity.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { UpdatePatientDto } from './dto/update-patient.dto.js';
import { Patient, type PatientDocument } from './entities/patient.entity.js';

@Injectable()
export class PatientsService {
  constructor(
    @InjectModel(Patient.name)
    private readonly patientModel: Model<Patient>,
  ) {}

  create(vet: VetDocument, dto: CreatePatientDto): Promise<PatientDocument> {
    return this.patientModel.create({
      name: dto.name,
      owner: dto.owner,
      email: dto.email,
      symptoms: dto.symptoms,
      dischargeDate: dto.dischargeDate ?? undefined,
      vet: vet._id,
    });
  }

  findAll(vet: VetDocument): Promise<PatientDocument[]> {
    return this.patientModel.find({ vet: vet._id }).exec();
  }

  async findOne(
    veterinario: VetDocument,
    id: string,
  ): Promise<PatientDocument> {
    const patient = isValidObjectId(id)
      ? await this.patientModel.findById(id).exec()
      : null;

    if (!patient) {
      throw new NotFoundException({ msg: 'Not found' });
    }

    if (!veterinario._id.equals(patient.vet)) {
      throw new ForbiddenException({ msg: 'Action not allowed' });
    }

    return patient;
  }

  async update(
    vet: VetDocument,
    id: string,
    dto: UpdatePatientDto,
  ): Promise<PatientDocument> {
    const patient = await this.findOne(vet, id);

    patient.name = dto.name ?? patient.name;
    patient.owner = dto.owner ?? patient.owner;
    patient.email = dto.email ?? patient.email;
    patient.dischargeDate = dto.dischargeDate ?? patient.dischargeDate;
    patient.symptoms = dto.symptoms ?? patient.symptoms;

    return patient.save();
  }

  async remove(vet: VetDocument, id: string) {
    const patient = await this.findOne(vet, id);
    await patient.deleteOne();

    return { msg: 'Patient deleted' };
  }
}
