import { MailerService } from '@nestjs-modules/mailer';
import { INestApplication, Logger } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Model } from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { Veterinario } from '../src/veterinarios/entities/vet.entity.js';

describe('Error handling (e2e)', () => {
  let app: INestApplication<App>;
  let vets: Model<Veterinario>;
  const ana = { nombre: 'Ana', email: 'ana@test.com', password: 'secreto' };
  const onlyMsg = { msg: expect.any(String) };
  const post = (path: string) => request(app.getHttpServer()).post(path);

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailerService)
      .useValue({ sendMail: vi.fn() })
      .compile();

    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    vets = module.get(getModelToken(Veterinario.name));
    await vets.init();
    await vets.deleteMany({});
  });

  afterEach(() => vi.restoreAllMocks());

  afterAll(async () => {
    await vets?.deleteMany({});
    await app?.close();
  });

  it('returns { msg } for unknown routes', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/nope')
      .expect(404);
    expect(body).toEqual(onlyMsg);
  });

  it('returns { msg } for malformed, oversized or badly encoded requests', async () => {
    const json = (data: string) =>
      post('/veterinarios/login')
        .set('Content-Type', 'application/json')
        .send(data);

    expect((await json('{"email":').expect(400)).body).toEqual(onlyMsg);
    expect(
      (await json(JSON.stringify({ a: 'x'.repeat(200_000) })).expect(413)).body,
    ).toEqual(onlyMsg);
    expect(
      (
        await request(app.getHttpServer())
          .get('/veterinarios/confirmar/%E0')
          .expect(400)
      ).body,
    ).toEqual(onlyMsg);
  });

  it.each([undefined, [], [ana], [null]])(
    'rejects a body that is not an object: %j',
    async (body) => {
      for (const path of ['', '/login', '/olvide-password']) {
        const res = await post(`/veterinarios${path}`).send(body);
        expect(res.status).toBe(400);
        expect(res.body).toEqual(onlyMsg);
        expect(res.body.msg).not.toBe('');
      }
    },
  );

  it('hides and logs unexpected errors', async () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockReturnValue();
    vi.spyOn(vets, 'findOne').mockImplementation(() => {
      throw new Error('db secret');
    });

    await post('/veterinarios/login')
      .send(ana)
      .expect(500, { msg: 'Internal server error' });
    expect(log.mock.calls[0][0]).toContain('db secret');
  });

  it('handles simultaneous sign-ups with the same email', async () => {
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => post('/veterinarios').send(ana)),
    );

    expect(responses.map((r) => r.status).sort((a, b) => a - b)).toEqual([
      200, 400, 400, 400, 400,
    ]);
    expect(responses.find((r) => r.status === 400)!.body).toEqual({
      msg: 'User already registered',
    });
    expect(await vets.countDocuments({ email: ana.email })).toBe(1);
  });
});
