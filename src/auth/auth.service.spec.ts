import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcrypt';
import { MailService } from '../mail/mail.service.js';
import { VeterinariosService } from '../veterinarios/veterinarios.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService.login', () => {
  const findByEmail = vi.fn();
  const credentials = { email: 'ana@test.com', password: 'secreto' };
  let service: AuthService;

  beforeEach(async () => {
    findByEmail.mockReset();
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: VeterinariosService, useValue: { findByEmail } },
        { provide: JwtService, useValue: { signAsync: async () => 'jwt' } },
        { provide: MailService, useValue: {} },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  const vet = async (confirmado: boolean) => ({
    _id: '1',
    id: '1',
    nombre: 'Ana',
    email: credentials.email,
    password: await bcrypt.hash(credentials.password, 4),
    confirmado,
  });

  it('rejects an unknown user', async () => {
    findByEmail.mockResolvedValue(null);
    await expect(service.login(credentials)).rejects.toThrow(NotFoundException);
  });

  it('rejects an unconfirmed account', async () => {
    findByEmail.mockResolvedValue(await vet(false));
    await expect(service.login(credentials)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects a wrong password', async () => {
    findByEmail.mockResolvedValue(await vet(true));
    await expect(
      service.login({ ...credentials, password: 'otro' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('returns the user data and the JWT', async () => {
    findByEmail.mockResolvedValue(await vet(true));
    expect(await service.login(credentials)).toEqual({
      _id: '1',
      nombre: 'Ana',
      email: credentials.email,
      token: 'jwt',
    });
  });
});
