import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import {
  type HydratedDocument,
  Schema as MongooseSchema,
  Types,
} from 'mongoose';
import { Veterinario } from '../../veterinarios/entities/veterinario.entity.js';

export type PatientDocument = HydratedDocument<Patient>;

@Schema({ timestamps: true })
export class Patient {
  @Prop({ type: String, required: true })
  name: string;

  @Prop({ type: String, required: true })
  owner: string;

  @Prop({ type: String, required: true })
  email: string;

  // Pass the function (not its result) to use each record's own date
  @Prop({ type: Date, required: true, default: Date.now })
  dischargeDate: Date;

  @Prop({ type: String, required: true })
  symptoms: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: Veterinario.name })
  vet: Types.ObjectId;
}

export const PatientSchema = SchemaFactory.createForClass(Patient);
