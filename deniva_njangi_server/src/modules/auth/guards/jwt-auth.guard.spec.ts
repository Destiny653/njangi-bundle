jest.mock('jose', () => ({
  decodeJwt: jest.fn(),
  errors: { JOSEError: class JOSEError extends Error {} },
}));

import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { decodeJwt } from 'jose';
import { UserRepository } from '../../user/user.repository';
import { NeonAuthService } from '../neon-auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  const jwtService = { verify: jest.fn() };
  const neonAuthService = {
    isTokenIssuer: jest.fn(),
    verifyToken: jest.fn(),
  };
  const userRepository = { findByNeonAuthUserId: jest.fn() };
  let guard: JwtAuthGuard;

  const createContext = (authorization?: string) => {
    const request: { headers: Record<string, string>; user?: unknown } = {
      headers: authorization ? { authorization } : {},
    };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as ExecutionContext;
    return { context, request };
  };

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new JwtAuthGuard(
      jwtService as unknown as JwtService,
      neonAuthService as unknown as NeonAuthService,
      userRepository as unknown as UserRepository,
    );
  });

  it('resolves Neon JWT subjects to application users without issuing another token', async () => {
    (decodeJwt as jest.Mock).mockReturnValue({ iss: 'https://auth.example.test' });
    neonAuthService.isTokenIssuer.mockReturnValue(true);
    neonAuthService.verifyToken.mockResolvedValue({
      sub: 'neon-user-id',
      email: 'person@example.com',
    });
    userRepository.findByNeonAuthUserId.mockResolvedValue({
      id: 'app-user-id',
      email: 'person@example.com',
      platformRole: 'none',
      isDemo: false,
      status: 'active',
    });
    const { context, request } = createContext('Bearer neon.jwt.token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({
      userId: 'app-user-id',
      sub: 'app-user-id',
      email: 'person@example.com',
      platformRole: 'none',
      isDemo: false,
      type: 'member',
    });
    expect(jwtService.verify).not.toHaveBeenCalled();
  });

  it('continues accepting existing application JWTs', async () => {
    (decodeJwt as jest.Mock).mockReturnValue({ iss: 'application-issuer' });
    neonAuthService.isTokenIssuer.mockReturnValue(false);
    jwtService.verify.mockReturnValue({
      sub: 'app-user-id',
      type: 'org',
      orgId: 'org-id',
      memberId: 'member-id',
      role: 'admin',
    });
    const { context, request } = createContext('Bearer legacy.jwt.token');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({
      orgId: 'org-id',
      slug: undefined,
      userId: 'app-user-id',
      memberId: 'member-id',
      role: 'admin',
      isDemo: false,
      type: 'org',
    });
  });

  it('rejects Neon JWTs for suspended application accounts', async () => {
    (decodeJwt as jest.Mock).mockReturnValue({ iss: 'https://auth.example.test' });
    neonAuthService.isTokenIssuer.mockReturnValue(true);
    neonAuthService.verifyToken.mockResolvedValue({ sub: 'neon-user-id' });
    userRepository.findByNeonAuthUserId.mockResolvedValue({
      status: 'suspended',
    });
    const { context } = createContext('Bearer neon.jwt.token');

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
