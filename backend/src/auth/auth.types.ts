import type { User } from '../database/entities.js';

// Diz ao @nestjs/authentication qual é o formato do usuário logado,
// para @CurrentUser() já vir tipado como User.
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
    // Só usamos access token (sem refresh token): ao expirar, o usuário faz login de novo.
    refreshTokens: false;
  }
}
