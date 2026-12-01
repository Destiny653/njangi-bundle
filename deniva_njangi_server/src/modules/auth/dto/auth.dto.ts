import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MemberLoginDto {
  @ApiPropertyOptional({
    description: 'Member email or phone identifier',
    example: 'member1@unity-njangi.demo',
  })
  @IsOptional()
  @IsString()
  identifier?: string;

  @ApiPropertyOptional({
    description: 'Member email address',
    example: 'member1@unity-njangi.demo',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({
    description: 'Member password or passcode',
    example: 'Member@12345',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  passcode: string;
}

export class MemberVerifyDto {
  @ApiPropertyOptional({
    description: 'Member email or phone identifier',
    example: 'member1@unity-njangi.demo',
  })
  @IsOptional()
  @IsString()
  identifier?: string;

  @ApiPropertyOptional({
    description: 'Member email address',
    example: 'member1@unity-njangi.demo',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({
    description: 'OTP code sent to member',
    example: '123456',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  code: string;
}

export class OrgLoginDto {
  @ApiProperty({
    description: 'Organization slug',
    example: 'unity-njangi',
  })
  @IsString()
  @IsNotEmpty()
  slug: string;

  @ApiPropertyOptional({
    description: 'Optional administrator email',
    example: 'admin@unity-njangi.demo',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({
    description: 'Organization passcode or admin password',
    example: 'Admin@12345',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  passcode: string;
}

export class OrgVerifyDto {
  @ApiProperty({
    description: 'Organization slug',
    example: 'unity-njangi',
  })
  @IsString()
  @IsNotEmpty()
  slug: string;

  @ApiProperty({
    description: 'OTP code sent to organization admin',
    example: '123456',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  code: string;
}

export class PlatformLoginDto {
  @ApiProperty({
    description: 'Platform administrator email',
    example: 'platform.admin@aflofi.demo',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'Platform administrator password',
    example: 'Platform@12345',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;
}

export class RequestPasswordOtpDto {
  @ApiProperty({
    description: 'User email or phone identifier',
  })
  @IsString()
  @IsNotEmpty()
  identifier: string;
}

export class SetPasswordDto {
  @ApiProperty({
    description: 'User email or phone identifier',
  })
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @ApiProperty({
    description: 'OTP verification code',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  code: string;

  @ApiProperty({
    description: 'New password',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;
}
