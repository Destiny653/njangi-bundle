import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class NeonAuthSignUpDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  password: string;
}

export class NeonAuthEmailDto {
  @ApiProperty()
  @IsEmail()
  email: string;
}

export class NeonAuthVerifyEmailDto {
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(6)
  otp: string;
}

export class NeonAuthPasswordResetDto {
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(6)
  otp: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  newPassword: string;
}
