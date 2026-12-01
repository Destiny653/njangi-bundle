import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TransactionService } from './transaction.service';
import * as schema from '../../core/db/schemas';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId, GetUser } from '../auth/decorators/auth.decorator';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { TransactionQueryDto } from './dto/transaction-query.dto';

@ApiTags('TRANSACTIONS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('transactions')
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

  @Post('deposit')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_CREATE)
  @ApiOperation({ summary: 'Create a deposit transaction' })
  async createDeposit(
    @GetOrgId() orgId: string,
    @Body() data: CreateTransactionDto,
    @GetUser() user: any,
  ) {
    return this.transactionService.create(
      { ...data, organisationId: orgId, type: 'deposit' },
      user,
    );
  }

  @Post('withdrawal')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_CREATE)
  @ApiOperation({ summary: 'Create a withdrawal transaction (approval-gated)' })
  async createWithdrawal(
    @GetOrgId() orgId: string,
    @Body() data: CreateTransactionDto,
    @GetUser() user: any,
  ) {
    return this.transactionService.create(
      { ...data, organisationId: orgId, type: 'withdrawal' },
      user,
    );
  }

  @Post('deposit-by-reference')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_CREATE)
  @ApiOperation({ summary: 'Deposit using Account Number' })
  async createByReference(
    @Body()
    data: {
      referenceCode: string;
      amount: string;
      channel: string;
      notes?: string;
    },
    @GetUser() user: any,
  ) {
    return this.transactionService.createByReference(data, user);
  }

  @Post('bulk')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_CREATE)
  @ApiOperation({ summary: 'Create multiple transactions' })
  async createMany(
    @Body() data: (typeof schema.transactions.$inferInsert)[],
    @GetUser() user: any,
  ) {
    return this.transactionService.createMany(data, user);
  }

  @Get('export')
  @RequirePermissions(PERMISSIONS.REPORTS_READ)
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @ApiOperation({ summary: 'Export organisation transactions as CSV' })
  async exportCsv(
    @GetOrgId() orgId: string,
    @Query() query: TransactionQueryDto,
    @GetUser() user: any,
  ) {
    return this.transactionService.exportCsv(query, orgId, user);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_READ)
  @ApiOperation({ summary: 'Get tenant-scoped transactions' })
  async findAll(
    @GetOrgId() orgId: string,
    @Query() query: TransactionQueryDto,
    @GetUser() user: any,
  ) {
    return this.transactionService.findAll(query, orgId, user);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_READ)
  @ApiOperation({ summary: 'Get a transaction by id' })
  async findOne(
    @GetOrgId() orgId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser() user: any,
  ) {
    return this.transactionService.findOne(id, orgId, user);
  }

  @Post(':id/reverse')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_REVERSE)
  @ApiOperation({ summary: 'Reverse a completed transaction and its accounting journal' })
  async reverse(
    @GetOrgId() orgId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string | undefined,
    @GetUser() user: any,
  ) {
    return this.transactionService.reverseTransaction(orgId, id, reason, user);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_APPROVE)
  @ApiOperation({ summary: 'Update transaction notes/metadata' })
  async update(
    @GetOrgId() orgId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateTransactionDto: UpdateTransactionDto,
  ) {
    return this.transactionService.update(id, updateTransactionDto, orgId);
  }
}
