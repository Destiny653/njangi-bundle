import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { OrganisationService } from './organisation.service';
import { AuthOrganisationDto } from './dto/auth-organisation.dto';
import { CreateOrganisationDto } from './dto/create-organisation.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId, GetUserId } from '../auth/decorators/auth.decorator';
import { PlatformAdminGuard } from '../platform/guards/platform-admin.guard';

@ApiTags('ORGANISATIONS')
@Controller('organisations')
export class OrganisationController {
  constructor(private readonly organisationService: OrganisationService) {}

  @Post()
  @ApiOperation({ summary: 'Onboard a new organisation' })
  @ApiResponse({
    status: 201,
    description: 'Organisation onboarded successfully.',
  })
  async onboard(@Body() createDto: CreateOrganisationDto) {
    return this.organisationService.onboard(createDto);
  }

  @Post('authenticate')
  @ApiOperation({ summary: 'Authenticate an organisation' })
  @ApiResponse({ status: 200, description: 'Authentication successful.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  async authenticate(@Body() authDto: AuthOrganisationDto) {
    return this.organisationService.authenticate(authDto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard, TenantPermissionGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current organisation info' })
  async getMe(@GetOrgId() orgId: string) {
    if (!orgId) {
      throw new UnauthorizedException('Not authenticated as an organisation');
    }
    return this.organisationService.findById(orgId);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard, TenantPermissionGuard)
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update current organisation profile and settings' })
  async updateMe(
    @GetOrgId() orgId: string,
    @GetUserId() userId: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.organisationService.updateMe(orgId, body as any, userId);
  }

  @Get()
  @UseGuards(JwtAuthGuard, PlatformAdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all organisations (Platform Admin)' })
  async findAll(@Query() paginationDto: PaginationDto) {
    return this.organisationService.findAll(paginationDto);
  }

  @Get(':slug')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get organisation public summary by slug' })
  async findBySlug(@Param('slug') slug: string) {
    return this.organisationService.findBySlug(slug);
  }
}
