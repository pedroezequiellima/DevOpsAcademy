/**
 * Lançado por um repositório quando um valor único já existe
 * (e-mail de usuário, nome ou domínio de aplicação).
 *
 * A implementação com Prisma deve converter o erro P2002 nesta classe,
 * assim os services não precisam saber qual banco está por baixo.
 */
export class UniqueConstraintError extends Error {
  constructor(readonly field: string) {
    super(`Valor duplicado em "${field}"`);
    this.name = 'UniqueConstraintError';
  }
}
