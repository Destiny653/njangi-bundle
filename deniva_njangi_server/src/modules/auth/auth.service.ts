import {
  Injectable,
  UnauthorizedException,
  Logger,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRepository } from '../user/user.repository';
import { OtpRepository } from './otp.repository';
import { OrganisationRepository } from '../organisation/organisation.repository';
import { MemberRepository } from '../member/member.repository';
import * as bcrypt from 'bcrypt';
import { addMinutes } from 'date-fns';
import { NotificationRepository } from '../notification/notification.repository';
import { randomInt } from 'crypto';
import { OtpEmailService } from './otp-email.service';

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
  ) {}

  async requestMemberOtp(email: string, pass: string) {
    const user = await this.userRepository.findByEmail(email);
    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(pass, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueOtp(email, email, 'member_login', 'member');
  }

  async verifyMemberOtp(email: string, code: string) {
    try {
      const validOtp = await this.otpRepository.findValidOtp(
        email,
        code,
        'member_login',
      );
      if (!validOtp) {
        throw new UnauthorizedException('Invalid or expired OTP');
      }

      const user = await this.userRepository.findByEmail(email);
      if (!user) throw new NotFoundException('User no longer exists');

      await this.otpRepository.deleteByIdentifier(email, 'member_login');

      await this.notificationRepository.create({
        userId: user.id,
        title: 'Login Successful',
        message: 'You have successfully logged in.',
        type: 'auth',
      });

      const payload = { email: user.email, sub: user.id };
      return {
        access_token: this.jwtService.sign(payload),
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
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

  async requestOrgOtp(slug: string, passcode: string) {
    const org = await this.organisationRepository.findBySlug(slug);
    if (!org) {
      throw new UnauthorizedException('Invalid organisation credentials');
    }

    const isValid = org.passcode
      ? await bcrypt.compare(passcode, org.passcode)
      : false;

    if (!isValid) {
      throw new UnauthorizedException('Invalid organisation credentials');
    }

    if (!org.createdBy) {
      throw new NotFoundException('Organisation admin not found');
    }
    const admin = await this.userRepository.findById(org.createdBy);
    if (!admin) {
      throw new NotFoundException('Organisation admin not found');
    }
    if (!admin.email) {
      throw new ServiceUnavailableException(
        'Organisation admin has no email address for verification',
      );
    }

    return this.issueOtp(admin.email, slug, 'org_login', 'organization');
  }

  async verifyOrgOtp(slug: string, code: string) {
    try {
      const validOtp = await this.otpRepository.findValidOtp(
        slug,
        code,
        'org_login',
      );
      if (!validOtp) {
        throw new UnauthorizedException('Invalid or expired OTP');
      }

      const org = await this.organisationRepository.findBySlug(slug);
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

      await this.otpRepository.deleteByIdentifier(slug, 'org_login');

      await this.notificationRepository.create({
        organisationId: org.id,
        title: 'Organization Login',
        message: `Admin logged into organization ${org.name}.`,
        type: 'auth',
      });

      // Issue token for the organisation session
      const payload = { orgId: org.id, slug: org.slug, type: 'org' };
      return {
        access_token: this.jwtService.sign(payload),
        organisation: {
          id: org.id,
          name: org.name,
          slug: org.slug,
        },
        official: {
          id: admin.id,
          name: admin.name,
          phone: admin.phone || '',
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

  private async issueOtp(
    email: string,
    identifier: string,
    type: string,
    accountType: string,
  ) {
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
      await this.otpEmailService.send(email, code, accountType);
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

    return { message: 'Verification code sent' };
  }
}
