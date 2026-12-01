import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  Param,
  Delete,
  Patch,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SessionService } from './session.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId } from '../auth/decorators/auth.decorator';
import { AssignBeneficiaryDto } from './dto/assign-beneficiary.dto';

@ApiTags('SESSIONS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('sessions')
export class SessionController {
  constructor(private readonly sessionService: SessionService) {}

  @Post('generate')
  @RequirePermissions(PERMISSIONS.NJANGI_MANAGE)
  @ApiOperation({ summary: 'Generate all sessions for a Njangi cycle' })
  async generate(
    @GetOrgId() orgId: string,
    @Body() body: { startDate: string; organisationId?: string },
  ) {
    return this.sessionService.generateCycle(orgId, body.startDate);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.NJANGI_READ)
  @ApiOperation({ summary: 'Get all sessions for current organisation' })
  async findAll(
    @GetOrgId() orgId: string,
    @Query('duration') duration?: string,
  ) {
    return this.sessionService.findAll(orgId, duration);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.NJANGI_READ)
  @ApiOperation({ summary: 'Get a single session with its contributors' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    return this.sessionService.findOne(id, orgId);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.NJANGI_MANAGE)
  @ApiOperation({ summary: 'Update session (e.g. choose beneficiary)' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
    @Body() data: any,
  ) {
    return await this.sessionService.update(id, data, orgId);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.NJANGI_MANAGE)
  @ApiOperation({ summary: 'Delete a session' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    return await this.sessionService.remove(id, orgId);
  }

  @Post(':id/assign-beneficiary')
  @RequirePermissions(PERMISSIONS.NJANGI_MANAGE)
  @ApiOperation({
    summary: 'Assign beneficiary to session and optionally calculate payout',
  })
  async assignBeneficiary(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
    @Body() data: AssignBeneficiaryDto,
  ) {
    return this.sessionService.assignBeneficiary(id, data, orgId);
  }

  @Patch(':id/start')
  @RequirePermissions(PERMISSIONS.NJANGI_MANAGE)
  @ApiOperation({ summary: 'Start a session (change status to ongoing)' })
  async start(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    return this.sessionService.startSession(id, orgId);
  }

  @Patch(':id/complete')
  @RequirePermissions(PERMISSIONS.NJANGI_MANAGE)
  @ApiOperation({ summary: 'Complete a session (change status to completed)' })
  async complete(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    return this.sessionService.completeSession(id, orgId);
  }

  @Patch(':id/cancel')
  @RequirePermissions(PERMISSIONS.NJANGI_MANAGE)
  @ApiOperation({ summary: 'Cancel a session' })
  async cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    return this.sessionService.cancelSession(id, orgId);
  }
}
