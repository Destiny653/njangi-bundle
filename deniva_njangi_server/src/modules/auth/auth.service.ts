import {
  Injectable,
  UnauthorizedException,
  Logger,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRepository } from '../user/user.repository';
import { OtpRepository } from './otp.repository';
import { OrganisationRepository } from '../organisation/organisation.repository';
import { MemberRepository } from '../member/member.repository';
import * as bcrypt from 'bcryptjs';
import { addMinutes } from 'date-fns';
import { NotificationRepository } from '../notification/notification.repository';
import { randomInt, randomUUID } from 'crypto';
import { OtpEmailService } from './otp-email.service';
import { NeonAuthService } from './neon-auth.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly organisationRepository: OrganisationRepository,
    private readonly memberRepository: MemberRepository,
    private readonly otpRepository: OtpRepository,
    private readonly jwtService: JwtService,
    private readonly notificationRepository: NotificationRepository,
    private readonly otpEmailService: OtpEmailService,
    private readonly neonAuthService: NeonAuthService,
  ) {}

  isDemoModeEnabled(): boolean {
    return process.env.DEMO_MODE === 'true';
  }

  private async findUserByIdentifier(identifier: string) {
    const clean = identifier.trim();
    if (clean.includes('@')) {
      return this.userRepository.findByEmail(clean.toLowerCase());
    }
    return this.userRepository.findByPhone(clean);
  }

  async loginWithNeonAuthCredentials(
    email: string,
    password: string,
    context: 'platform' | 'org' | 'member',
    slug?: string,
  ) {
    const identity = await this.neonAuthService.signIn(email, password);
    return this.authenticateNeonAuthUser(identity.sub, context, slug);
  }

  async authenticateNeonAuthUser(
    neonAuthUserId: string,
    context: 'platform' | 'org' | 'member',
    slug?: string,
  ) {
    const identity =
      await this.userRepository.findNeonAuthIdentity(neonAuthUserId);
    if (!identity || !identity.emailVerified || !identity.email) {
      throw new UnauthorizedException(
        'Verify your email address with Neon Auth before signing in.',
      );
    }

    let user = await this.userRepository.findByNeonAuthUserId(neonAuthUserId);
    if (!user) {
      const email = identity.email.trim().toLowerCase();
      const matchingUser =
        await this.userRepository.findByEmailInsensitive(email);

      if (matchingUser?.neonAuthUserId === neonAuthUserId) {
        user = matchingUser;
      } else if (matchingUser?.neonAuthUserId) {
        throw new ForbiddenException(
          'This application account is linked to a different Neon Auth user.',
        );
      } else if (matchingUser) {
        const linkedUser = await this.userRepository.linkNeonAuthUserIfUnlinked(
          matchingUser.id,
          neonAuthUserId,
        );
        if (!linkedUser) {
          user = await this.userRepository.findByNeonAuthUserId(neonAuthUserId);
          if (!user) {
            throw new ForbiddenException(
              'This application account is already linked to another Neon Auth user.',
            );
          }
        } else {
          user = linkedUser;
        }
      } else if (context === 'platform') {
        user = await this.userRepository.create({
          name: identity.name?.trim() || email.split('@')[0],
          code: `NEON-${randomUUID()}`,
          email,
          neonAuthUserId,
          isVerified: true,
        });
      } else {
        throw new UnauthorizedException(
          'No application account is linked to this Neon Auth email.',
        );
      }
    }

    if (!user) {
      throw new InternalServerErrorException(
        'Unable to link the Neon Auth account.',
      );
    }

    if (user.status === 'suspended') {
      throw new ForbiddenException('Account is suspended');
    }

    if (context === 'platform') {
      if (user.platformRole !== 'admin' && user.platformRole !== 'support') {
        throw new ForbiddenException(
          'Neon Auth succeeded, but this account has no platform administration role.',
        );
      }

      await this.userRepository.update(user.id, { lastLoginAt: new Date() });
      const accessToken = this.jwtService.sign({
        email: user.email,
        sub: user.id,
        type: 'platform',
        platformRole: user.platformRole,
        isDemo: Boolean(user.isDemo),
      });
      return {
        access_token: accessToken,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          platformRole: user.platformRole,
          isDemo: Boolean(user.isDemo),
        },
      };
    }

    if (context === 'member') {
      const hasActiveMembership =
        await this.memberRepository.hasActiveMembership(user.id);
      if (!hasActiveMembership) {
        throw new ForbiddenException(
          'No active organization membership is linked to this account.',
        );
      }

      await this.userRepository.update(user.id, {
        lastLoginAt: new Date(),
        isVerified: true,
      });
      const accessToken = this.jwtService.sign({
        email: user.email,
        sub: user.id,
        type: 'member',
        isDemo: Boolean(user.isDemo),
      });
      return {
        access_token: accessToken,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          isDemo: Boolean(user.isDemo),
        },
      };
    }

    if (!slug?.trim()) {
      throw new BadRequestException('Organization slug is required.');
    }

    const organisation = await this.organisationRepository.findBySlug(
      slug.trim(),
    );
    if (!organisation) {
      throw new UnauthorizedException('Invalid organization sign-in details.');
    }
    if (organisation.accessStatus === 'suspended') {
      throw new ForbiddenException(
        organisation.accessReason || 'Organisation is currently suspended',
      );
    }

    const membership = await this.memberRepository.findMemberInOrganisation(
      user.id,
      organisation.id,
    );
    const adminRoles = [
      'owner',
      'admin',
      'treasurer',
      'accountant',
      'loan_officer',
      'moderator',
      'auditor',
    ];
    if (
      !membership ||
      membership.status !== 'active' ||
      !adminRoles.includes(membership.role)
    ) {
      throw new ForbiddenException(
        'This account does not have an active administrator role in this organisation.',
      );
    }

    await this.userRepository.update(user.id, { lastLoginAt: new Date() });
    const isDemo = Boolean(organisation.isDemo || user.isDemo);
    const accessToken = this.jwtService.sign({
      orgId: organisation.id,
      slug: organisation.slug,
      sub: user.id,
      memberId: membership.id,
      role: membership.role,
      isDemo,
      type: 'org',
    });
    return {
      access_token: accessToken,
      organisation: {
        id: organisation.id,
        name: organisation.name,
        slug: organisation.slug,
        isDemo,
      },
      official: {
        id: user.id,
        name: user.name,
        phone: user.phone || '',
        email: user.email || '',
        memberId: membership.id,
        role: membership.role,
      },
    };
  }

  async requestMemberOtp(identifierRaw: string, pass: string) {
    if (!identifierRaw?.trim()) {
      throw new BadRequestException('Email or phone identifier is required');
    }
    const identifier = identifierRaw.trim().toLowerCase();
    const user = await this.findUserByIdentifier(identifier);
    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.status === 'suspended') {
      throw new ForbiddenException('Account is suspended');
    }

    const isMatch = await bcrypt.compare(pass, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const targetEmail = user.email || identifier;
    return this.issueOtp(
      targetEmail,
      identifier,
      'member_login',
      'member',
      Boolean(user.isDemo),
    );
  }

  async verifyMemberOtp(identifierRaw: string, code: string) {
    if (!identifierRaw?.trim()) {
      throw new BadRequestException('Email or phone identifier is required');
    }
    const identifier = identifierRaw.trim().toLowerCase();
    try {
      const validOtp = await this.otpRepository.findValidOtp(
        identifier,
        code,
        'member_login',
      );
      if (!validOtp) {
        throw new UnauthorizedException('Invalid or expired OTP');
      }

      const user = await this.findUserByIdentifier(identifier);
      if (!user) throw new NotFoundException('User no longer exists');

      await this.otpRepository.deleteByIdentifier(identifier, 'member_login');
      await this.userRepository.update(user.id, {
        lastLoginAt: new Date(),
        isVerified: true,
      } as any);

      await this.notificationRepository.create({
        userId: user.id,
        title: 'Login Successful',
        message: 'You have successfully logged in.',
        type: 'auth',
        isDemo: Boolean(user.isDemo),
      });

      const payload = {
        email: user.email,
        sub: user.id,
        type: 'member',
        isDemo: Boolean(user.isDemo),
      };
      return {
        access_token: this.jwtService.sign(payload),
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          isDemo: Boolean(user.isDemo),
        },
      };
    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Member verification failed');
    }
  }

  async requestOrgOtp(slug: string, passcode: string, email?: string) {
    const org = await this.organisationRepository.findBySlug(slug.trim());
    if (!org) {
      throw new UnauthorizedException('Invalid organisation credentials');
    }

    if (org.accessStatus === 'suspended') {
      throw new ForbiddenException(
        org.accessReason || 'Organisation is currently suspended',
      );
    }

    const adminUser = email
      ? await this.userRepository.findByEmail(email.trim().toLowerCase())
      : org.createdBy
        ? await this.userRepository.findById(org.createdBy)
        : null;

    let isValid = org.passcode
      ? await bcrypt.compare(passcode, org.passcode)
      : false;

    if (!isValid && adminUser?.password) {
      isValid = await bcrypt.compare(passcode, adminUser.password);
    }

    if (!isValid) {
      throw new UnauthorizedException('Invalid organisation credentials');
    }

    if (!adminUser) {
      throw new NotFoundException('Organisation admin not found');
    }

    const membership = await this.memberRepository.findMemberInOrganisation(
      adminUser.id,
      org.id,
    );
    if (
      !membership ||
      ![
        'owner',
        'admin',
        'treasurer',
        'accountant',
        'loan_officer',
        'moderator',
        'auditor',
      ].includes(membership.role)
    ) {
      throw new ForbiddenException(
        'User does not hold an administrative role in this organisation',
      );
    }

    if (!adminUser.email) {
      throw new ServiceUnavailableException(
        'Organisation admin has no email address for verification',
      );
    }

    return this.issueOtp(
      adminUser.email,
      org.slug,
      'org_login',
      'organization',
      Boolean(org.isDemo || adminUser.isDemo),
    );
  }

  async verifyOrgOtp(slug: string, code: string) {
    try {
      const validOtp = await this.otpRepository.findValidOtp(
        slug.trim(),
        code,
        'org_login',
      );
      if (!validOtp) {
        throw new UnauthorizedException('Invalid or expired OTP');
      }

      const org = await this.organisationRepository.findBySlug(slug.trim());
      if (!org) throw new NotFoundException('Organisation no longer exists');

      if (!org.createdBy) {
        throw new NotFoundException('Organisation admin no longer exists');
      }
      const admin = await this.userRepository.findById(org.createdBy);
      if (!admin) {
        throw new NotFoundException('Organisation admin no longer exists');
      }
      const membership = await this.memberRepository.findMemberInOrganisation(
        admin.id,
        org.id,
      );
      if (!membership) {
        throw new NotFoundException('Organisation admin membership not found');
      }

      await this.otpRepository.deleteByIdentifier(org.slug, 'org_login');
      await this.userRepository.update(admin.id, {
        lastLoginAt: new Date(),
        isVerified: true,
      } as any);

      await this.notificationRepository.create({
        organisationId: org.id,
        title: 'Organization Login',
        message: `Admin logged into organization ${org.name}.`,
        type: 'auth',
        isDemo: Boolean(org.isDemo),
      });

      const payload = {
        orgId: org.id,
        slug: org.slug,
        sub: admin.id,
        memberId: membership.id,
        role: membership.role,
        isDemo: Boolean(org.isDemo),
        type: 'org',
      };

      return {
        access_token: this.jwtService.sign(payload),
        organisation: {
          id: org.id,
          name: org.name,
          slug: org.slug,
          isDemo: Boolean(org.isDemo),
        },
        official: {
          id: admin.id,
          name: admin.name,
          phone: admin.phone || '',
          email: admin.email || '',
          memberId: membership.id,
          role: membership.role,
        },
      };
    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof NotFoundException
      )
        throw error;
      throw new InternalServerErrorException('Org Verification failed');
    }
  }

  async requestPasswordOtp(identifierRaw: string) {
    const identifier = identifierRaw.trim().toLowerCase();
    const user = await this.findUserByIdentifier(identifier);
    if (!user || !user.email) {
      // Avoid leaking whether an account exists, unless demo mode
      return { message: 'If an account exists, a reset code was sent' };
    }

    return this.issueOtp(
      user.email,
      identifier,
      'password_reset',
      'password reset',
      Boolean(user.isDemo),
    );
  }

  async setPassword(identifierRaw: string, code: string, newPassword: string) {
    const identifier = identifierRaw.trim().toLowerCase();
    const validOtp = await this.otpRepository.findValidOtp(
      identifier,
      code,
      'password_reset',
    );
    if (!validOtp) {
      throw new UnauthorizedException('Invalid or expired verification code');
    }

    const user = await this.findUserByIdentifier(identifier);
    if (!user) {
      throw new NotFoundException('Account not found');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.userRepository.update(user.id, {
      password: hashedPassword,
      isVerified: true,
      updatedAt: new Date(),
    } as any);
    await this.otpRepository.deleteByIdentifier(identifier, 'password_reset');

    return { message: 'Password updated successfully' };
  }

  private async issueOtp(
    email: string,
    identifier: string,
    type: string,
    accountType: string,
    isDemoAccount: boolean,
  ) {
    const demoMode = this.isDemoModeEnabled();
    const code = randomInt(100000, 1000000).toString();
    const expiresAt = addMinutes(new Date(), 10);

    await this.otpRepository.deleteByIdentifier(identifier, type);
    await this.otpRepository.create({
      identifier,
      code,
      type,
      expiresAt,
    });

    try {
      await this.otpEmailService.send(email, code, accountType, isDemoAccount);
    } catch (error) {
      await this.otpRepository.deleteByIdentifier(identifier, type);
      this.logger.error(
        'OTP email delivery failed',
        error instanceof Error ? error.stack : undefined,
      );
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }
      throw new ServiceUnavailableException(
        'Unable to send the verification code',
      );
    }

    // Secure Demo OTP mechanism: ONLY exposed when DEMO_MODE=true AND account is explicitly a demo account
    if (demoMode && isDemoAccount) {
      return {
        message: 'Verification code sent (Demo Mode)',
        demoMode: true,
        demoOtp: code,
      };
    }

    return { message: 'Verification code sent' };
  }
}
