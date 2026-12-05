import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, eq } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../../core/db/database.module';
import * as schema from '../../../core/db/schemas';
import {
  ALLOW_RESTRICTED_ORG_KEY,
  REQUIRED_PERMISSIONS_KEY,
} from '../decorators/permissions.decorator';
import { hasAllPermissions, resolveMemberPermissions } from '../rbac';

@Injectable()
export class TenantPermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    const requiredPermissions =
      this.reflector.getAllAndOverride<string[]>(REQUIRED_PERMISSIONS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) || [];

    const allowRestricted =
      this.reflector.getAllAndOverride<boolean>(ALLOW_RESTRICTED_ORG_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) || false;

    const method = (request.method || 'GET').toUpperCase();
    const isReadOnly = method === 'GET' || method === 'HEAD' || method === 'OPTIONS';

    // Determine target orgId cleanly: org tokens ALWAYS enforce token orgId.
    let targetOrgId: string | undefined = user.orgId;
    if (!targetOrgId) {
      targetOrgId =
        request.params?.orgId ||
        request.query?.orgId ||
        request.query?.organisationId ||
        request.body?.organisationId ||
        request.headers?.['x-organisation-id'];
    }

    if (!targetOrgId) {
      throw new UnauthorizedException('Organisation context required');
    }

    const [org] = await this.db
      .select({
        id: schema.organisations.id,
        accessStatus: schema.organisations.accessStatus,
        accessReason: schema.organisations.accessReason,
      })
      .from(schema.organisations)
      .where(eq(schema.organisations.id, targetOrgId))
      .limit(1);

    if (!org) {
      throw new ForbiddenException('Organisation not found');
    }

    if (org.accessStatus === 'suspended') {
      throw new ForbiddenException(
        org.accessReason
          ? `Organisation is suspended: ${org.accessReason}`
          : 'Organisation is suspended',
      );
    }

    if (org.accessStatus === 'restricted' && !isReadOnly && !allowRestricted) {
      throw new ForbiddenException(
        org.accessReason
          ? `Organisation is restricted from performing write operations: ${org.accessReason}`
          : 'Organisation is restricted from performing write operations',
      );
    }

    let role = 'member';
    let permissions = resolveMemberPermissions('member');
    let memberId: string | undefined = user.memberId;

    if (user.type === 'org') {
      role = user.role || 'owner';
      permissions = resolveMemberPermissions(role);
      if (user.memberId) {
        const [member] = await this.db
          .select()
          .from(schema.members)
          .where(
            and(
              eq(schema.members.id, user.memberId),
              eq(schema.members.organisationId, org.id),
            ),
          )
          .limit(1);
        if (member) {
          role = member.role;
          permissions = resolveMemberPermissions(member.role, member.permissions);
          memberId = member.id;
        }
      }
    } else {
      const userId = user.userId || user.sub;
      if (!userId) {
        throw new UnauthorizedException('Invalid user context');
      }
      const [member] = await this.db
        .select()
        .from(schema.members)
        .where(
          and(
            eq(schema.members.userId, userId),
            eq(schema.members.organisationId, org.id),
            eq(schema.members.status, 'active'),
          ),
        )
        .limit(1);

      if (!member) {
        throw new ForbiddenException(
          'You do not have active membership in this organisation',
        );
      }
      role = member.role;
      permissions = resolveMemberPermissions(member.role, member.permissions);
      memberId = member.id;
    }

    if (
      requiredPermissions.length > 0 &&
      !hasAllPermissions(permissions, requiredPermissions)
    ) {
      throw new ForbiddenException('Insufficient permissions for this action');
    }

    request.user = {
      ...user,
      orgId: org.id,
      memberId,
      role,
      permissions: Array.from(permissions),
    };

    return true;
  }
}
