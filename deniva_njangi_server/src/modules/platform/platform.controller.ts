import {
  Body,
  Controller,
  Delete,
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
import { PlatformAdminGuard } from './guards/platform-admin.guard';
import { PlatformService } from './platform.service';
import {
  GrantPlatformAdminDto,
  PlatformOrganisationQueryDto,
  UpdateOrganisationAccessDto,
} from './dto/platform.dto';
import { GetUser } from '../auth/decorators/auth.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('PLATFORM')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PlatformAdminGuard)
@Controller('platform')
export class PlatformController {
  constructor(private readonly platformService: PlatformService) {}

  @Get('me')
  @ApiOperation({ summary: 'Current platform administrator' })
  me(@GetUser() user: { platformAdmin: PlatformAdmin }) {
    return this.platformService.getMe(user.platformAdmin);
  }

  @Get('overview')
  @ApiOperation({ summary: 'Platform monitoring overview' })
  overview() {
    return this.platformService.overview();
  }

  @Get('organisations')
  @ApiOperation({ summary: 'List registered organisations' })
  organisations(@Query() query: PlatformOrganisationQueryDto) {
    return this.platformService.listOrganisations(query);
  }

  @Get('organisations/:id')
  @ApiOperation({ summary: 'Organisation monitoring detail' })
  organisation(@Param('id', ParseUUIDPipe) id: string) {
    return this.platformService.getOrganisation(id);
  }

  @Patch('organisations/:id/access')
  @ApiOperation({ summary: 'Restore, restrict, suspend, or archive an organisation' })
  updateAccess(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrganisationAccessDto,
    @GetUser() user: { platformAdmin: PlatformAdmin },
  ) {
    return this.platformService.updateAccess(id, user.platformAdmin, dto);
  }

  @Get('plans')
  @ApiOperation({ summary: 'List SaaS subscription plans' })
  plans() {
    return this.platformService.listPlans();
  }

  @Post('plans')
  @ApiOperation({ summary: 'Create or update a SaaS subscription plan' })
  upsertPlan(
    @Body() dto: any,
    @GetUser() user: { platformAdmin: PlatformAdmin },
  ) {
    return this.platformService.upsertPlan(user.platformAdmin, dto);
  }

  @Get('subscriptions')
  @ApiOperation({ summary: 'List organisation subscriptions' })
  subscriptions() {
    return this.platformService.listSubscriptions();
  }

  @Patch('subscriptions/:orgId')
  @ApiOperation({ summary: 'Assign or update organisation subscription plan' })
  assignSubscription(
    @Param('orgId', ParseUUIDPipe) orgId: string,
    @Body() dto: { planCode: string; billingCycle?: string; status?: string },
    @GetUser() user: { platformAdmin: PlatformAdmin },
  ) {
    return this.platformService.assignSubscription(
      orgId,
      user.platformAdmin,
      dto,
    );
  }

  @Get('users')
  @ApiOperation({ summary: 'List platform users' })
  users(@Query('search') search?: string) {
    return this.platformService.listPlatformUsers(search);
  }

  @Patch('users/:id')
  @ApiOperation({ summary: 'Update user status or platform role' })
  updateUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: { status?: string; platformRole?: string },
    @GetUser() user: { platformAdmin: PlatformAdmin },
  ) {
    return this.platformService.updateUserStatus(id, user.platformAdmin, dto);
  }

  @Get('transactions')
  @ApiOperation({ summary: 'Monitor global platform and subscription billing transactions' })
  transactions() {
    return this.platformService.listTransactionsSummary();
  }

  @Get('monitoring')
  @ApiOperation({ summary: 'System, database, and background job health metrics' })
  monitoring() {
    return this.platformService.getMonitoringHealth();
  }

  @Get('support')
  @ApiOperation({ summary: 'List support and dispute tickets' })
  supportTickets() {
    return this.platformService.listSupportTickets();
  }

  @Patch('support/:id')
  @ApiOperation({ summary: 'Update or resolve a support ticket' })
  updateSupportTicket(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: { status?: string; resolutionNotes?: string; priority?: string },
    @GetUser() user: { platformAdmin: PlatformAdmin },
  ) {
    return this.platformService.updateSupportTicket(id, user.platformAdmin, dto);
  }

  @Post('notifications/broadcast')
  @ApiOperation({ summary: 'Send platform announcement notification' })
  broadcast(
    @Body() dto: { title: string; message: string; organisationId?: string },
    @GetUser() user: { platformAdmin: PlatformAdmin },
  ) {
    return this.platformService.broadcastNotification(user.platformAdmin, dto);
  }

  @Get('settings')
  @ApiOperation({ summary: 'Get global platform settings' })
  settings() {
    return this.platformService.getPlatformSettings();
  }

  @Patch('settings')
  @ApiOperation({ summary: 'Update a global platform setting' })
  updateSetting(
    @Body() dto: { key: string; value: Record<string, unknown> },
    @GetUser() user: { platformAdmin: PlatformAdmin },
  ) {
    return this.platformService.updatePlatformSetting(
      user.platformAdmin,
      dto.key,
      dto.value,
    );
  }

  @Get('activity')
  @ApiOperation({ summary: 'Platform audit activity' })
  activity(@Query() query: PaginationDto) {
    return this.platformService.listActivity(query.page, query.limit);
  }

  @Get('admins')
  @ApiOperation({ summary: 'List platform administrators' })
  admins() {
    return this.platformService.listAdmins();
  }

  @Patch('admins')
  @ApiOperation({ summary: 'Grant platform administrator access' })
  grant(
    @Body() dto: GrantPlatformAdminDto,
    @GetUser() user: { platformAdmin: PlatformAdmin },
  ) {
    return this.platformService.grantAdmin(user.platformAdmin, dto);
  }

  @Delete('admins/:id')
  @ApiOperation({ summary: 'Revoke platform administrator access' })
  revoke(
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser() user: { platformAdmin: PlatformAdmin },
  ) {
    return this.platformService.revokeAdmin(user.platformAdmin, id);
  }
}

type PlatformAdmin = {
  id: string;
  name: string;
  email: string | null;
  platformRole: string;
};
