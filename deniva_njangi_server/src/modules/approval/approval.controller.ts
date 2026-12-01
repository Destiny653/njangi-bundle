import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
import { ApprovalService } from './approval.service';

@ApiTags('APPROVALS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('approvals')
export class ApprovalController {
  constructor(private readonly approvalService: ApprovalService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_READ)
  @ApiOperation({ summary: 'List organisation approval requests queue' })
  list(@GetOrgId() orgId: string, @Query('status') status?: string) {
    return this.approvalService.list(orgId, status);
  }

  @Post(':id/review')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_APPROVE)
  @ApiOperation({ summary: 'Approve or reject a pending request (maker-checker enforced)' })
  review(
    @GetOrgId() orgId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: { decision: 'approved' | 'rejected'; notes?: string },
    @GetUser() user: any,
  ) {
    return this.approvalService.review(
      orgId,
      id,
      dto.decision,
      dto.notes,
      user,
    );
  }
}
