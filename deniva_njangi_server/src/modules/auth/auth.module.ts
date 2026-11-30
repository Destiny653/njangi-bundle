import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './strategies/jwt.strategy';
import { UserModule } from '../user/user.module';
import { OrganisationModule } from '../organisation/organisation.module';
import { OtpRepository } from './otp.repository';
import { MemberModule } from '../member/member.module';
import { OtpEmailService } from './otp-email.service';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    UserModule,
    OrganisationModule,
    MemberModule,
    PassportModule,
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET') || 'supersecretkey',
        signOptions: {
          expiresIn:
            (config.get<string>('JWT_EXPIRES_IN') as any) || '7d',
        },
      }),
    }),
  ],
  providers: [AuthService, JwtStrategy, OtpRepository, OtpEmailService],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
