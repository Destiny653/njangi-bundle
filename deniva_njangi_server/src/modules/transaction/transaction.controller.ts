import {
  Controller,
  Post,
  Body,
  UseGuards,
  Get,
  Query,
  Param,
  Patch,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TransactionService } from './transaction.service';
import * as schema from '../../core/db/schemas';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { TransactionQueryDto } from './dto/transaction-query.dto';

@ApiTags('TRANSACTIONS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('transactions')
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @Post('deposit')
  @ApiOperation({ summary: 'Create a deposit transaction' })
  async createDeposit(@Body() data: CreateTransactionDto) {
    return this.transactionService.create({ ...data, type: 'deposit' } as any);
  }

  @Post('withdrawal')
  @ApiOperation({ summary: 'Create a withdrawal transaction' })
  async createWithdrawal(@Body() data: CreateTransactionDto) {
    return this.transactionService.create({
      ...data,
      type: 'withdrawal',
    } as any);
  }

  @Post('deposit-by-reference')
  @ApiOperation({ summary: 'Deposit using Account Number or Session Code' })
  async createByReference(
    @Body()
    data: {
      referenceCode: string;
      amount: string;
      channel: string;
      notes?: string;
    },
  ) {
    return this.transactionService.createByReference(data);
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Create multiple transactions' })
  async createMany(@Body() data: (typeof schema.transactions.$inferInsert)[]) {
    return this.transactionService.createMany(data);
  }

  @Get()
  @ApiOperation({ summary: 'Get all transactions' })
  async findAll(@Query() query: TransactionQueryDto) {
    return this.transactionService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a transaction by id' })
  async findOne(@Param('id') id: string) {
    return this.transactionService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a transaction' })
  async update(
    @Param('id') id: string,
    @Body() updateTransactionDto: UpdateTransactionDto,
  ) {
    return this.transactionService.update(id, updateTransactionDto);
  }
}
