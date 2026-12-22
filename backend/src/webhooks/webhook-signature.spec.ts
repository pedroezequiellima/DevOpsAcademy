import { isValidSignature, sign } from './webhook-signature.js';

describe('assinatura do webhook', () => {
  const secret = 'segredo-do-webhook';
  const body = '{"repository":"terabits/api","branch":"main"}';

  it('aceita a assinatura correta', () => {
    expect(
      isValidSignature(secret, Buffer.from(body), sign(secret, body)),
    ).toBe(true);
  });

  it('recusa assinatura com outro segredo, corpo alterado ou ausente', () => {
    expect(
      isValidSignature(secret, Buffer.from(body), sign('outro', body)),
    ).toBe(false);
    expect(
      isValidSignature(secret, Buffer.from(body + ' '), sign(secret, body)),
    ).toBe(false);
    expect(isValidSignature(secret, Buffer.from(body), undefined)).toBe(false);
    expect(isValidSignature(secret, Buffer.from(body), 'sha256=abc')).toBe(
      false,
    );
    expect(isValidSignature(secret, undefined, sign(secret, body))).toBe(false);
  });
});
