import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId, GetUserId } from '../auth/decorators/auth.decorator';
import { AccountingService } from './accounting.service';
import { JournalLineInput } from '../../common/finance/accounting.util';

@ApiTags('ACCOUNTING')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('accounting')
export class AccountingController {
  constructor(private readonly accountingService: AccountingService) {}

  @Get('coa')
  @RequirePermissions(PERMISSIONS.ACCOUNTING_READ)
  @ApiOperation({ summary: 'Get organization chart of accounts' })
  getCoa(@GetOrgId() orgId: string) {
    return this.accountingService.getChartOfAccounts(orgId);
  }

  @Post('coa')
  @RequirePermissions(PERMISSIONS.ACCOUNTING_MANAGE)
  @ApiOperation({ summary: 'Create a custom GL account' })
  createCoa(
    @GetOrgId() orgId: string,
    @Body()
    body: {
      code: string;
      name: string;
      category: 'asset' | 'liability' | 'equity' | 'income' | 'expense';
      subType: string;
      description?: string;
    },
  ) {
    return this.accountingService.createAccount(orgId, body);
  }

  @Get('journals')
  @RequirePermissions(PERMISSIONS.ACCOUNTING_READ)
  @ApiOperation({ summary: 'List posted journal entries' })
  listJournals(
    @GetOrgId() orgId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '25',
  ) {
    return this.accountingService.listJournals(
      orgId,
      Number(page) || 1,
      Number(limit) || 25,
    );
  }

  @Post('journals')
  @RequirePermissions(PERMISSIONS.ACCOUNTING_MANAGE)
  @ApiOperation({ summary: 'Post a manual balanced journal entry' })
  postManualJournal(
    @GetOrgId() orgId: string,
    @GetUserId() userId: string,
    @Body()
    body: {
      description: string;
      transactionDate?: string;
      lines: JournalLineInput[];
    },
  ) {
    return this.accountingService.postJournalEntry({
      organisationId: orgId,
      sourceType: 'manual_adjustment',
      description: body.description,
      transactionDate: body.transactionDate ? new Date(body.transactionDate) : new Date(),
      createdBy: userId,
      approvedBy: userId,
      lines: body.lines,
    });
  }

  @Post('journals/:id/reverse')
  @RequirePermissions(PERMISSIONS.ACCOUNTING_MANAGE)
  @ApiOperation({ summary: 'Create a reversal journal entry' })
  reverseJournal(
    @GetOrgId() orgId: string,
    @GetUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { reason?: string },
  ) {
    return this.accountingService.reverseJournalEntry(
      orgId,
      id,
      userId,
      body?.reason,
    );
  }

  @Get('trial-balance')
  @RequirePermissions(PERMISSIONS.ACCOUNTING_READ)
  @ApiOperation({ summary: 'Get organization trial balance' })
  getTrialBalance(@GetOrgId() orgId: string) {
    return this.accountingService.getTrialBalance(orgId);
  }

  @Get('general-ledger')
  @RequirePermissions(PERMISSIONS.ACCOUNTING_READ)
  @ApiOperation({ summary: 'Get general ledger entries' })
  getGeneralLedger(
    @GetOrgId() orgId: string,
    @Query('accountId') accountId?: string,
  ) {
    return this.accountingService.getGeneralLedger(orgId, accountId);
  }

  @Get('periods')
  @RequirePermissions(PERMISSIONS.ACCOUNTING_READ)
  @ApiOperation({ summary: 'List financial periods' })
  listPeriods(@GetOrgId() orgId: string) {
    return this.accountingService.listPeriods(orgId);
  }

  @Post('periods')
  @RequirePermissions(PERMISSIONS.ACCOUNTING_MANAGE)
  @ApiOperation({ summary: 'Create a financial period' })
  createPeriod(
    @GetOrgId() orgId: string,
    @Body()
    body: { name: string; periodType?: string; startDate: string; endDate: string },
  ) {
    return this.accountingService.createPeriod(orgId, body);
  }

  @Patch('periods/:id/close')
  @RequirePermissions(PERMISSIONS.ACCOUNTING_MANAGE)
  @ApiOperation({ summary: 'Close a financial period' })
  closePeriod(
    @GetOrgId() orgId: string,
    @GetUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.accountingService.closePeriod(orgId, id, userId);
  }

  @Patch('periods/:id/reopen')
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @ApiOperation({ summary: 'Reopen a financial period with authorization' })
  reopenPeriod(
    @GetOrgId() orgId: string,
    @GetUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.accountingService.reopenPeriod(orgId, id, userId);
  }
}
