import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';
import { MemberService } from './member.service';
import {
  CreateMemberDto,
  UpdateMemberDto,
  UpdateMemberPermissionsDto,
  UpdateMemberStatusDto,
} from './dto/member.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId } from '../auth/decorators/auth.decorator';

@ApiTags('MEMBERS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('members')
export class MemberController {
  constructor(private readonly memberService: MemberService) {}

  @Post()
  @RequirePermissions(PERMISSIONS.MEMBERS_MANAGE)
  @ApiOperation({ summary: 'Add a new member to the organization' })
  @ApiResponse({ status: 201, description: 'Member successfully added' })
  create(@GetOrgId() orgId: string, @Body() createMemberDto: CreateMemberDto) {
    return this.memberService.create(orgId, createMemberDto);
  }

  @Get()
  @RequirePermissions(PERMISSIONS.MEMBERS_READ)
  @ApiOperation({ summary: 'Get all members of the organization' })
  findAll(@GetOrgId() orgId: string) {
    return this.memberService.findAll(orgId);
  }

  @Get(':id/profile')
  @RequirePermissions(PERMISSIONS.MEMBERS_READ)
  @ApiOperation({ summary: 'Get complete financial profile for a member' })
  getProfile(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    return this.memberService.getFinancialProfile(id, orgId);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.MEMBERS_READ)
  @ApiOperation({ summary: 'Get a specific member by ID' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    return this.memberService.findOne(id, orgId);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.MEMBERS_MANAGE)
  @ApiOperation({ summary: 'Update member details' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
    @Body() updateMemberDto: UpdateMemberDto,
  ) {
    return this.memberService.update(id, orgId, updateMemberDto);
  }

  @Patch(':id/permissions')
  @RequirePermissions(PERMISSIONS.SETTINGS_MANAGE)
  @ApiOperation({ summary: 'Update member permissions/role' })
  updatePermissions(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
    @Body() dto: UpdateMemberPermissionsDto,
  ) {
    return this.memberService.updatePermissions(
      id,
      orgId,
      dto.role,
      dto.permissions,
      dto.approvalLimit,
    );
  }

  @Patch(':id/status')
  @RequirePermissions(PERMISSIONS.MEMBERS_MANAGE)
  @ApiOperation({ summary: 'Update member status' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
    @Body() dto: UpdateMemberStatusDto,
  ) {
    return this.memberService.updateStatus(id, orgId, dto.status);
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.MEMBERS_MANAGE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a member from the organization' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @GetOrgId() orgId: string,
  ) {
    return this.memberService.remove(id, orgId);
  }
}
