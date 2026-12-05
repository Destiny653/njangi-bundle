import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { decodeJwt, errors } from 'jose';
import { UserRepository } from '../../user/user.repository';
import { NeonAuthService } from '../neon-auth.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly neonAuthService: NeonAuthService,
    private readonly userRepository: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authorization = request.headers?.authorization;
    if (typeof authorization !== 'string' || !authorization.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authentication required');
    }

    const token = authorization.slice(7);
    if (this.hasNeonAuthIssuer(token)) {
      const payload = await this.neonAuthService.verifyToken(token);
      const user = await this.userRepository.findByNeonAuthUserId(payload.sub);
      if (!user || user.status === 'suspended') {
        throw new ForbiddenException('Application account is unavailable');
      }

      request.user = {
        userId: user.id,
        sub: user.id,
        email: user.email,
        platformRole: user.platformRole,
        isDemo: Boolean(user.isDemo),
        type: 'member',
      };
      return true;
    }

    let payload: Record<string, unknown>;
    try {
      payload = this.jwtService.verify<Record<string, unknown>>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    request.user = this.mapLegacyPayload(payload);
    return true;
  }

  private hasNeonAuthIssuer(token: string): boolean {
    try {
      return this.neonAuthService.isTokenIssuer(decodeJwt(token).iss);
    } catch (error) {
      if (error instanceof errors.JOSEError) return false;
      throw error;
    }
  }

  private mapLegacyPayload(payload: Record<string, unknown>) {
    if (payload.type === 'org') {
      return {
        orgId: payload.orgId,
        slug: payload.slug,
        userId: payload.sub,
        memberId: payload.memberId,
        role: payload.role || 'owner',
        isDemo: Boolean(payload.isDemo),
        type: 'org',
      };
    }

    if (payload.type === 'platform') {
      return {
        userId: payload.sub,
        sub: payload.sub,
        email: payload.email,
        platformRole: payload.platformRole,
        isDemo: Boolean(payload.isDemo),
        type: 'platform',
      };
    }

    return {
      userId: payload.sub,
      sub: payload.sub,
      email: payload.email,
      isDemo: Boolean(payload.isDemo),
      type: 'member',
    };
  }
}
