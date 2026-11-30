import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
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
  @ApiOperation({ summary: 'Restore, restrict, or suspend an organisation' })
  updateAccess(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrganisationAccessDto,
    @GetUser() user: { platformAdmin: PlatformAdmin },
  ) {
    return this.platformService.updateAccess(id, user.platformAdmin, dto);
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
