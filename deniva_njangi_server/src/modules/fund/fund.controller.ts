import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  Param,
  Patch,
  ParseUUIDPipe,
  NotFoundException,
  Delete,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FundService } from './fund.service';
import { CreateFundDto } from './dto/create-fund.dto';
import { UpdateFundDto } from './dto/update-fund.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId } from '../auth/decorators/auth.decorator';

@ApiTags('FUNDS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('funds')
export class FundController {
  constructor(private readonly fundService: FundService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.FUNDS_MANAGE)
  @ApiOperation({ summary: 'Create a new fund' })
  async create(
    @GetOrgId() orgId: string,
    @Body() createFundDto: CreateFundDto,
  ) {
    return this.fundService.create({
      ...createFundDto,
      organisationId: orgId,
      amount: String(createFundDto.amount),
    } as any);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.FUNDS_READ)
  @ApiOperation({ summary: 'Get all funds for current organisation' })
  async findAll(@GetOrgId() orgId: string) {
    return this.fundService.findAll(orgId);
  }

  @Get('accounts/:accountNumber')
  @RequirePermissions(PERMISSIONS.FUNDS_READ)
  @ApiOperation({ summary: 'Get account details by account number (tenant-scoped)' })
  async findAccount(
    @Param('accountNumber') accountNumber: string,
    @GetOrgId() orgId: string,
  ) {
    return this.fundService.findAccountByNumber(accountNumber, orgId);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.FUNDS_READ)
  @ApiOperation({ summary: 'Get a fund by id (tenant-scoped)' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    const fund = await this.fundService.findById(id, orgId);
    if (!fund) throw new NotFoundException('Fund not found');
    return fund;
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.FUNDS_MANAGE)
  @ApiOperation({ summary: 'Update a fund (tenant-scoped)' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
    @Body() updateFundDto: UpdateFundDto,
  ) {
    return this.fundService.update(id, updateFundDto, orgId);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.FUNDS_MANAGE)
  @ApiOperation({ summary: 'Delete a fund (only when no transactions exist)' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    return this.fundService.remove(id, orgId);
  }
}
