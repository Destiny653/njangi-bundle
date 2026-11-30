import {
  IsNotEmpty,
  IsString,
  IsUUID,
  IsEnum,
  IsOptional,
  IsEmail,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMemberDto {
  @ApiPropertyOptional({
    description: 'User ID to add as member (if user already exists)',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsOptional()
  userId?: string;

  @ApiPropertyOptional({
    description: 'User name (required if creating new user)',
    example: 'John Doe',
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({
    description: 'User email (used to find or create user)',
    example: 'john@example.com',
  })
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({
    description: 'User phone (used to find or create user)',
    example: '+1234567890',
  })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({
    description: 'Member role',
    enum: ['admin', 'moderator', 'member'],
    default: 'member',
  })
  @IsEnum(['admin', 'moderator', 'member'])
  @IsOptional()
  role?: 'admin' | 'moderator' | 'member';

  @ApiPropertyOptional({
    description: 'Member alias/nickname',
    example: 'Johnny',
  })
  @IsString()
  @IsOptional()
  alias?: string;
}

export class UpdateMemberDto {
  @ApiPropertyOptional({
    description: 'Member role',
    enum: ['admin', 'moderator', 'member'],
  })
  @IsEnum(['admin', 'moderator', 'member'])
  @IsOptional()
  role?: 'admin' | 'moderator' | 'member';

  @ApiPropertyOptional({
    description: 'Member status',
    enum: ['pending', 'active', 'suspended', 'left'],
  })
  @IsEnum(['pending', 'active', 'suspended', 'left'])
  @IsOptional()
  status?: 'pending' | 'active' | 'suspended' | 'left';

  @ApiPropertyOptional({
    description: 'Member alias/nickname',
    example: 'Johnny',
  })
  @IsString()
  @IsOptional()
  alias?: string;
}

export class UpdateMemberPermissionsDto {
  @ApiProperty({
    description: 'New role for the member',
    enum: ['admin', 'moderator', 'member'],
  })
  @IsEnum(['admin', 'moderator', 'member'])
  @IsNotEmpty()
  role: 'admin' | 'moderator' | 'member';
}

export class UpdateMemberStatusDto {
  @ApiProperty({
    description: 'New status for the member',
    enum: ['pending', 'active', 'suspended', 'left'],
  })
  @IsEnum(['pending', 'active', 'suspended', 'left'])
  @IsNotEmpty()
  status: 'pending' | 'active' | 'suspended' | 'left';
}
