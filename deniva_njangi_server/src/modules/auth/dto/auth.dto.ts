import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class MemberLoginDto {
  @ApiProperty({
    description: 'Member email address',
    example: 'member@example.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: 'Member passcode',
    example: '123456',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  passcode: string;
}

export class MemberVerifyDto {
  @ApiProperty({
    description: 'Member email address',
    example: 'member@example.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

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
    example: 'my-organization',
  })
  @IsString()
  @IsNotEmpty()
  slug: string;

  @ApiProperty({
    description: 'Organization passcode',
    example: '123456',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  passcode: string;
}

export class OrgVerifyDto {
  @ApiProperty({
    description: 'Organization slug',
    example: 'my-organization',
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
