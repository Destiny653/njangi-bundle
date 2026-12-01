import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantPermissionGuard } from '../auth/guards/tenant-permission.guard';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { PERMISSIONS } from '../auth/rbac';
import { GetOrgId, GetUser } from '../auth/decorators/auth.decorator';
import { DocumentService } from './document.service';

@ApiTags('DOCUMENTS')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantPermissionGuard)
@Controller('documents')
export class DocumentController {
  constructor(private readonly documentService: DocumentService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_READ)
  @ApiOperation({ summary: 'List organisation or member documents and receipts' })
  list(
    @GetOrgId() orgId: string,
    @GetUser() user: any,
    @Query('memberId') memberId?: string,
    @Query('documentType') documentType?: string,
    @Query('entityType') entityType?: string,
    @Query('entityId') entityId?: string,
  ) {
    const effectiveMemberId =
      user.role === 'member' ? user.memberId : memberId;
    return this.documentService.list(orgId, {
      memberId: effectiveMemberId,
      documentType,
      entityType,
      entityId,
    });
  }

  @Get('verify/:documentNumber')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_READ)
  @ApiOperation({ summary: 'Verify document authenticity hash' })
  verify(
    @GetOrgId() orgId: string,
    @Param('documentNumber') documentNumber: string,
  ) {
    return this.documentService.verifyByNumber(orgId, documentNumber);
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.TRANSACTIONS_READ)
  @ApiOperation({ summary: 'Get document details' })
  findOne(
    @GetOrgId() orgId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.documentService.findById(orgId, id);
  }
}
