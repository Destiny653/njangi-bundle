import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import {
  MemberLoginDto,
  MemberVerifyDto,
  OrgLoginDto,
  OrgVerifyDto,
} from './dto/auth.dto';

@ApiTags('AUTH')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('member/login')
  @ApiOperation({ summary: 'Member login - Request OTP' })
  async memberLogin(@Body() dto: MemberLoginDto) {
    return this.authService.requestMemberOtp(dto.email, dto.passcode);
  }

  @Post('member/verify')
  @ApiOperation({ summary: 'Member login - Verify OTP' })
  async memberVerify(@Body() dto: MemberVerifyDto) {
    return this.authService.verifyMemberOtp(dto.email, dto.code);
  }

  @Post('org/login')
  @ApiOperation({ summary: 'Organization login - Request OTP' })
  async orgLogin(@Body() dto: OrgLoginDto) {
    return this.authService.requestOrgOtp(dto.slug, dto.passcode);
  }

  @Post('org/verify')
  @ApiOperation({ summary: 'Organization login - Verify OTP' })
  async orgVerify(@Body() dto: OrgVerifyDto) {
    return this.authService.verifyOrgOtp(dto.slug, dto.code);
  }
}
