import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export const ORGANISATION_ACCESS = ['active', 'restricted', 'suspended'] as const;
export type OrganisationAccess = (typeof ORGANISATION_ACCESS)[number];

export class PlatformOrganisationQueryDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Search by name or slug' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: ORGANISATION_ACCESS })
  @IsOptional()
  @IsIn(ORGANISATION_ACCESS)
  accessStatus?: OrganisationAccess;
}

export class UpdateOrganisationAccessDto {
  @ApiProperty({ enum: ORGANISATION_ACCESS })
  @IsIn(ORGANISATION_ACCESS)
  accessStatus: OrganisationAccess;

  @ApiPropertyOptional({
    description: 'Required when restricting or suspending an organisation',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class GrantPlatformAdminDto {
  @ApiProperty({ example: 'admin@aflofi.com' })
  @IsEmail()
  email: string;
}
