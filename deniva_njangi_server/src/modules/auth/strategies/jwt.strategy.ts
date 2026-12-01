import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET') || 'supersecretkey',
    });
  }

  validate(payload: any) {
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
