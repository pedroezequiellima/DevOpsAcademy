import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { SecretBox } from './secret-box.js';

const box = (key = 'chave-de-teste-com-mais-de-32-caracteres!!') =>
  new SecretBox({ get: () => key } as unknown as ConfigService<Env, true>);

describe('SecretBox', () => {
  it('criptografa e descriptografa de volta o mesmo valor', () => {
    const b = box();
    const stored = b.encrypt('app-1', 'DB_PASSWORD', 'senha-super-secreta');
    expect(stored).not.toContain('senha-super-secreta');
    expect(stored.startsWith('v1.')).toBe(true);
    expect(b.decrypt('app-1', 'DB_PASSWORD', stored)).toBe(
      'senha-super-secreta',
    );
  });

  it('gera textos diferentes para o mesmo valor (IV aleatório)', () => {
    const b = box();
    expect(b.encrypt('app-1', 'K', 'x')).not.toBe(b.encrypt('app-1', 'K', 'x'));
  });

  it('não abre o valor copiado para outra aplicação ou outra chave', () => {
    const b = box();
    const stored = b.encrypt('app-1', 'K', 'x');
    expect(() => b.decrypt('app-2', 'K', stored)).toThrow();
    expect(() => b.decrypt('app-1', 'OUTRA', stored)).toThrow();
  });

  it('não abre com outra ENCRYPTION_KEY', () => {
    const stored = box().encrypt('app-1', 'K', 'x');
    expect(() =>
      box('outra-chave-com-mais-de-32-caracteres-aqui').decrypt(
        'app-1',
        'K',
        stored,
      ),
    ).toThrow();
  });

  it('aceita valor vazio', () => {
    const b = box();
    expect(b.decrypt('a', 'K', b.encrypt('a', 'K', ''))).toBe('');
  });
});
