import {
  Body,
  Controller,
  Get,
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
import { SavingsService } from './savings.service';

@ApiTags('SAVINGS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('savings')
export class SavingsController {
  constructor(private readonly savingsService: SavingsService) {}

  @Get('products')
  @RequirePermissions(PERMISSIONS.SAVINGS_READ)
  @ApiOperation({ summary: 'List organisation savings products' })
  listProducts(@GetOrgId() orgId: string) {
    return this.savingsService.listProducts(orgId);
  }

  @Post('products')
  @RequirePermissions(PERMISSIONS.SAVINGS_MANAGE)
  @ApiOperation({ summary: 'Create a savings product' })
  createProduct(
    @GetOrgId() orgId: string,
    @Body() dto: any,
    @GetUser() user: any,
  ) {
    return this.savingsService.createProduct(orgId, dto, user);
  }

  @Get('accounts')
  @RequirePermissions(PERMISSIONS.SAVINGS_READ)
  @ApiOperation({ summary: 'List savings accounts (members see only theirs)' })
  listAccounts(
    @GetOrgId() orgId: string,
    @GetUser() user: any,
    @Query('memberId') memberId?: string,
  ) {
    const targetMemberId = user.role === 'member' ? user.memberId : memberId;
    return this.savingsService.listAccounts(orgId, targetMemberId);
  }

  @Post('deposit')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_CREATE)
  @ApiOperation({ summary: 'Record or make a savings deposit' })
  deposit(@GetOrgId() orgId: string, @Body() dto: any, @GetUser() user: any) {
    return this.savingsService.deposit(orgId, dto, user);
  }

  @Post('withdraw')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_CREATE)
  @ApiOperation({ summary: 'Request or process a savings withdrawal' })
  withdraw(@GetOrgId() orgId: string, @Body() dto: any, @GetUser() user: any) {
    return this.savingsService.requestWithdrawal(orgId, dto, user);
  }

  @Post('transfer')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_CREATE)
  @ApiOperation({ summary: 'Transfer funds between member savings accounts' })
  transfer(@GetOrgId() orgId: string, @Body() dto: any, @GetUser() user: any) {
    return this.savingsService.transferBetweenAccounts(orgId, dto, user);
  }
}
