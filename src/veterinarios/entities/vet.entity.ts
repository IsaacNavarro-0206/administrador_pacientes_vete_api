import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import bcrypt from 'bcrypt';
import type { HydratedDocument } from 'mongoose';
import { generateToken } from '../../common/generate-token.js';

export type VetDocument = HydratedDocument<Vet>;

@Schema({
  timestamps: true,
  toJSON: {
    // The hash and the token must never appear in a response
    transform: (_doc, ret: Record<string, unknown>) => {
      delete ret.password;
      delete ret.token;

      return ret;
    },
  },
})
export class Vet {
  @Prop({ type: String, required: true, trim: true })
  name: string;

  @Prop({ type: String, required: true })
  password: string;

  @Prop({ type: String, required: true, unique: true, trim: true })
  email: string;

  @Prop({ type: String, default: null, trim: true })
  phoneNumber?: string | null;

  @Prop({ type: String, default: null })
  web?: string | null;

  // Used both to confirm the account and to reset the password.
  // Pass the function (not its result) to generate one per document.
  @Prop({ type: String, default: generateToken })
  token: string | null;

  @Prop({ type: Boolean, default: false })
  confirmed: boolean;
}

export const VetSchema = SchemaFactory.createForClass(Vet);

VetSchema.pre('save', async function () {
  // Avoid hashing an already hashed password again
  if (!this.isModified('password')) return;

  this.password = await bcrypt.hash(this.password, 10);
});
