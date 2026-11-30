import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

export class CreateFundDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsNotEmpty()
  organisationId: string;

  @ApiProperty({ example: 'Social Fund' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Fund for social events' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: '5000' })
  @IsNumber()
  @IsNotEmpty()
  amount: string; // Recieved as number/string from JSON, mapped to string for numeric
}
