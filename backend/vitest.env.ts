// Variáveis usadas SÓ nos testes (valores falsos, não são segredos reais).
export const testEnv = {
  NODE_ENV: 'test',
  JWT_SECRET: 'test-jwt-secret-com-mais-de-32-caracteres!!',
  ENCRYPTION_KEY: 'test-encryption-key-com-mais-de-32-caracteres',
  WEBHOOK_SECRET: 'test-webhook-secret',
};
