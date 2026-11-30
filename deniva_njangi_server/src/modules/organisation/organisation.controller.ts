import {
  Controller,
  Get,
  Post,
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
import { GetOrgId } from '../auth/decorators/auth.decorator';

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
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current organisation info' })
  async getMe(@GetOrgId() orgId: string) {
    if (!orgId) {
      throw new UnauthorizedException('Not authenticated as an organisation');
    }
    return this.organisationService.findById(orgId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all organisations' })
  async findAll(@Query() paginationDto: PaginationDto) {
    return this.organisationService.findAll(paginationDto);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get organisation by slug' })
  async findBySlug(@Param('slug') slug: string) {
    return this.organisationService.findBySlug(slug);
  }
}
