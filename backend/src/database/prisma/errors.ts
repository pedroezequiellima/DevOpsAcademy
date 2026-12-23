import { Prisma } from '@prisma/client';
import { UniqueConstraintError } from '../errors.js';

/**
 * Converte violação de unicidade do Prisma (P2002) no erro de domínio.
 * Os services transformam UniqueConstraintError em 409; qualquer outro
 * erro é relançado sem alteração.
 */
export function throwDomainError(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.
code === 'P2002') {
    const target = e.meta?.target;
    const fields: string[] = Array.isArray(target)
      ? target.filter((v): v is string => typeof v === 'string')
      : typeof target === 'string'
        ? [target]
        : [];
    const joined = fields.join(',').toLowerCase();

    if (joined.includes('email')) throw new 
UniqueConstraintError('email');
    if (joined.includes('domain') || joined.includes('dominio'))
{
      throw new UniqueConstraintError('domain');
    }
    throw new UniqueConstraintError('name');
  }
  throw e;
}

/**
 * Prisma lança P2025 quando update/delete não encontra o registro.
 * O contrato dos repositórios exige null/false nesse caso, nunca exceção.
 */
export function isNotFound(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.
code === 'P2025';
}