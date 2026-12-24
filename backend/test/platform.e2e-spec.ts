import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PasswordHasher } from '@nestjs/authentication';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/setup-app.js';
import { sign } from '../src/webhooks/webhook-signature.js';
import { testEnv } from '../vitest.env.js';
import { PrismaService } from '../src/database/prisma/prisma.service.js';

/**
 * Fluxo completo da plataforma, do jeito que o frontend e o GitHub Actions vão usar:
 * cadastro -> login -> app -> variáveis -> deploy (webhook) -> rollback -> auditoria.
 */
describe('Plataforma (e2e)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      // hash de senha mais leve, só para os testes rodarem rápido
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = setupApp(
      moduleRef.createNestApplication({ rawBody: true, logger: false }),
    );
    await app.init();
    // Limpa o banco de testes antes de cada caso (filhos antes do pai):
    // os testes assumem estado vazio, inclusive para "primeiro usuário = ADMIN".
    const prisma = app.get(PrismaService);
    await prisma.auditLog.deleteMany();
    await prisma.deployment.deleteMany();
    await prisma.envVar.deleteMany();
    await prisma.application.deleteMany();
    await prisma.user.deleteMany();
    http = request(app.getHttpServer());
  });

  afterEach(async () => {
    await app.close();
  });

  async function signUp(name: string, email: string) {
    await http
      .post('/auth/register')
      .send({ name, email, password: 'senha-forte-123' })
      .expect(201);
    const res = await http
      .post('/auth/login')
      .send({ email, password: 'senha-forte-123' })
      .expect(200);
    return `Bearer ${res.body.accessToken}`;
  }

  function webhook(payload: object, secret = testEnv.WEBHOOK_SECRET) {
    const body = JSON.stringify(payload);
    return http
      .post('/webhooks/github')
      .set('Content-Type', 'application/json')
      .set('X-Hub-Signature-256', sign(secret, body))
      .send(body);
  }

  it('segurança: cabeçalhos, força bruta, cargo forjado e imagem de fora', async () => {
    // helmet: cabeçalhos de segurança e sem "X-Powered-By: Express"
    const health = await http.get('/health').expect(200);
    expect(health.headers['x-powered-by']).toBeUndefined();
    expect(health.headers['x-content-type-options']).toBe('nosniff');

    // mandar "role": "ADMIN" no cadastro é ignorado
    await http
      .post('/auth/register')
      .send({
        name: 'Ana',
        email: 'ana@terabits.com',
        password: 'senha-forte-123',
      })
      .expect(201);
    const forged = await http
      .post('/auth/register')
      .send({
        name: 'Eve',
        email: 'eve@x.com',
        password: 'senha-forte-123',
        role: 'ADMIN',
      })
      .expect(201);
    expect(forged.body.role).toBe('DEV');

    // imagem fora do registry permitido (ghcr.io/) é recusada
    const login = await http
      .post('/auth/login')
      .send({ email: 'eve@x.com', password: 'senha-forte-123' })
      .expect(200);
    const auth = `Bearer ${login.body.accessToken}`;
    const created = await http
      .post('/applications')
      .set('Authorization', auth)
      .send({
        name: 'app-eve',
        repoUrl: 'https://github.com/eve/app',
        port: 80,
      })
      .expect(201);
    await http
      .post(`/applications/${created.body.id}/deployments`)
      .set('Authorization', auth)
      .send({ imageTag: 'docker.io/hacker/minerador:latest' })
      .expect(400);
    const history = await http
      .get(`/applications/${created.body.id}/deployments`)
      .set('Authorization', auth)
      .expect(200);
    expect(history.body).toEqual([]);

    // força bruta no login: depois de 5 tentativas no minuto, 429
    for (let i = 0; i < 4; i++) {
      await http
        .post('/auth/login')
        .send({ email: 'ana@terabits.com', password: 'chute' })
        .expect(401);
    }
    await http
      .post('/auth/login')
      .send({ email: 'ana@terabits.com', password: 'chute' })
      .expect(429);
  });

  it('health é público; o resto exige login', async () => {
    await http.get('/health').expect(200);
    await http.get('/applications').expect(401);
    await http
      .get('/applications')
      .set('Authorization', 'Bearer token-falso')
      .expect(401);
  });

  it('cadastro e login: primeiro usuário é ADMIN, e-mail duplicado é 409, senha errada é 401', async () => {
    const res = await http
      .post('/auth/register')
      .send({
        name: 'Ana',
        email: 'Ana@Terabits.com',
        password: 'senha-forte-123',
      })
      .expect(201);
    expect(res.body).toMatchObject({
      email: 'ana@terabits.com',
      role: 'ADMIN',
    });
    expect(res.body).not.toHaveProperty('passwordHash');

    await http
      .post('/auth/register')
      .send({
        name: 'Ana',
        email: 'ana@terabits.com',
        password: 'senha-forte-123',
      })
      .expect(409);
    await http
      .post('/auth/register')
      .send({ name: 'X', email: 'invalido', password: '123' })
      .expect(400);

    const second = await http
      .post('/auth/register')
      .send({
        name: 'Bruno',
        email: 'bruno@terabits.com',
        password: 'senha-forte-123',
      })
      .expect(201);
    expect(second.body.role).toBe('DEV');

    await http
      .post('/auth/login')
      .send({ email: 'ana@terabits.com', password: 'errada' })
      .expect(401);
    await http
      .post('/auth/login')
      .send({ email: 'ninguem@x.com', password: 'errada' })
      .expect(401);

    const login = await http
      .post('/auth/login')
      .send({ email: 'ana@terabits.com', password: 'senha-forte-123' })
      .expect(200);
    const me = await http
      .get('/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);
    expect(me.body.email).toBe('ana@terabits.com');
  });

  it('fluxo completo: app, variáveis, deploy pelo webhook, rollback e auditoria', async () => {
    const admin = await signUp('Ana', 'ana@terabits.com');
    const dev = await signUp('Bruno', 'bruno@terabits.com');

    // cria aplicação (como DEV)
    const created = await http
      .post('/applications')
      .set('Authorization', dev)
      .send({
        name: 'minha-api',
        repoUrl: 'https://github.com/Terabits/Minha-API.git',
        port: 8080,
      })
      .expect(201);
    const appId = created.body.id;
    expect(created.body).toMatchObject({
      repoUrl: 'https://github.com/terabits/minha-api',
      branch: 'main',
      domain: null,
    });

    await http
      .post('/applications')
      .set('Authorization', dev)
      .send({ name: 'minha-api', repoUrl: 'https://github.com/a/b', port: 80 })
      .expect(409);
    await http
      .post('/applications')
      .set('Authorization', dev)
      .send({ name: 'X', repoUrl: 'https://gitlab.com/a/b', port: 99999 })
      .expect(400);

    // variáveis de ambiente: salvas criptografadas, nunca devolvidas abertas
    await http
      .put(`/applications/${appId}/env-vars/DB_PASSWORD`)
      .set('Authorization', dev)
      .send({ value: 'senha-do-banco' })
      .expect(200);
    const envs = await http
      .get(`/applications/${appId}/env-vars`)
      .set('Authorization', dev)
      .expect(200);
    expect(envs.body).toEqual([
      expect.objectContaining({ key: 'DB_PASSWORD', value: '********' }),
    ]);
    expect(JSON.stringify(envs.body)).not.toContain('senha-do-banco');
    await http
      .put(`/applications/${appId}/env-vars/minusculo`)
      .set('Authorization', dev)
      .send({ value: 'x' })
      .expect(400);

    // webhook: sem assinatura válida não faz nada
    await webhook(
      {
        repository: 'terabits/minha-api',
        branch: 'main',
        imageTag: 'ghcr.io/t/a:v1',
      },
      'errado',
    ).expect(401);
    await webhook({
      repository: 'terabits/outro',
      branch: 'main',
      imageTag: 'ghcr.io/t/a:v1',
    }).expect(404);

    // dois deploys bons e um que quebra
    for (const tag of ['aaa111', 'bbb222', 'fail']) {
      await webhook({
        repository: 'Terabits/minha-api',
        branch: 'main',
        imageTag: `ghcr.io/terabits/minha-api:${tag}`,
      }).expect(200);
    }
    const history = await http
      .get(`/applications/${appId}/deployments`)
      .set('Authorization', dev)
      .expect(200);
    expect(history.body.map((d: { status: string }) => d.status)).toEqual([
      'FAILED',
      'SUCCESS',
      'SUCCESS',
    ]);

    // rollback: atual estável é bbb222, então volta para aaa111
    const rb = await http
      .post(`/applications/${appId}/rollback`)
      .set('Authorization', dev)
      .send({})
      .expect(201);
    expect(rb.body).toMatchObject({
      imageTag: 'ghcr.io/terabits/minha-api:aaa111',
      status: 'SUCCESS',
    });

    // rollback para deploy que falhou é recusado
    const failed = history.body[0];
    await http
      .post(`/applications/${appId}/rollback`)
      .set('Authorization', dev)
      .send({ deploymentId: failed.id })
      .expect(409);

    // logs não mostram valores de segredo
    const logs = await http
      .get(`/applications/${appId}/logs?lines=50`)
      .set('Authorization', dev)
      .expect(200);
    expect(logs.body.lines.join('\n')).toContain('DB_PASSWORD');
    expect(logs.body.lines.join('\n')).not.toContain('senha-do-banco');

    // isolamento: outro DEV não vê a aplicação; ADMIN vê
    const other = await signUp('Carla', 'carla@terabits.com');
    await http
      .get(`/applications/${appId}`)
      .set('Authorization', other)
      .expect(404);
    expect(
      (await http.get('/applications').set('Authorization', other).expect(200))
        .body,
    ).toEqual([]);
    await http
      .get(`/applications/${appId}`)
      .set('Authorization', admin)
      .expect(200);

    // auditoria
    const audit = await http
      .get('/audit-logs')
      .set('Authorization', admin)
      .expect(200);
    const actions = audit.body.map((l: { action: string }) => l.action);
    expect(actions).toEqual(
      expect.arrayContaining([
        'APP_CREATED',
        'ENV_VAR_SET',
        'DEPLOY',
        'ROLLBACK',
      ]),
    );
    expect(
      audit.body.find((l: { action: string }) => l.action === 'DEPLOY').user,
    ).toBe('github-actions');
    expect(JSON.stringify(audit.body)).not.toContain('senha-do-banco');
    const devAudit = await http
      .get('/audit-logs')
      .set('Authorization', other)
      .expect(200);
    expect(devAudit.body).toEqual([]);

    // remover a aplicação
    await http
      .delete(`/applications/${appId}`)
      .set('Authorization', dev)
      .expect(204);
    await http
      .get(`/applications/${appId}`)
      .set('Authorization', dev)
      .expect(404);
  });
});
