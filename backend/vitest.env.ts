// Variáveis usadas SÓ nos testes (valores fictícios, não são segredos reais).
// Este arquivo é versionado: nunca colocar aqui chaves do backend/.env.
// DATABASE_URL aponta para o banco isolado de testes (não para o de dev).
// Se a senha local do Postgres mudar, defina TEST_DATABASE_URL no ambiente.
export const testEnv = {
  NODE_ENV: 'test',
  JWT_SECRET: 'test-jwt-secret-com-mais-de-32-caracteres!!',
  ENCRYPTION_KEY: 'test-encryption-key-com-mais-de-32-caracteres',
  WEBHOOK_SECRET: 'test-webhook-secret',
  DATABASE_URL:
    'postgresql://terabits:terabits@localhost:5432/terabits_deploy_test?schema=public',
};