jest.mock('jose', () => ({
  createRemoteJWKSet: jest.fn().mockReturnValue({}),
  errors: { JOSEError: class JOSEError extends Error {} },
  jwtVerify: jest.fn(),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { UserRepository } from '../user/user.repository';
import { OrganisationRepository } from '../organisation/organisation.repository';
import { MemberRepository } from '../member/member.repository';
import { OtpRepository } from './otp.repository';
import { NotificationRepository } from '../notification/notification.repository';
import { OtpEmailService } from './otp-email.service';
import { NeonAuthService } from './neon-auth.service';

describe('AuthService Neon Auth sign-in', () => {
  let service: AuthService;
  const userRepository = {
    findNeonAuthIdentity: jest.fn(),
    findByNeonAuthUserId: jest.fn(),
    findByEmailInsensitive: jest.fn(),
    linkNeonAuthUserIfUnlinked: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const organisationRepository = {
    findBySlug: jest.fn(),
  };
  const memberRepository = {
    hasActiveMembership: jest.fn(),
    findMemberInOrganisation: jest.fn(),
  };
  const otpRepository = {};
  const jwtService = {
    sign: jest.fn().mockReturnValue('application-session'),
  };
  const notificationRepository = {};
  const otpEmailService = {};
  const neonAuthService = {
    signIn: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserRepository, useValue: userRepository },
        { provide: OrganisationRepository, useValue: organisationRepository },
        { provide: MemberRepository, useValue: memberRepository },
        { provide: OtpRepository, useValue: otpRepository },
        { provide: JwtService, useValue: jwtService },
        { provide: NotificationRepository, useValue: notificationRepository },
        { provide: OtpEmailService, useValue: otpEmailService },
        { provide: NeonAuthService, useValue: neonAuthService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('authenticates Neon credentials and resolves the identity', async () => {
    const user = {
      id: 'app-user-id',
      name: 'Platform Admin',
      email: 'admin@example.com',
      platformRole: 'admin',
      isDemo: false,
      status: 'active',
    };
    neonAuthService.signIn.mockResolvedValue({ sub: 'neon-user-id' });
    userRepository.findNeonAuthIdentity.mockResolvedValue({
      id: 'neon-user-id',
      name: 'Platform Admin',
      email: 'admin@example.com',
      emailVerified: true,
    });
    userRepository.findByNeonAuthUserId.mockResolvedValue(user);
    userRepository.update.mockResolvedValue(user);

    await expect(
      service.loginWithNeonAuthCredentials(
        'admin@example.com',
        'valid-password',
        'platform',
      ),
    ).resolves.toMatchObject({ access_token: 'application-session' });
    expect(neonAuthService.signIn).toHaveBeenCalledWith(
      'admin@example.com',
      'valid-password',
    );
  });

  it('rejects Neon identities whose email has not been verified', async () => {
    userRepository.findNeonAuthIdentity.mockResolvedValue({
      id: 'neon-user-id',
      email: 'admin@example.com',
      emailVerified: false,
    });

    await expect(
      service.authenticateNeonAuthUser(
        'neon-user-id',
        'platform',
      ),
    ).rejects.toThrow('Verify your email address with Neon Auth');
    expect(userRepository.findByNeonAuthUserId).not.toHaveBeenCalled();
  });

  it('creates a platform profile without granting a platform role', async () => {
    userRepository.findNeonAuthIdentity.mockResolvedValue({
      id: 'neon-user-id',
      name: 'Platform User',
      email: 'admin@example.com',
      emailVerified: true,
    });
    userRepository.findByNeonAuthUserId.mockResolvedValue(null);
    userRepository.findByEmailInsensitive.mockResolvedValue(null);
    userRepository.create.mockResolvedValue({
      id: 'app-user-id',
      name: 'Platform User',
      email: 'admin@example.com',
      platformRole: 'none',
      status: 'active',
    });

    await expect(
      service.authenticateNeonAuthUser(
        'neon-user-id',
        'platform',
      ),
    ).rejects.toThrow('no platform administration role');
    expect(userRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'admin@example.com',
        neonAuthUserId: 'neon-user-id',
        isVerified: true,
      }),
    );
    expect(jwtService.sign).not.toHaveBeenCalled();
  });

  it('issues a platform session only for an app administrator', async () => {
    const user = {
      id: 'app-user-id',
      name: 'Platform Admin',
      email: 'admin@example.com',
      platformRole: 'admin',
      isDemo: false,
      status: 'active',
    };
    userRepository.findNeonAuthIdentity.mockResolvedValue({
      id: 'neon-user-id',
      name: 'Platform Admin',
      email: 'admin@example.com',
      emailVerified: true,
    });
    userRepository.findByNeonAuthUserId.mockResolvedValue(user);
    userRepository.update.mockResolvedValue(user);

    await expect(
      service.authenticateNeonAuthUser(
        'neon-user-id',
        'platform',
      ),
    ).resolves.toEqual({
      access_token: 'application-session',
      user: {
        id: 'app-user-id',
        name: 'Platform Admin',
        email: 'admin@example.com',
        platformRole: 'admin',
        isDemo: false,
      },
    });
    expect(jwtService.sign).toHaveBeenCalledWith({
      email: 'admin@example.com',
      sub: 'app-user-id',
      type: 'platform',
      platformRole: 'admin',
      isDemo: false,
    });
  });

  it('requires an active member record for member sign-in', async () => {
    const user = {
      id: 'app-user-id',
      name: 'Member',
      email: 'member@example.com',
      status: 'active',
    };
    userRepository.findNeonAuthIdentity.mockResolvedValue({
      id: 'neon-user-id',
      email: 'member@example.com',
      emailVerified: true,
    });
    userRepository.findByNeonAuthUserId.mockResolvedValue(user);
    memberRepository.hasActiveMembership.mockResolvedValue(false);

    await expect(
      service.authenticateNeonAuthUser(
        'neon-user-id',
        'member',
      ),
    ).rejects.toThrow('No active organization membership');
  });

  it('does not allow a member role to use organization administration sign-in', async () => {
    const user = {
      id: 'app-user-id',
      name: 'Member',
      email: 'member@example.com',
      status: 'active',
    };
    userRepository.findNeonAuthIdentity.mockResolvedValue({
      id: 'neon-user-id',
      email: 'member@example.com',
      emailVerified: true,
    });
    userRepository.findByNeonAuthUserId.mockResolvedValue(user);
    organisationRepository.findBySlug.mockResolvedValue({
      id: 'organisation-id',
      slug: 'my-organisation',
      name: 'My Organisation',
      accessStatus: 'active',
      isDemo: false,
    });
    memberRepository.findMemberInOrganisation.mockResolvedValue({
      id: 'member-id',
      role: 'member',
      status: 'active',
    });

    await expect(
      service.authenticateNeonAuthUser(
        'neon-user-id',
        'org',
        'my-organisation',
      ),
    ).rejects.toThrow('does not have an active administrator role');
  });

  it('issues a member session only for a user with active membership', async () => {
    userRepository.findNeonAuthIdentity.mockResolvedValue({
      id: 'neon-user-id',
      email: 'member@example.com',
      emailVerified: true,
    });
    userRepository.findByNeonAuthUserId.mockResolvedValue({
      id: 'app-user-id',
      name: 'Member',
      email: 'member@example.com',
      status: 'active',
      isDemo: false,
    });
    memberRepository.hasActiveMembership.mockResolvedValue(true);

    await expect(
      service.authenticateNeonAuthUser('neon-user-id', 'member'),
    ).resolves.toMatchObject({ access_token: 'application-session' });
    expect(jwtService.sign).toHaveBeenCalledWith({
      email: 'member@example.com',
      sub: 'app-user-id',
      type: 'member',
      isDemo: false,
    });
  });

  it('issues an organization session with the authorized membership context', async () => {
    userRepository.findNeonAuthIdentity.mockResolvedValue({
      id: 'neon-user-id',
      email: 'admin@example.com',
      emailVerified: true,
    });
    userRepository.findByNeonAuthUserId.mockResolvedValue({
      id: 'app-user-id',
      name: 'Org Admin',
      email: 'admin@example.com',
      status: 'active',
      isDemo: false,
    });
    organisationRepository.findBySlug.mockResolvedValue({
      id: 'organisation-id',
      slug: 'my-organisation',
      name: 'My Organisation',
      accessStatus: 'active',
      isDemo: false,
    });
    memberRepository.findMemberInOrganisation.mockResolvedValue({
      id: 'membership-id',
      role: 'admin',
      status: 'active',
    });

    await expect(
      service.authenticateNeonAuthUser(
        'neon-user-id',
        'org',
        'my-organisation',
      ),
    ).resolves.toMatchObject({ access_token: 'application-session' });
    expect(jwtService.sign).toHaveBeenCalledWith({
      orgId: 'organisation-id',
      slug: 'my-organisation',
      sub: 'app-user-id',
      memberId: 'membership-id',
      role: 'admin',
      isDemo: false,
      type: 'org',
    });
  });
});
