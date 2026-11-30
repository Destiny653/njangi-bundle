import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsUUID,
  IsOptional,
  IsNumberString,
} from 'class-validator';

export class CreateDisbursementRuleDto {
  @ApiProperty()
  @IsUUID()
  @IsNotEmpty()
  organisationId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description:
      'Mathematical expression using fund UUIDs inside braces, e.g. "{fund_id_a} - {fund_id_b}"',
  })
  @IsString()
  @IsNotEmpty()
  expression: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ required: false, default: '100' })
  @IsNumberString()
  @IsOptional()
  percentage?: string;
}

export class CalculateDisbursementRuleDto {
  @ApiProperty()
  @IsUUID()
  @IsNotEmpty()
  ruleId: string;

  @ApiProperty({
    required: false,
    description: 'Calculate for a specific member only',
  })
  @IsUUID()
  @IsOptional()
  memberId?: string;
}
