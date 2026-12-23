import { Injectable } from '@nestjs/common';
import type { User } from '../entities.js';
import { UsersRepository, type CreateUserData } from '../repositories.js';
import { PrismaService } from './prisma.service.js';
import { throwDomainError } from './errors.js';

// Campos públicos usados em create/findById: NUNCA incluir passwordHash.
const publicFields = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} as const;

@Injectable()
export class PrismaUsersRepository extends UsersRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create(data: CreateUserData): Promise<User> {
    try {
      return await this.prisma.user.create({
        data: { ...data, email: data.email.toLowerCase() },
        select: publicFields,
      });
    } catch (e) {
      return throwDomainError(e);
    }
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id }, select: publicFields });
  }

  // Único método que devolve passwordHash (uso interno do login).
  async findCredentials(email: string) {
    const row = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (!row) return null;
    const { passwordHash, ...user } = row;
    return { user, passwordHash };
  }

  count(): Promise<number> {
    return this.prisma.user.count();
  }
}