import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsUUID, IsEnum, IsNumberString } from 'class-validator';
import {
  transactionTypeEnum,
  transactionStatusEnum,
  transactionChannelEnum,
} from '../../../core/db/schemas/transaction.schema';

export class TransactionQueryDto {
  @ApiProperty({ required: false })
  @IsUUID()
  @IsOptional()
  memberId?: string;

  @ApiProperty({ required: false })
  @IsUUID()
  @IsOptional()
  fundId?: string;

  @ApiProperty({ required: false, enum: transactionTypeEnum.enumValues })
  @IsEnum(transactionTypeEnum.enumValues)
  @IsOptional()
  type?: (typeof transactionTypeEnum.enumValues)[number];

  @ApiProperty({ required: false, enum: transactionStatusEnum.enumValues })
  @IsEnum(transactionStatusEnum.enumValues)
  @IsOptional()
  status?: (typeof transactionStatusEnum.enumValues)[number];

  @ApiProperty({ required: false, enum: transactionChannelEnum.enumValues })
  @IsEnum(transactionChannelEnum.enumValues)
  @IsOptional()
  channel?: (typeof transactionChannelEnum.enumValues)[number];

  @ApiProperty({ required: false })
  @IsNumberString()
  @IsOptional()
  page?: string;

  @ApiProperty({ required: false })
  @IsNumberString()
  @IsOptional()
  limit?: string;
}
