import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Confere o header `X-Hub-Signature-256: sha256=<hex>`, o mesmo formato que o
 * GitHub usa: HMAC-SHA256 do corpo EXATO da requisição com o WEBHOOK_SECRET.
 * A comparação é em tempo constante, para não vazar o segredo por tempo de resposta.
 */
export function isValidSignature(
  secret: string,
  rawBody: Buffer | undefined,
  header: string | undefined,
) {
  if (!rawBody || !header?.startsWith('sha256=')) return false;
  const expected = Buffer.from(
    createHmac('sha256', secret).update(rawBody).digest('hex'),
    'utf8',
  );
  const received = Buffer.from(header.slice('sha256='.length), 'utf8');
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}

export function sign(secret: string, body: string) {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
}
