import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreateFundDto {
  @ApiPropertyOptional({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsOptional()
  organisationId?: string;

  @ApiProperty({ example: 'Social Fund' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Fund for social events' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 'social_savings' })
  @IsString()
  @IsOptional()
  type?: string;

  @ApiProperty({ example: '5000' })
  @IsNotEmpty()
  amount: string | number;

  @ApiPropertyOptional()
  @IsOptional()
  minContribution?: string | number;

  @ApiPropertyOptional()
  @IsOptional()
  maxContribution?: string | number;

  @ApiPropertyOptional()
  @IsOptional()
  targetAmount?: string | number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  frequency?: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isMandatory?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  allowWithdrawals?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  requiresWithdrawalApproval?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  interestRate?: string | number;
}
