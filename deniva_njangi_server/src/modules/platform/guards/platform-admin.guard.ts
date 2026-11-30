import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UserRepository } from '../../user/user.repository';

@Injectable()
export class PlatformAdminGuard implements CanActivate {
  constructor(private readonly userRepository: UserRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.user?.userId || request.user?.sub;

    if (!userId || request.user?.type === 'org') {
      throw new UnauthorizedException('Platform administrator sign-in required');
    }

    const user = await this.userRepository.findById(userId);
    if (!user || user.platformRole !== 'admin') {
      throw new ForbiddenException(
        'You do not have access to the platform dashboard',
      );
    }

    request.user = {
      ...request.user,
      platformAdmin: {
        id: user.id,
        name: user.name,
        email: user.email,
        platformRole: user.platformRole,
      },
    };

    return true;
  }
}
