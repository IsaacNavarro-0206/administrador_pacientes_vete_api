import { randomBytes } from 'node:crypto';

export const generateToken = (): string => randomBytes(24).toString('hex');
