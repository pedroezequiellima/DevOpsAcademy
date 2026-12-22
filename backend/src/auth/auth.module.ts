import { Module } from '@nestjs/common';
import './auth.types.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuth } from './jwt-auth.provider.js';

@Module({
  controllers: [AuthController],
  providers: [AuthService, JwtAuth],
})
export class AuthModule {}
