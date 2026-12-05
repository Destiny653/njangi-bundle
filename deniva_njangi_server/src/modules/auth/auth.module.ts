import { Global, Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtModule } from '@nestjs/jwt';
import type { JwtSignOptions } from '@nestjs/jwt';
import { UserModule } from '../user/user.module';
import { OrganisationModule } from '../organisation/organisation.module';
import { OtpRepository } from './otp.repository';
import { MemberModule } from '../member/member.module';
import { OtpEmailService } from './otp-email.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NeonAuthService } from './neon-auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Global()
@Module({
  imports: [
    UserModule,
    OrganisationModule,
    MemberModule,
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: (config.get<string>('JWT_EXPIRES_IN') ||
            '7d') as JwtSignOptions['expiresIn'],
        },
      }),
    }),
  ],
  providers: [
    AuthService,
    NeonAuthService,
    JwtAuthGuard,
    OtpRepository,
    OtpEmailService,
  ],
  controllers: [AuthController],
  exports: [AuthService, JwtAuthGuard, JwtModule, NeonAuthService, UserModule],
})
export class AuthModule {}
