import { Controller, Post, Body, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import {
  MemberLoginDto,
  MemberVerifyDto,
  OrgLoginDto,
  OrgVerifyDto,
  PlatformLoginDto,
  RequestPasswordOtpDto,
  SetPasswordDto,
} from './dto/auth.dto';

@ApiTags('AUTH')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('demo-config')
  @ApiOperation({ summary: 'Get demo access configuration when demo mode is enabled' })
  getDemoConfig() {
    return this.authService.getDemoConfig();
  }

  @Post('platform/login')
  @ApiOperation({ summary: 'Platform administrator login' })
  async platformLogin(@Body() dto: PlatformLoginDto) {
    return this.authService.platformLogin(dto.email, dto.password);
  }

  @Post('member/login')
  @ApiOperation({ summary: 'Member login - Request OTP' })
  async memberLogin(@Body() dto: MemberLoginDto) {
    return this.authService.requestMemberOtp(
      dto.identifier || dto.email || '',
      dto.passcode,
    );
  }

  @Post('member/verify')
  @ApiOperation({ summary: 'Member login - Verify OTP' })
  async memberVerify(@Body() dto: MemberVerifyDto) {
    return this.authService.verifyMemberOtp(
      dto.identifier || dto.email || '',
      dto.code,
    );
  }

  @Post('org/login')
  @ApiOperation({ summary: 'Organization login - Request OTP' })
  async orgLogin(@Body() dto: OrgLoginDto) {
    return this.authService.requestOrgOtp(dto.slug, dto.passcode, dto.email);
  }

  @Post('org/verify')
  @ApiOperation({ summary: 'Organization login - Verify OTP' })
  async orgVerify(@Body() dto: OrgVerifyDto) {
    return this.authService.verifyOrgOtp(dto.slug, dto.code);
  }

  @Post('request-password-otp')
  @ApiOperation({ summary: 'Request OTP for password setup or reset' })
  async requestPasswordOtp(@Body() dto: RequestPasswordOtpDto) {
    return this.authService.requestPasswordOtp(dto.identifier);
  }

  @Post('set-password')
  @ApiOperation({ summary: 'Set or reset password using OTP' })
  async setPassword(@Body() dto: SetPasswordDto) {
    return this.authService.setPassword(
      dto.identifier,
      dto.code,
      dto.password,
    );
  }
}
