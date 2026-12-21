import { MailerService } from '@nestjs-modules/mailer';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Model } from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { Vet } from '../src/veterinarios/entities/vet.entity.js';

describe('Vets and auth (e2e)', () => {
  let app: INestApplication<App>;
  let model: Model<Vet>;
  const sendMail = vi.fn().mockResolvedValue({});
  const ana = { nombre: 'Ana', email: 'ana@test.com', password: 'secreto' };
  const luis = { nombre: 'Luis', email: 'luis@test.com', password: 'secreto' };

  const api = () => request(app.getHttpServer());
  const inDb = async (email: string) => (await model.findOne({ email }))!;
  const login = (email: string, password: string) =>
    api().post('/veterinarios/login').send({ email, password });
  const bearer = async (email = ana.email, password = ana.password) =>
    `Bearer ${(await login(email, password).expect(200)).body.token}`;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailerService)
      .useValue({ sendMail })
      .compile();

    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    model = module.get(getModelToken(Vet.name));
    await model.init();
  });

  beforeEach(async () => {
    sendMail.mockClear();
    await model.deleteMany({});
    await api().post('/veterinarios').send(ana).expect(200);
    await api().post('/veterinarios').send(luis).expect(200);
    await model.updateOne({ email: ana.email }, { confirmado: true });
  });

  afterAll(async () => {
    await model?.deleteMany({});
    await app?.close();
  });

  it('registers without exposing secrets or accepting extra fields', async () => {
    const { body } = await api()
      .post('/veterinarios')
      .send({ ...ana, email: ' eva@test.com ', confirmado: true })
      .expect(200);

    expect(body).toMatchObject({ email: 'eva@test.com', confirmado: false });
    expect(body).not.toHaveProperty('password');
    expect(body).not.toHaveProperty('token');

    const eva = await inDb('eva@test.com');
    expect(eva.password).toMatch(/^\$2b\$10\$/);
    expect(eva.token).not.toBe((await inDb(luis.email)).token);
    expect(sendMail.mock.lastCall![0].html).toContain(
      `http://front.test/confirmar/${eva.token}`,
    );
  });

  it('rejects duplicate emails and invalid data with { msg }', async () => {
    await api()
      .post('/veterinarios')
      .send(ana)
      .expect(400, { msg: 'User already registered' });
    const { body } = await api()
      .post('/veterinarios/login')
      .send({ email: { $ne: null }, password: 'x' })
      .expect(400);
    expect(body.msg).toEqual(expect.any(String));
  });

  it('confirms the account and allows login', async () => {
    await login(luis.email, luis.password).expect(403);
    const { token } = await inDb(luis.email);

    await api().get(`/veterinarios/confirmar/${token}`).expect(200);
    await api().get(`/veterinarios/confirmar/${token}`).expect(404);

    // Confirming must not hash the password again
    const { body } = await login(luis.email, luis.password).expect(200);
    expect(Object.keys(body).sort()).toEqual([
      '_id',
      'email',
      'nombre',
      'token',
    ]);
  });

  it('rejects wrong credentials', async () => {
    await login('nadie@test.com', 'x').expect(404, {
      msg: 'User does not exist',
    });
    await login(ana.email, 'x').expect(403, {
      msg: 'Incorrect password',
    });
  });

  it('resets the password with a single-use token', async () => {
    await api()
      .post('/veterinarios/olvide-password')
      .send({ email: ana.email })
      .expect(200);
    const url = `/veterinarios/olvide-password/${(await inDb(ana.email)).token}`;

    await api().get(url).expect(200);
    await api().post(url).send({ password: 'nuevo' }).expect(200);
    await api().get(url).expect(400);
    await api().post(url).send({ password: 'otro' }).expect(400);
    await login(ana.email, ana.password).expect(403);
    await login(ana.email, 'nuevo').expect(200);
  });

  it('protects the private area', async () => {
    const orphan = app
      .get(JwtService, { strict: false })
      .sign({ id: '64b000000000000000000000' });

    await api().get('/veterinarios/perfil').expect(403);
    for (const token of ['basura', orphan]) {
      await api()
        .get('/veterinarios/perfil')
        .set('Authorization', `Bearer ${token}`)
        .expect(403, { msg: 'Invalid or missing token' });
    }
  });

  it('returns and updates own profile', async () => {
    const auth = await bearer();
    const { body: perfil } = await api()
      .get('/veterinarios/perfil')
      .set('Authorization', auth)
      .expect(200);
    expect(perfil).toMatchObject({ nombre: 'Ana', email: ana.email });
    for (const field of ['password', 'token', 'confirmado']) {
      expect(perfil).not.toHaveProperty(field);
    }

    // The frontend sends the whole profile back, including null fields
    const { body } = await api()
      .put(`/veterinarios/perfil/${perfil._id}`)
      .set('Authorization', auth)
      .send({ ...perfil, nombre: 'Ana María', telefono: '123' })
      .expect(200);
    expect(body).toMatchObject({ nombre: 'Ana María', telefono: '123' });
    expect(body).not.toHaveProperty('password');
  });

  it('does not allow taking the email or editing the profile of another vet', async () => {
    const auth = await bearer();
    const edit = async (email: string, newEmail: string) =>
      api()
        .put(`/veterinarios/perfil/${(await inDb(email)).id}`)
        .set('Authorization', auth)
        .send({ nombre: 'X', email: newEmail });

    expect(await edit(ana.email, luis.email)).toMatchObject({
      status: 403,
      body: { msg: 'That email is already registered' },
    });
    expect((await edit(luis.email, luis.email)).status).toBe(403);
    expect((await inDb(luis.email)).name).toBe('Luis');
  });

  it('updates the password after checking the current one', async () => {
    const auth = await bearer();
    const changePassword = (currentPassword: string) =>
      api()
        .put('/veterinarios/actualizar-password')
        .set('Authorization', auth)
        .send({ currentPassword, newPassword: 'nuevo' });

    await changePassword('mal').expect(400, {
      msg: 'The current password is incorrect',
    });
    await changePassword(ana.password).expect(200);
    await login(ana.email, 'nuevo').expect(200);
  });
});
