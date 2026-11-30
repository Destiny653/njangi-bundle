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
import { GetOrgId } from '../auth/decorators/auth.decorator';

@ApiTags('MEMBERS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('members')
export class MemberController {
  constructor(private readonly memberService: MemberService) {}

  @Post()
  @ApiOperation({ summary: 'Add a new member to the organization' })
  @ApiResponse({ status: 201, description: 'Member successfully added' })
  @ApiResponse({ status: 409, description: 'User is already a member' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  create(@GetOrgId() orgId: string, @Body() createMemberDto: CreateMemberDto) {
    return this.memberService.create(orgId, createMemberDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all members of the organization' })
  @ApiResponse({
    status: 200,
    description: 'List of members retrieved successfully',
  })
  findAll(@GetOrgId() orgId: string) {
    return this.memberService.findAll(orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific member by ID' })
  @ApiResponse({ status: 200, description: 'Member retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  findOne(@Param('id') id: string, @GetOrgId() orgId: string) {
    return this.memberService.findOne(id, orgId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update member details' })
  @ApiResponse({ status: 200, description: 'Member updated successfully' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  update(
    @Param('id') id: string,
    @GetOrgId() orgId: string,
    @Body() updateMemberDto: UpdateMemberDto,
  ) {
    return this.memberService.update(id, orgId, updateMemberDto);
  }

  @Patch(':id/permissions')
  @ApiOperation({ summary: 'Update member permissions/role' })
  @ApiResponse({ status: 200, description: 'Permissions updated successfully' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  updatePermissions(
    @Param('id') id: string,
    @GetOrgId() orgId: string,
    @Body() dto: UpdateMemberPermissionsDto,
  ) {
    return this.memberService.updatePermissions(id, orgId, dto.role);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update member status' })
  @ApiResponse({ status: 200, description: 'Status updated successfully' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  updateStatus(
    @Param('id') id: string,
    @GetOrgId() orgId: string,
    @Body() dto: UpdateMemberStatusDto,
  ) {
    return this.memberService.updateStatus(id, orgId, dto.status);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a member from the organization' })
  @ApiResponse({ status: 200, description: 'Member removed successfully' })
  @ApiResponse({ status: 404, description: 'Member not found' })
  remove(@Param('id') id: string, @GetOrgId() orgId: string) {
    return this.memberService.remove(id, orgId);
  }
}
