import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  Inject,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { OrganisationRepository } from './organisation.repository';
import { AuthOrganisationDto } from './dto/auth-organisation.dto';
import { CreateOrganisationDto } from './dto/create-organisation.dto';
import { UserRepository } from '../user/user.repository';
import { MemberRepository } from '../member/member.repository';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../core/db/schemas';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { addWeeks, addMonths } from 'date-fns';
import * as bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';

@Injectable()
export class OrganisationService {
  private readonly logger = new Logger(OrganisationService.name);

  constructor(
    private readonly organisationRepository: OrganisationRepository,
    private readonly userRepository: UserRepository,
    private readonly memberRepository: MemberRepository,
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  sanitizeOrg(org: typeof schema.organisations.$inferSelect) {
    // Strip sensitive secrets & passcodes before returning to any API caller
    const { passcode: _p, apiSecret: _s, ...safe } = org;
    return safe;
  }

  async onboard(createDto: CreateOrganisationDto) {
    try {
      const meetingDay = createDto.meetingDay || 'Sunday';
      const meetingFrequency = createDto.meetingFrequency || 'weekly';
      const currency = createDto.currency || 'XAF';

      const existingOrg = await this.organisationRepository.findBySlug(
        createDto.slug,
      );
      if (existingOrg) {
        throw new ConflictException('Organisation slug already in use');
      }

      const saltRounds = 10;
      let hashedPasscode: string | null = null;
      if (createDto.passcode) {
        hashedPasscode = await bcrypt.hash(createDto.passcode, saltRounds);
      }

      return await this.db.transaction(async (tx) => {
        let user = await this.userRepository.findByPhone(
          createDto.founderPhone,
        );

        const existingEmailUser = await this.userRepository.findByEmail(
          createDto.founderEmail.trim().toLowerCase(),
        );
        if (existingEmailUser && existingEmailUser.id !== user?.id) {
          throw new ConflictException('Founder email is already in use');
        }

        if (!user) {
          const userCode = `USR-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

          const [newUser] = await tx
            .insert(schema.users)
            .values({
              name: createDto.founderName,
              code: userCode,
              phone: createDto.founderPhone,
              email: createDto.founderEmail.trim().toLowerCase(),
              password: hashedPasscode,
              isVerified: false,
            })
            .returning();
          user = newUser;
        } else if (
          user.email &&
          user.email.toLowerCase() !== createDto.founderEmail.trim().toLowerCase()
        ) {
          throw new ConflictException(
            'Founder email does not match the existing phone account',
          );
        } else if (!user.email) {
          const [updatedUser] = await tx
            .update(schema.users)
            .set({ email: createDto.founderEmail.trim().toLowerCase() })
            .where(eq(schema.users.id, user.id))
            .returning();
          user = updatedUser;
        }

        const [org] = await tx
          .insert(schema.organisations)
          .values({
            name: createDto.name,
            slug: createDto.slug,
            description: createDto.description,
            passcode: hashedPasscode,
            meetingDay,
            meetingFrequency,
            settings: {
              currency,
              allowKyc: createDto.allowKyc,
              requireApproval: createDto.requireApproval,
              maxMembers: createDto.maxMembers,
              emailNotifications: true,
              smsNotifications: false,
              inAppNotifications: true,
              paymentMethods: {
                mobile_money: { enabled: true, paymentLink: '' },
                physical_cash: { enabled: true },
              },
            },
            createdBy: user.id,
          })
          .returning();

        await tx.insert(schema.members).values({
          userId: user.id,
          organisationId: org.id,
          memberCode: 'MEM-001',
          role: 'owner',
          status: 'active',
        });

        await tx.insert(schema.notifications).values({
          userId: user.id,
          organisationId: org.id,
          title: 'Organisation Created',
          message: `Organisation ${org.name} has been successfully created.`,
          type: 'organisation',
        });

        const days = [
          'sunday',
          'monday',
          'tuesday',
          'wednesday',
          'thursday',
          'friday',
          'saturday',
        ];
        const targetDayStr = meetingDay.toLowerCase();
        const targetDayIndex = days.indexOf(targetDayStr);

        if (targetDayIndex !== -1) {
          const sessionsToCreate: (typeof schema.sessions.$inferInsert)[] = [];
          const generatedCodes = new Set<string>();
          let currentSessionDate = new Date();
          const currentDayIndex = currentSessionDate.getDay();

          let daysUntilTarget = targetDayIndex - currentDayIndex;
          if (daysUntilTarget <= 0) daysUntilTarget += 7;

          currentSessionDate.setDate(
            currentSessionDate.getDate() + daysUntilTarget,
          );

          for (let i = 0; i < 12; i++) {
            let code: string;
            do {
              const randomPart = Math.floor(
                1000 + Math.random() * 9000,
              ).toString();
              code = `SES${randomPart}`;

              const [existingSession] = await tx
                .select({ id: schema.sessions.id })
                .from(schema.sessions)
                .where(eq(schema.sessions.code, code))
                .limit(1);

              if (!existingSession && !generatedCodes.has(code)) {
                break;
              }
            } while (true);

            generatedCodes.add(code);
            sessionsToCreate.push({
              organisationId: org.id,
              sessionNumber: i + 1,
              code,
              title: `Session ${i + 1}`,
              date: new Date(currentSessionDate),
              status: 'scheduled',
            });

            if (meetingFrequency === 'monthly') {
              currentSessionDate = addMonths(currentSessionDate, 1);
            } else if (meetingFrequency === 'bi-weekly') {
              currentSessionDate = addWeeks(currentSessionDate, 2);
            } else {
              currentSessionDate = addWeeks(currentSessionDate, 1);
            }
          }

          if (sessionsToCreate.length > 0) {
            await tx.insert(schema.sessions).values(sessionsToCreate);
          }
        }

        return {
          message: 'Organisation onboarded successfully',
          organisation: this.sanitizeOrg(org),
          admin: {
            id: user.id,
            name: user.name,
            code: user.code,
            email: user.email,
            phone: user.phone,
            isVerified: user.isVerified,
            avatarUrl: user.avatarUrl,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
          },
        };
      });
    } catch (error) {
      this.logger.error(`Error in onboarding: ${error.message}`, error.stack);
      if (error instanceof ConflictException) throw error;
      throw new InternalServerErrorException('Failed to onboard organisation');
    }
  }

  async updateMe(
    orgId: string,
    payload: {
      name?: string;
      description?: string | null;
      logoUrl?: string | null;
      category?: string;
      address?: string;
      contactEmail?: string;
      contactPhone?: string;
      registrationNumber?: string;
      meetingDay?: string;
      meetingFrequency?: string;
      settings?: Record<string, unknown>;
    },
    actorUserId?: string,
  ) {
    const existing = await this.organisationRepository.findById(orgId);
    if (!existing) {
      throw new NotFoundException('Organisation not found');
    }

    const mergedSettings = payload.settings
      ? {
          ...(existing.settings || {}),
          ...payload.settings,
        }
      : existing.settings;

    const [updated] = await this.db
      .update(schema.organisations)
      .set({
        ...(payload.name ? { name: payload.name.trim() } : {}),
        ...(payload.description !== undefined
          ? { description: payload.description }
          : {}),
        ...(payload.logoUrl !== undefined ? { logoUrl: payload.logoUrl } : {}),
        ...(payload.category ? { category: payload.category } : {}),
        ...(payload.address !== undefined ? { address: payload.address } : {}),
        ...(payload.contactEmail !== undefined
          ? { contactEmail: payload.contactEmail }
          : {}),
        ...(payload.contactPhone !== undefined
          ? { contactPhone: payload.contactPhone }
          : {}),
        ...(payload.registrationNumber !== undefined
          ? { registrationNumber: payload.registrationNumber }
          : {}),
        ...(payload.meetingDay ? { meetingDay: payload.meetingDay } : {}),
        ...(payload.meetingFrequency
          ? { meetingFrequency: payload.meetingFrequency }
          : {}),
        settings: mergedSettings,
        policyVersion: (existing.policyVersion || 1) + (payload.settings ? 1 : 0),
        updatedAt: new Date(),
      })
      .where(eq(schema.organisations.id, orgId))
      .returning();

    await this.db.insert(schema.activityLogs).values({
      organisationId: orgId,
      actorUserId: actorUserId || null,
      actorName: 'Organization Admin',
      eventType: 'organisation.settings_updated',
      entityType: 'organisation',
      entityId: orgId,
      summary: `Updated organization configuration (policy v${updated.policyVersion})`,
      details: { updatedFields: Object.keys(payload) },
      isDemo: Boolean(existing.isDemo),
    });

    return this.sanitizeOrg(updated);
  }

  async findAll(paginationDto: PaginationDto) {
    try {
      const page = paginationDto.page ?? 1;
      const limit = paginationDto.limit ?? 10;
      const res = await this.organisationRepository.findPaginated(page, limit);
      return {
        ...res,
        data: res.data.map((o) => this.sanitizeOrg(o)),
      };
    } catch (error) {
      this.logger.error(
        `Error finding organisations: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to fetch organisations');
    }
  }

  async findBySlug(slug: string) {
    try {
      const org = await this.organisationRepository.findBySlug(slug);
      return org ? this.sanitizeOrg(org) : null;
    } catch (error) {
      this.logger.error(
        `Error finding organisation by slug: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to fetch organisation');
    }
  }

  async findById(id: string) {
    try {
      const org = await this.organisationRepository.findById(id);
      if (!org) {
        throw new UnauthorizedException('Organisation not found');
      }
      return this.sanitizeOrg(org);
    } catch (error) {
      this.logger.error(
        `Error finding organisation by ID: ${error.message}`,
        error.stack,
      );
      if (error instanceof UnauthorizedException) throw error;
      throw new InternalServerErrorException('Failed to fetch organisation');
    }
  }

  async authenticate(authDto: AuthOrganisationDto) {
    try {
      const org = await this.organisationRepository.findBySlug(authDto.slug);

      if (!org || !org.passcode) {
        throw new UnauthorizedException('Invalid organisation credentials');
      }

      const isPasscodeValid = await bcrypt.compare(
        authDto.passcode,
        org.passcode,
      );
      if (!isPasscodeValid) {
        throw new UnauthorizedException('Invalid organisation credentials');
      }

      return {
        message: 'Authentication successful',
        organisation: {
          id: org.id,
          name: org.name,
          slug: org.slug,
        },
      };
    } catch (error) {
      this.logger.error(
        `Error in authentication: ${error.message}`,
        error.stack,
      );
      if (error instanceof UnauthorizedException) throw error;
      throw new InternalServerErrorException('Authentication failed');
    }
  }
}
