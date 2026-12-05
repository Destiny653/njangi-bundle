import { Test, TestingModule } from '@nestjs/testing';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import { MemberRepository } from '../member/member.repository';
import { UserRepository } from '../user/user.repository';
import { OrganisationRepository } from './organisation.repository';
import { OrganisationService } from './organisation.service';

describe('OrganisationService onboarding', () => {
  let service: OrganisationService;
  const inserted: Array<{ table: unknown; values: Record<string, unknown> }> =
    [];

  const user = {
    id: 'user-id',
    name: 'Founder Name',
    code: 'USR-1',
    email: 'founder@example.com',
    phone: '+237600000000',
    isVerified: false,
    avatarUrl: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const organisation = {
    id: 'organisation-id',
    name: 'Savings Group',
    slug: 'savings-group',
    passcode: 'hashed-join-code',
    apiSecret: null,
  };
  const transaction = {
    insert: jest.fn((table: unknown) => ({
      values: jest.fn((values: Record<string, unknown>) => {
        inserted.push({ table, values });
        const returningRows =
          table === schema.users
            ? [user]
            : table === schema.organisations
              ? [organisation]
              : [];
        return {
          returning: jest.fn().mockResolvedValue(returningRows),
        };
      }),
    })),
  };
  const database = {
    transaction: jest.fn(
      async (callback: (tx: typeof transaction) => Promise<unknown>) =>
        callback(transaction),
    ),
  };
  const organisationRepository = {
    findBySlug: jest.fn().mockResolvedValue(null),
  };
  const userRepository = {
    findByPhone: jest.fn().mockResolvedValue(null),
    findByEmail: jest.fn().mockResolvedValue(null),
  };
  const memberRepository = {};

  beforeEach(async () => {
    jest.clearAllMocks();
    inserted.length = 0;
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrganisationService,
        { provide: OrganisationRepository, useValue: organisationRepository },
        { provide: UserRepository, useValue: userRepository },
        { provide: MemberRepository, useValue: memberRepository },
        { provide: DRIZZLE_PROVIDER, useValue: database },
      ],
    }).compile();

    service = module.get<OrganisationService>(OrganisationService);
  });

  it('keeps the organisation join passcode separate from the Neon Auth password', async () => {
    await service.onboard({
      founderName: 'Founder Name',
      founderPhone: '+237600000000',
      founderEmail: 'founder@example.com',
      name: 'Savings Group',
      slug: 'savings-group',
      meetingDay: 'not-a-day',
      allowKyc: false,
      requireApproval: true,
      passcode: '1234',
    });

    const userInsert = inserted.find(({ table }) => table === schema.users);
    const organisationInsert = inserted.find(
      ({ table }) => table === schema.organisations,
    );

    expect(userInsert?.values).not.toHaveProperty('password');
    expect(organisationInsert?.values.passcode).toBeTruthy();
    expect(organisationInsert?.values.passcode).not.toBe('1234');
  });
});
