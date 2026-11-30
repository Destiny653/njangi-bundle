import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsUUID,
} from 'class-validator';
import {
  transactionChannelEnum,
  transactionTypeEnum,
} from '../../../core/db/schemas/transaction.schema';

export class CreateTransactionDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsNotEmpty()
  memberId: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  @IsNotEmpty()
  fundId: string;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  accountId?: string;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  sessionId?: string;

  @ApiProperty({ example: 5000 })
  @IsNumber()
  @IsNotEmpty()
  amount: string; // Drizzle numeric is string in JS usually, but validation might want number or string. Let's keep it consistent with what might be sent. Usually JSON sends numbers. But Drizzle expects string for numeric. I'll use string to be safe or number if transformed. Let's assume input is number or string.

  @ApiProperty({ enum: transactionTypeEnum.enumValues, required: false })
  @IsEnum(transactionTypeEnum.enumValues)
  @IsOptional()
  type?: (typeof transactionTypeEnum.enumValues)[number];

  @ApiProperty({
    enum: transactionChannelEnum.enumValues,
    default: 'physical_cash',
  })
  @IsEnum(transactionChannelEnum.enumValues)
  @IsOptional()
  channel?: (typeof transactionChannelEnum.enumValues)[number];
}
