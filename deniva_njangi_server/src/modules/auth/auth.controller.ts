import {
  Body,
  BadRequestException,
  Controller,
  Post,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiExcludeEndpoint } from '@nestjs/swagger';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { NeonAuthSignInDto } from './dto/neon-auth-sign-in.dto';
import {
  NeonAuthEmailDto,
  NeonAuthPasswordResetDto,
  NeonAuthSignUpDto,
  NeonAuthVerifyEmailDto,
} from './dto/neon-auth-management.dto';
import { NeonAuthService } from './neon-auth.service';
import { OtpEmailService } from './otp-email.service';

interface NeonAuthOtpWebhook {
  event_type?: unknown;
  user?: { email?: unknown };
  event_data?: {
    otp_code?: unknown;
    otp_type?: unknown;
    delivery_preference?: unknown;
  };
}

@ApiTags('AUTH')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly neonAuthService: NeonAuthService,
    private readonly otpEmailService: OtpEmailService,
  ) {}

  @Post('neon/sign-in')
  @ApiOperation({
    summary: 'Sign in with Neon Auth and return its access token',
  })
  async signInWithNeonAuth(@Body() dto: NeonAuthSignInDto) {
    return this.authService.loginWithNeonAuthCredentials(
      dto.email,
      dto.password,
      dto.context,
      dto.slug,
    );
  }

  @Post('neon/signup')
  @ApiOperation({ summary: 'Create a Neon Auth account' })
  async signUpWithNeonAuth(@Body() dto: NeonAuthSignUpDto) {
    await this.neonAuthService.signUp(
      dto.name.trim(),
      dto.email.trim().toLowerCase(),
      dto.password,
    );
    return { message: 'Neon Auth account created.' };
  }

  @Post('neon/verification/send')
  @ApiOperation({ summary: 'Send a Neon Auth email verification code' })
  async sendNeonAuthVerification(@Body() dto: NeonAuthEmailDto) {
    await this.neonAuthService.sendVerificationOtp(
      dto.email.trim().toLowerCase(),
    );
    return { message: 'Verification code sent.' };
  }

  @Post('neon/verification/verify')
  @ApiOperation({ summary: 'Verify an email with a Neon Auth code' })
  async verifyNeonAuthEmail(@Body() dto: NeonAuthVerifyEmailDto) {
    await this.neonAuthService.verifyEmailOtp(
      dto.email.trim().toLowerCase(),
      dto.otp,
    );
    return { message: 'Email verified.' };
  }

  @Post('neon/password-reset/request')
  @ApiOperation({ summary: 'Request a Neon Auth password reset email' })
  async requestNeonAuthPasswordReset(@Body() dto: NeonAuthEmailDto) {
    await this.neonAuthService.requestPasswordReset(
      dto.email.trim().toLowerCase(),
    );
    return { message: 'Password reset requested.' };
  }

  @Post('neon/password-reset')
  @ApiOperation({ summary: 'Reset a Neon Auth password with an email OTP' })
  async resetNeonAuthPassword(@Body() dto: NeonAuthPasswordResetDto) {
    await this.neonAuthService.resetPassword(
      dto.email.trim().toLowerCase(),
      dto.otp,
      dto.newPassword,
    );
    return { message: 'Password reset.' };
  }

  @Post('neon/webhook')
  @ApiExcludeEndpoint()
  async handleNeonAuthWebhook(
    @Req() request: RawBodyRequest<Request>,
    @Body() event: NeonAuthOtpWebhook,
  ) {
    await this.neonAuthService.verifyWebhookSignature(
      request.rawBody ?? Buffer.alloc(0),
      request.get('Neon-Better-Auth-Signature'),
      request.get('Neon-Better-Auth-Signature-Kid'),
      request.get('Neon-Better-Auth-Timestamp'),
    );

    if (event.event_type !== 'send.otp') {
      throw new BadRequestException('Unsupported Neon Auth webhook event.');
    }
    if (event.event_data?.delivery_preference === 'sms') {
      return { received: true };
    }

    const email = event.user?.email;
    const code = event.event_data?.otp_code;
    const otpType = event.event_data?.otp_type;
    if (
      typeof email !== 'string' ||
      typeof code !== 'string' ||
      !/^\d{6,8}$/.test(code) ||
      (otpType !== 'sign-in' &&
        otpType !== 'email-verification' &&
        otpType !== 'forget-password')
    ) {
      throw new BadRequestException('Invalid Neon Auth OTP event.');
    }

    await this.otpEmailService.sendNeonOtp(email, code, otpType);
    return { received: true };
  }
}
