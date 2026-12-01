import { SetMetadata } from '@nestjs/common';

export const REQUIRED_PERMISSIONS_KEY = 'required_permissions';
export const ALLOW_RESTRICTED_ORG_KEY = 'allow_restricted_org';

export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);

export const AllowRestrictedOrg = () =>
  SetMetadata(ALLOW_RESTRICTED_ORG_KEY, true);
