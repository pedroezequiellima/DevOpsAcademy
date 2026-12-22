import { Injectable } from '@nestjs/common';
import type { AuditAction, User } from '../database/entities.js';
import { AuditLogsRepository } from '../database/repositories.js';

/** Quem executou a ação: um usuário logado ou o GitHub Actions (webhook). */
export type Actor = User | 'github-actions';

export const actorName = (actor: Actor) =>
  actor === 'github-actions' ? actor : actor.email;

@Injectable()
export class AuditService {
  constructor(private readonly logs: AuditLogsRepository) {}

  /** Registra uma ação. Nunca passe valores de segredos em `details`. */
  record(actor: Actor, action: AuditAction, details: string) {
    return this.logs.create({ user: actorName(actor), action, details });
  }

  /** ADMIN vê tudo; DEV vê só o que ele mesmo fez. */
  listFor(user: User) {
    return this.logs.list(user.role === 'ADMIN' ? {} : { user: user.email });
  }
}
