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
import { GetOrgId, GetUser } from '../auth/decorators/auth.decorator';
import { LoanService } from './loan.service';

@ApiTags('LOANS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('loans')
export class LoanController {
  constructor(private readonly loanService: LoanService) {}

  @Get('products')
  @RequirePermissions(PERMISSIONS.LOANS_READ)
  @ApiOperation({ summary: 'List configurable loan products' })
  listProducts(@GetOrgId() orgId: string) {
    return this.loanService.listProducts(orgId);
  }

  @Post('products')
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @ApiOperation({ summary: 'Create a configurable loan product' })
  createProduct(
    @GetOrgId() orgId: string,
    @Body() dto: any,
    @GetUser() user: any,
  ) {
    return this.loanService.createProduct(orgId, dto, user);
  }

  @Post('preview')
  @RequirePermissions(PERMISSIONS.LOANS_READ)
  @ApiOperation({ summary: 'Preview loan schedule and totals for selected method and frequency' })
  preview(@Body() dto: any) {
    return this.loanService.previewLoan(dto);
  }

  @Get('monitoring')
  @RequirePermissions(PERMISSIONS.LOANS_READ)
  @ApiOperation({ summary: 'Portfolio at risk, aging buckets, and loan monitoring KPIs' })
  monitoring(@GetOrgId() orgId: string) {
    return this.loanService.getMonitoring(orgId);
  }

  @Post()
  @RequirePermissions(PERMISSIONS.LOANS_APPLY)
  @ApiOperation({ summary: 'Submit a new loan application' })
  create(@GetOrgId() orgId: string, @Body() dto: any, @GetUser() user: any) {
    return this.loanService.create(orgId, dto, user);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.LOANS_READ)
  @ApiOperation({ summary: 'List paginated loans for the organisation' })
  findAll(
    @GetOrgId() orgId: string,
    @GetUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('memberId') memberId?: string,
    @Query('fundId') fundId?: string,
    @Query('status') status?: string,
    @Query('type') type?: string,
  ) {
    return this.loanService.findAll(
      orgId,
      { page, limit, memberId, fundId, status, type },
      user,
    );
  }

  @Get('organisation')
  @RequirePermissions(PERMISSIONS.LOANS_READ)
  @ApiOperation({ summary: 'List organisation loans' })
  findByOrganisation(@GetOrgId() orgId: string, @GetUser() user: any) {
    return this.loanService.findByOrganisation(orgId, user);
  }

  @Get('member/:memberId')
  @RequirePermissions(PERMISSIONS.LOANS_READ)
  @ApiOperation({ summary: 'List loans for a specific member' })
  findByMember(
    @GetOrgId() orgId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @GetUser() user: any,
  ) {
    return this.loanService.findByMember(orgId, memberId, user);
  }

  @Get(':loanId')
  @RequirePermissions(PERMISSIONS.LOANS_READ)
  @ApiOperation({ summary: 'Get single loan with schedule, guarantors, and repayments' })
  findOne(
    @GetOrgId() orgId: string,
    @Param('loanId', ParseUUIDPipe) loanId: string,
    @GetUser() user: any,
  ) {
    return this.loanService.findOne(orgId, loanId, user);
  }

  @Patch(':loanId')
  @RequirePermissions(PERMISSIONS.LOANS_REVIEW)
  @ApiOperation({ summary: 'Update pending loan details' })
  update(
    @GetOrgId() orgId: string,
    @Param('loanId', ParseUUIDPipe) loanId: string,
    @Body() dto: any,
  ) {
    return this.loanService.updateLoan(orgId, loanId, dto);
  }

  @Get(':loanId/repayments')
  @RequirePermissions(PERMISSIONS.LOANS_READ)
  @ApiOperation({ summary: 'Get repayment schedule for a loan' })
  getRepayments(
    @GetOrgId() orgId: string,
    @Param('loanId', ParseUUIDPipe) loanId: string,
    @GetUser() user: any,
  ) {
    return this.loanService.getSchedule(orgId, loanId, user);
  }

  @Post(':loanId/guarantor-respond')
  @RequirePermissions(PERMISSIONS.LOANS_READ)
  @ApiOperation({ summary: 'Accept or decline a loan guarantor request' })
  guarantorRespond(
    @GetOrgId() orgId: string,
    @Param('loanId', ParseUUIDPipe) loanId: string,
    @Body() dto: { decision: 'accepted' | 'rejected'; notes?: string },
    @GetUser() user: any,
  ) {
    return this.loanService.respondAsGuarantor(
      orgId,
      loanId,
      dto.decision,
      dto.notes,
      user,
    );
  }

  @Post(':loanId/approve')
  @RequirePermissions(PERMISSIONS.LOANS_APPROVE)
  @ApiOperation({ summary: 'Approve a loan application' })
  approve(
    @GetOrgId() orgId: string,
    @Param('loanId', ParseUUIDPipe) loanId: string,
    @Body() dto: any,
    @GetUser() user: any,
  ) {
    return this.loanService.approve(orgId, loanId, dto, user);
  }

  @Post(':loanId/reject')
  @RequirePermissions(PERMISSIONS.LOANS_APPROVE)
  @ApiOperation({ summary: 'Reject a loan application' })
  reject(
    @GetOrgId() orgId: string,
    @Param('loanId', ParseUUIDPipe) loanId: string,
    @Body() dto: any,
    @GetUser() user: any,
  ) {
    return this.loanService.reject(orgId, loanId, dto, user);
  }

  @Post(':loanId/disburse')
  @RequirePermissions(PERMISSIONS.LOANS_DISBURSE)
  @ApiOperation({ summary: 'Disburse an approved loan and post ledger entries' })
  disburse(
    @GetOrgId() orgId: string,
    @Param('loanId', ParseUUIDPipe) loanId: string,
    @Body() dto: { channel?: string; notes?: string },
    @GetUser() user: any,
  ) {
    return this.loanService.disburse(orgId, loanId, dto, user);
  }

  @Post(':loanId/repay')
  @RequirePermissions(PERMISSIONS.LOANS_REPAY)
  @ApiOperation({ summary: 'Record a loan repayment and allocate across schedule' })
  repay(
    @GetOrgId() orgId: string,
    @Param('loanId', ParseUUIDPipe) loanId: string,
    @Body() dto: any,
    @GetUser() user: any,
  ) {
    return this.loanService.repay(orgId, loanId, dto, user);
  }
}
