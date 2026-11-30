import {
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { JwtService } from '@nestjs/jwt';
import { OrganisationRepository } from '../../modules/organisation/organisation.repository';

@Injectable()
export class OrgAccessInterceptor implements NestInterceptor {
  constructor(
    private readonly jwtService: JwtService,
    private readonly organisationRepository: OrganisationRepository,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest();
    const url = `${request.originalUrl || ''} ${request.url || ''}`;

    if (
      url.includes('/auth/') ||
      url.includes('/platform') ||
      url.includes('/docs')
    ) {
      return next.handle();
    }

    const header = request.headers?.authorization as string | undefined;
    if (!header?.startsWith('Bearer ')) {
      return next.handle();
    }

    let payload: {
      type?: string;
      orgId?: string;
    };
    try {
      payload = this.jwtService.verify(header.slice(7));
    } catch {
      return next.handle();
    }

    const orgId =
      payload.type === 'org'
        ? payload.orgId
        : request.query?.organisationId ||
          request.body?.organisationId ||
          request.params?.organisationId;

    if (!orgId || typeof orgId !== 'string') {
      return next.handle();
    }

    const organisation = await this.organisationRepository.findById(orgId);
    if (!organisation) {
      return next.handle();
    }

    if (organisation.accessStatus === 'suspended') {
      throw new ForbiddenException(
        organisation.accessReason
          ? `This organization is suspended: ${organisation.accessReason}`
          : 'This organization is suspended.',
      );
    }

    const method = String(request.method || 'GET').toUpperCase();
    const readOnly = method === 'GET' || method === 'HEAD' || method === 'OPTIONS';
    if (organisation.accessStatus === 'restricted' && !readOnly) {
      throw new ForbiddenException(
        organisation.accessReason
          ? `This organization is restricted: ${organisation.accessReason}`
          : 'This organization is restricted. Changes are disabled until access is restored.',
      );
    }

    return next.handle();
  }
}
