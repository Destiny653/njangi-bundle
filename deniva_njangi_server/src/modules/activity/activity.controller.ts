import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId } from '../auth/decorators/auth.decorator';
import { ActivityService } from './activity.service';

@ApiTags('ACTIVITY & SEARCH')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller()
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get('activity')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_READ)
  @ApiOperation({ summary: 'List organisation activity logs' })
  listActivity(
    @GetOrgId() orgId: string,
    @Query('entityType') entityType?: string,
    @Query('eventType') eventType?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.activityService.list(orgId, {
      entityType,
      eventType,
      search,
      page,
      limit,
    });
  }

  @Get('search')
  @RequirePermissions(PERMISSIONS.FUNDS_READ)
  @ApiOperation({ summary: 'Global tenant-scoped search' })
  search(@GetOrgId() orgId: string, @Query('q') q: string) {
    return this.activityService.globalSearch(orgId, q || '');
  }
}
