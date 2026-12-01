import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId, GetUser } from '../auth/decorators/auth.decorator';
import { ReportService } from './report.service';
import { LoanService } from '../loan/loan.service';
import { NjangiService } from '../njangi/njangi.service';

@ApiTags('REPORTS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('reports')
export class ReportController {
  constructor(
    private readonly reportService: ReportService,
    private readonly loanService: LoanService,
    private readonly njangiService: NjangiService,
  ) {}

  @Get('dashboard/organisation')
  @RequirePermissions(PERMISSIONS.FUNDS_READ)
  @ApiOperation({ summary: 'Organisation dashboard metrics backed by live ledger and transactions' })
  getOrganisationDashboard(@GetOrgId() orgId: string) {
    return this.reportService.getOrganisationDashboard(orgId);
  }

  @Get('dashboard/member')
  @RequirePermissions(PERMISSIONS.FUNDS_READ)
  @ApiOperation({ summary: 'Member portal dashboard metrics' })
  getMemberDashboard(
    @GetOrgId() orgId: string,
    @Query('memberId') memberId: string | undefined,
    @GetUser() user: any,
  ) {
    const targetMemberId =
      user.role === 'member' ? user.memberId : memberId || user.memberId;
    return this.reportService.getMemberDashboard(orgId, targetMemberId);
  }

  @Get('income-statement')
  @RequirePermissions(PERMISSIONS.REPORTS_READ)
  @ApiOperation({ summary: 'Income & Expense Statement' })
  incomeStatement(@GetOrgId() orgId: string) {
    return this.reportService.getIncomeStatement(orgId);
  }

  @Get('balance-sheet')
  @RequirePermissions(PERMISSIONS.REPORTS_READ)
  @ApiOperation({ summary: 'Balance Sheet (Assets = Liabilities + Equity)' })
  balanceSheet(@GetOrgId() orgId: string) {
    return this.reportService.getBalanceSheet(orgId);
  }

  @Get('cash-flow')
  @RequirePermissions(PERMISSIONS.REPORTS_READ)
  @ApiOperation({ summary: 'Cash Flow summary' })
  cashFlow(@GetOrgId() orgId: string) {
    return this.reportService.getCashFlowStatement(orgId);
  }

  @Get('loan-aging')
  @RequirePermissions(PERMISSIONS.REPORTS_READ)
  @ApiOperation({ summary: 'Loan portfolio aging and PAR breakdown' })
  loanAging(@GetOrgId() orgId: string) {
    return this.loanService.getMonitoring(orgId);
  }

  @Get('savings')
  @RequirePermissions(PERMISSIONS.REPORTS_READ)
  @ApiOperation({ summary: 'Savings portfolio report' })
  savingsReport(@GetOrgId() orgId: string) {
    return this.reportService.getSavingsReport(orgId);
  }

  @Get('njangi')
  @RequirePermissions(PERMISSIONS.REPORTS_READ)
  @ApiOperation({ summary: 'Njangi cycles completion report' })
  njangiReport(@GetOrgId() orgId: string) {
    return this.njangiService.listCycles(orgId);
  }

  @Get('export/:reportType')
  @RequirePermissions(PERMISSIONS.REPORTS_READ)
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @ApiOperation({ summary: 'Export financial report as CSV' })
  exportCsv(
    @GetOrgId() orgId: string,
    @Param('reportType') reportType: string,
  ) {
    return this.reportService.exportReportCsv(orgId, reportType);
  }

  @Post('generate/me')
  @RequirePermissions(PERMISSIONS.REPORTS_READ)
  @ApiOperation({ summary: 'Generate and persist a financial report snapshot' })
  generateReport(
    @GetOrgId() orgId: string,
    @Body() payload: { type?: string },
    @GetUser() user: any,
  ) {
    return this.reportService.generateReportRecord(orgId, payload, user);
  }
}
