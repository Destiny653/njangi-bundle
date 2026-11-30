import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID, IsOptional } from 'class-validator';

export class AssignBeneficiaryDto {
  @ApiProperty()
  @IsUUID()
  @IsNotEmpty()
  beneficiaryId: string;

  @ApiProperty({ required: false })
  @IsUUID()
  @IsOptional()
  ruleId?: string;
}
