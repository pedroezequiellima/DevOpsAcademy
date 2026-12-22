import {
  createCipheriv,
  createDecipheriv,
  hkdfSync,
  randomBytes,
} from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

/**
 * Criptografa/descriptografa os valores das variáveis de ambiente.
 *
 * - Algoritmo: AES-256-GCM (criptografa e detecta qualquer alteração no texto).
 * - Chave: derivada do ENCRYPTION_KEY com HKDF-SHA256 (32 bytes).
 * - Um IV aleatório novo a cada valor salvo.
 * - O texto cifrado fica "amarrado" à aplicação e à chave da variável:
 *   se alguém copiar o valor de uma linha do banco para outra, ele não abre.
 *
 * Formato salvo no banco: v1.<iv>.<cifrado>.<tag>  (partes em base64url)
 */
@Injectable()
export class SecretBox {
  private readonly key: Buffer;

  constructor(config: ConfigService<Env, true>) {
    const secret = config.get('ENCRYPTION_KEY', { infer: true });
    this.key = Buffer.from(
      hkdfSync('sha256', secret, 'terabits-deploy', 'env-vars:v1', 32),
    );
  }

  encrypt(applicationId: string, key: string, value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    cipher.setAAD(this.context(applicationId, key));
    const encrypted = Buffer.concat([
      cipher.update(value, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return ['v1', iv, encrypted, tag]
      .map((part) =>
        typeof part === 'string' ? part : part.toString('base64url'),
      )
      .join('.');
  }

  decrypt(applicationId: string, key: string, stored: string): string {
    const [version, iv, encrypted, tag] = stored.split('.');
    if (version !== 'v1' || !iv || encrypted === undefined || !tag) {
      throw new Error('Valor criptografado em formato inválido');
    }
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.key,
      Buffer.from(iv, 'base64url'),
    );
    decipher.setAAD(this.context(applicationId, key));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    // final() lança erro se a chave estiver errada ou o valor tiver sido alterado.
    return Buffer.concat([
      decipher.update(Buffer.from(encrypted, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  }

  private context(applicationId: string, key: string) {
    return Buffer.from(`env-var:${applicationId}:${key}`, 'utf8');
  }
}
