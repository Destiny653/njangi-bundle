import {
  IsNotEmpty,
  IsString,
  IsUUID,
  IsEnum,
  IsOptional,
  IsEmail,
  IsArray,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

const ORG_ROLES = [
  'owner',
  'admin',
  'treasurer',
  'accountant',
  'loan_officer',
  'moderator',
  'auditor',
  'member',
] as const;

export type OrgRoleValue = (typeof ORG_ROLES)[number];

export class CreateMemberDto {
  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  userId?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ enum: ORG_ROLES, default: 'member' })
  @IsEnum(ORG_ROLES)
  @IsOptional()
  role?: OrgRoleValue;

  @ApiPropertyOptional()
  @IsArray()
  @IsOptional()
  permissions?: string[];

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  alias?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  department?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  branch?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  emergencyContact?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  nextOfKin?: string;
}

export class UpdateMemberDto {
  @ApiPropertyOptional({ enum: ORG_ROLES })
  @IsEnum(ORG_ROLES)
  @IsOptional()
  role?: OrgRoleValue;

  @ApiPropertyOptional({ enum: ['pending', 'active', 'suspended', 'left'] })
  @IsEnum(['pending', 'active', 'suspended', 'left'])
  @IsOptional()
  status?: 'pending' | 'active' | 'suspended' | 'left';

  @ApiPropertyOptional()
  @IsArray()
  @IsOptional()
  permissions?: string[];

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  approvalLimit?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  kycStatus?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  alias?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  department?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  branch?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  emergencyContact?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  nextOfKin?: string;
}

export class UpdateMemberPermissionsDto {
  @ApiProperty({ enum: ORG_ROLES })
  @IsEnum(ORG_ROLES)
  @IsNotEmpty()
  role: OrgRoleValue;

  @ApiPropertyOptional()
  @IsArray()
  @IsOptional()
  permissions?: string[];

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  approvalLimit?: string;
}

export class UpdateMemberStatusDto {
  @ApiProperty({ enum: ['pending', 'active', 'suspended', 'left'] })
  @IsEnum(['pending', 'active', 'suspended', 'left'])
  @IsNotEmpty()
  status: 'pending' | 'active' | 'suspended' | 'left';
}
