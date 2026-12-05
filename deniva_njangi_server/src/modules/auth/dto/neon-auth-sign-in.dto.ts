import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class NeonAuthSignInDto {
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  password: string;

  @ApiProperty({ enum: ['platform', 'org', 'member'] })
  @IsIn(['platform', 'org', 'member'])
  context: 'platform' | 'org' | 'member';

  @ApiPropertyOptional({ description: 'Required for organization sign-in' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  slug?: string;
}
