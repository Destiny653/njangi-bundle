import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId } from '../auth/decorators/auth.decorator';
import { AutomationService } from './automation.service';

@ApiTags('AUTOMATION')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('automation')
export class AutomationController {
  constructor(private readonly automationService: AutomationService) {}

  @Get('runs')
  @RequirePermissions(PERMISSIONS.AUDIT_READ)
  @ApiOperation({ summary: 'List background automation job runs for this organisation' })
  listRuns(@GetOrgId() orgId: string) {
    return this.automationService.listJobRuns(orgId);
  }

  @Post('run')
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @ApiOperation({ summary: 'Run overdue loan/contribution checks & reminders now' })
  runNow(@GetOrgId() orgId: string, @Query('force') force?: string) {
    return this.automationService.runDueChecks(orgId, force !== 'false');
  }
}
