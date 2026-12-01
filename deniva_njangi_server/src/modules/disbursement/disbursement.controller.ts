import { Controller, Post, Body, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DisbursementService } from './disbursement.service';
import { CreateDisbursementRuleDto } from './dto/disbursement-rule.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId } from '../auth/decorators/auth.decorator';

@ApiTags('DISBURSEMENTS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('disbursement-rules')
export class DisbursementController {
  constructor(private readonly disbursementService: DisbursementService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.FUNDS_MANAGE)
  @ApiOperation({ summary: 'Create a disbursement rule' })
  async createRule(
    @GetOrgId() orgId: string,
    @Body() dto: CreateDisbursementRuleDto,
  ) {
    return this.disbursementService.createRule({
      ...dto,
      organisationId: orgId,
    });
  }

  @Get()
  @RequirePermissions(PERMISSIONS.FUNDS_READ)
  @ApiOperation({ summary: 'Get all rules for current organisation' })
  async getRules(@GetOrgId() orgId: string) {
    return this.disbursementService.findAllRules(orgId);
  }
}
