import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsEmail,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateOrganisationDto {
  @ApiProperty({ example: 'John Doe', description: 'Name of the founder' })
  @IsString()
  @MinLength(2, { message: 'Name must be at least 2 characters' })
  founderName: string;

  @ApiProperty({
    example: '+237600000000',
    description: 'Phone number of the founder',
  })
  @IsString()
  @MinLength(8, { message: 'Phone number must be at least 8 characters' })
  founderPhone: string;

  @ApiProperty({
    example: 'founder@example.com',
    description: 'Email address used for account verification',
  })
  @IsEmail()
  founderEmail: string;

  // Org Info (OrgInfoSchema)
  @ApiProperty({ example: 'My Awesome Njangi' })
  @IsString()
  @MinLength(3, { message: 'Organisation name must be at least 3 characters' })
  name: string;

  @ApiProperty({ example: 'my-awesome-njangi' })
  @IsString()
  @MinLength(3, { message: 'Slug must be at least 3 characters' })
  @Matches(/^[a-z0-9-]+$/, {
    message: 'Slug can only contain lowercase letters, numbers, and hyphens',
  })
  slug: string;

  @ApiPropertyOptional({ example: 'A community savings group' })
  @IsString()
  @IsOptional()
  description?: string;

  // Org Settings (OrgSettingsSchema)
  @ApiPropertyOptional({ example: 'Sunday', default: 'Sunday' })
  @IsString()
  @IsOptional()
  meetingDay?: string;

  @ApiPropertyOptional({
    enum: ['weekly', 'monthly', 'bi-weekly'],
    default: 'weekly',
  })
  @IsEnum(['weekly', 'monthly', 'bi-weekly'])
  @IsOptional()
  meetingFrequency?: 'weekly' | 'monthly' | 'bi-weekly';

  @ApiPropertyOptional({ example: 'XAF', default: 'XAF' })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiProperty()
  @IsBoolean()
  allowKyc: boolean;

  @ApiProperty()
  @IsBoolean()
  requireApproval: boolean;

  @ApiPropertyOptional({ example: 50, type: Number, nullable: true })
  @IsNumber()
  @IsOptional()
  maxMembers?: number | null;

  @ApiPropertyOptional({ example: '1234' })
  @IsString()
  @IsOptional()
  passcode?: string;
}
