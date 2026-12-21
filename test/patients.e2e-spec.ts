import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Model } from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { Patient } from '../src/pacientes/entities/patient.entity.js';
import { Vet } from '../src/veterinarios/entities/vet.entity.js';

describe('Patients (e2e)', () => {
  let app: INestApplication<App>;
  let pacientes: Model<Patient>;
  let vets: Model<Vet>;
  let ana: { id: string; auth: string };
  let luis: { id: string; auth: string };
  const firulais = {
    nombre: 'Firulais',
    propietario: 'Eva',
    email: 'eva@test.com',
    fechaDeAlta: '2024-05-01T00:00:00.000Z',
    sintomas: 'Tos',
  };

  const api = (
    method: 'get' | 'post' | 'put' | 'delete',
    path: string,
    auth: string,
  ) =>
    request(app.getHttpServer())
      [method](`/pacientes${path}`)
      .set('Authorization', auth);

  const createVet = async (name: string) => {
    const vet = await vets.create({
      name,
      email: `${name}@test.com`,
      password: 'secreto',
      confirmed: true,
    });
    const token = app.get(JwtService, { strict: false }).sign({ id: vet.id });
    return { id: vet.id as string, auth: `Bearer ${token}` };
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    pacientes = module.get(getModelToken(Patient.name));
    vets = module.get(getModelToken(Vet.name));
    await vets.init();
  });

  beforeEach(async () => {
    await pacientes.deleteMany({});
    await vets.deleteMany({});
    ana = await createVet('ana');
    luis = await createVet('luis');
  });

  afterAll(async () => {
    await pacientes?.deleteMany({});
    await vets?.deleteMany({});
    await app?.close();
  });

  const createPatient = async () =>
    (await api('post', '', ana.auth).send(firulais).expect(200)).body;

  it('requires authentication on every route', async () => {
    const { _id } = await createPatient();
    const http = request(app.getHttpServer());
    await http.get('/pacientes').expect(403);
    await http.post('/pacientes').send(firulais).expect(403);
    await http.get(`/pacientes/${_id}`).expect(403);
    await http.put(`/pacientes/${_id}`).send(firulais).expect(403);
    await http.delete(`/pacientes/${_id}`).expect(403);
  });

  it('creates the patient for the authenticated vet', async () => {
    const { body } = await api('post', '', ana.auth)
      .send({ ...firulais, veterinario: luis.id })
      .expect(200);
    expect(body).toMatchObject({ ...firulais, veterinario: ana.id });
  });

  it('uses the current date when fechaDeAlta is not sent', async () => {
    for (const fechaDeAlta of [undefined, null]) {
      const before = Date.now();
      const { body } = await api('post', '', ana.auth)
        .send({ ...firulais, fechaDeAlta })
        .expect(200);
      expect(Date.parse(body.fechaDeAlta)).toBeGreaterThanOrEqual(before);
    }
  });

  it('rejects invalid data with { msg }', async () => {
    for (const change of [{ nombre: '' }, { fechaDeAlta: 'ayer' }]) {
      const { body } = await api('post', '', ana.auth)
        .send({ ...firulais, ...change })
        .expect(400);
      expect(body.msg).toEqual(expect.any(String));
    }
  });

  it('lists only own patients', async () => {
    const { _id } = await createPatient();
    const own = await api('get', '', ana.auth).expect(200);
    expect(own.body.map((p: { _id: string }) => p._id)).toEqual([_id]);
    await api('get', '', luis.auth).expect(200, []);
  });

  it('updates and keeps the fields that are not sent', async () => {
    const created = await createPatient();
    const { body } = await api('put', `/${created._id}`, ana.auth)
      .send({ sintomas: 'Fiebre', veterinario: luis.id })
      .expect(200);
    expect(body).toMatchObject({
      ...firulais,
      sintomas: 'Fiebre',
      veterinario: ana.id,
    });

    // The frontend sends the whole document back
    await api('put', `/${created._id}`, ana.auth).send(created).expect(200);
  });

  it('prevents viewing, editing or deleting patients of another vet', async () => {
    const { _id } = await createPatient();
    const error = { msg: 'Action not allowed' };
    await api('get', `/${_id}`, luis.auth).expect(403, error);
    await api('put', `/${_id}`, luis.auth)
      .send({ nombre: 'X' })
      .expect(403, error);
    await api('delete', `/${_id}`, luis.auth).expect(403, error);
    const { body } = await api('get', `/${_id}`, ana.auth).expect(200);
    expect(body.nombre).toBe('Firulais');
  });

  it('deletes the patient and then responds 404', async () => {
    const { _id } = await createPatient();
    await api('delete', `/${_id}`, ana.auth).expect(200, {
      msg: 'Patient deleted',
    });
    await api('get', `/${_id}`, ana.auth).expect(404, { msg: 'Not found' });
    await api('get', '/no-es-un-id', ana.auth).expect(404);
  });
});
