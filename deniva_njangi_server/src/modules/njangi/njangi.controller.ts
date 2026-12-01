import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId, GetUser } from '../auth/decorators/auth.decorator';
import { NjangiService } from './njangi.service';

@ApiTags('NJANGI')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('njangi')
export class NjangiController {
  constructor(private readonly njangiService: NjangiService) {}

  @Get('cycles')
  @RequirePermissions(PERMISSIONS.NJANGI_READ)
  @ApiOperation({ summary: 'List rotating Njangi cycles' })
  listCycles(@GetOrgId() orgId: string) {
    return this.njangiService.listCycles(orgId);
  }

  @Get('cycles/:cycleId')
  @RequirePermissions(PERMISSIONS.NJANGI_READ)
  @ApiOperation({ summary: 'Get Njangi cycle details, sessions, participants, and obligations' })
  getCycle(
    @GetOrgId() orgId: string,
    @Param('cycleId', ParseUUIDPipe) cycleId: string,
  ) {
    return this.njangiService.getCycleDetail(orgId, cycleId);
  }

  @Post('cycles')
  @RequirePermissions(PERMISSIONS.NJANGI_MANAGE)
  @ApiOperation({ summary: 'Create a rotating Njangi cycle with auto-generated sessions and obligations' })
  createCycle(
    @GetOrgId() orgId: string,
    @Body() dto: any,
    @GetUser() user: any,
  ) {
    return this.njangiService.createCycle(orgId, dto, user);
  }

  @Post('sessions/:sessionId/beneficiary')
  @RequirePermissions(PERMISSIONS.NJANGI_MANAGE)
  @ApiOperation({ summary: 'Assign beneficiary to a Njangi session' })
  assignBeneficiary(
    @GetOrgId() orgId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body('beneficiaryMemberId', ParseUUIDPipe) beneficiaryMemberId: string,
    @GetUser() user: any,
  ) {
    return this.njangiService.assignBeneficiary(
      orgId,
      sessionId,
      beneficiaryMemberId,
      user,
    );
  }

  @Post('sessions/:sessionId/contribute')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_CREATE)
  @ApiOperation({ summary: 'Record a member contribution toward a Njangi session' })
  contribute(
    @GetOrgId() orgId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body() dto: any,
    @GetUser() user: any,
  ) {
    return this.njangiService.recordSessionContribution(
      orgId,
      sessionId,
      dto,
      user,
    );
  }

  @Post('sessions/:sessionId/payout')
  @RequirePermissions(PERMISSIONS.NJANGI_MANAGE)
  @ApiOperation({ summary: 'Confirm beneficiary payout for a Njangi session' })
  payout(
    @GetOrgId() orgId: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body() dto: any,
    @GetUser() user: any,
  ) {
    return this.njangiService.confirmBeneficiaryPayout(
      orgId,
      sessionId,
      dto,
      user,
    );
  }
}
