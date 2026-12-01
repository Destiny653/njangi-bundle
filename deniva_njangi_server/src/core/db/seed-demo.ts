import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { addDays, addMonths, addWeeks, subDays } from 'date-fns';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { Pool as NeonPool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import { eq } from 'drizzle-orm';
import * as schema from './schemas';
import {
  DEFAULT_COA_TEMPLATES,
  validateBalancedJournalLines,
} from '../../common/finance/accounting.util';
import {
  allocateRepaymentMinorUnits,
  calculateLoanSchedule,
  InterestMethod,
  RepaymentFrequency,
} from '../../common/finance/loan-calculator';
import {
  formatMinorUnits,
  generateUniqueReference,
  parseMoneyToMinorUnits,
} from '../../common/finance/money.util';

export interface DemoMemberBlueprint {
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'treasurer' | 'loan_officer' | 'member';
  password?: string;
}

export interface DemoOrgBlueprint {
  slug: string;
  name: string;
  category: string;
  currency: string;
  meetingFrequency: 'weekly' | 'monthly';
  meetingDay: string;
  description: string;
  planCode: string;
  weeklyOrMonthlyAmount: number;
  loanConfig: {
    productName: string;
    interestMethod: InterestMethod;
    interestRate: number;
    ratePeriod: 'monthly' | 'annual';
    repaymentFrequency: RepaymentFrequency;
    minAmount: number;
    maxAmount: number;
  };
  members: DemoMemberBlueprint[];
}

export function getDemoSeedBlueprint(): {
  platformAdmin: { name: string; email: string; password: string };
  plans: Array<{
    code: string;
    name: string;
    monthlyPrice: string;
    annualPrice: string;
    maxMembers: number | null;
    maxFunds: number | null;
    features: string[];
  }>;
  organisations: DemoOrgBlueprint[];
} {
  return {
    platformAdmin: {
      name: 'AFLOFI Platform Administrator',
      email: 'platform.admin@aflofi.demo',
      password: 'Platform@12345',
    },
    plans: [
      {
        code: 'free',
        name: 'Starter Free',
        monthlyPrice: '0',
        annualPrice: '0',
        maxMembers: 15,
        maxFunds: 3,
        features: ['Core Njangi Cycles', 'Basic Member Portal', 'CSV Exports'],
      },
      {
        code: 'basic',
        name: 'Community Basic',
        monthlyPrice: '15000',
        annualPrice: '150000',
        maxMembers: 60,
        maxFunds: 8,
        features: ['Savings Products', 'Standard Loans', 'Automated Reminders'],
      },
      {
        code: 'professional',
        name: 'Cooperative Pro',
        monthlyPrice: '35000',
        annualPrice: '350000',
        maxMembers: 250,
        maxFunds: 25,
        features: [
          'Double-Entry Accounting',
          'Configurable Loan Engines',
          'Maker-Checker Approvals',
          'PAR & Aging Analytics',
        ],
      },
      {
        code: 'enterprise',
        name: 'Federation Enterprise',
        monthlyPrice: '85000',
        annualPrice: '850000',
        maxMembers: null,
        maxFunds: null,
        features: [
          'Unlimited Members & Funds',
          'Custom RBAC Policies',
          'Dedicated Audit & SLA',
        ],
      },
    ],
    organisations: [
      {
        slug: 'unity-njangi',
        name: 'Unity Njangi Cooperative',
        category: 'Community Savings Cooperative',
        currency: 'XAF',
        meetingFrequency: 'weekly',
        meetingDay: 'Sunday',
        description:
          'A community-based savings cooperative that operates rotating Njangi contributions, personal savings, and member loans.',
        planCode: 'professional',
        weeklyOrMonthlyAmount: 10000,
        loanConfig: {
          productName: 'General Member Loan',
          interestMethod: 'flat_rate',
          interestRate: 4,
          ratePeriod: 'monthly',
          repaymentFrequency: 'monthly',
          minAmount: 20000,
          maxAmount: 1000000,
        },
        members: [
          {
            name: 'John Mbah',
            email: 'admin@unity-njangi.demo',
            phone: '+237677001001',
            role: 'admin',
            password: 'Admin@12345',
          },
          {
            name: 'Mary Tanyi',
            email: 'treasurer@unity-njangi.demo',
            phone: '+237677001002',
            role: 'treasurer',
          },
          {
            name: 'Peter Fongang',
            email: 'member1@unity-njangi.demo',
            phone: '+237677001003',
            role: 'member',
          },
          {
            name: 'Grace Neba',
            email: 'member2@unity-njangi.demo',
            phone: '+237677001004',
            role: 'member',
          },
          {
            name: 'Daniel Ekane',
            email: 'member3@unity-njangi.demo',
            phone: '+237677001005',
            role: 'member',
          },
          {
            name: 'Ruth Mbella',
            email: 'member4@unity-njangi.demo',
            phone: '+237677001006',
            role: 'member',
          },
          {
            name: 'Samuel Tita',
            email: 'member5@unity-njangi.demo',
            phone: '+237677001007',
            role: 'member',
          },
          {
            name: 'Alice Moki',
            email: 'member6@unity-njangi.demo',
            phone: '+237677001008',
            role: 'member',
          },
        ],
      },
      {
        slug: 'progress-savings',
        name: 'Progress Community Savings Group',
        category: 'Community Savings Group',
        currency: 'XAF',
        meetingFrequency: 'monthly',
        meetingDay: 'Saturday',
        description:
          'A savings group focused on regular member deposits, emergency savings, and short-term loans.',
        planCode: 'basic',
        weeklyOrMonthlyAmount: 25000,
        loanConfig: {
          productName: 'Short-Term Reducing Balance Loan',
          interestMethod: 'reducing_balance',
          interestRate: 3,
          ratePeriod: 'monthly',
          repaymentFrequency: 'monthly',
          minAmount: 25000,
          maxAmount: 750000,
        },
        members: [
          {
            name: 'Michael Ngwa',
            email: 'admin@progress-savings.demo',
            phone: '+237677002001',
            role: 'admin',
            password: 'Admin@12345',
          },
          {
            name: 'Esther Nfor',
            email: 'treasurer@progress-savings.demo',
            phone: '+237677002002',
            role: 'treasurer',
          },
          {
            name: 'Kevin Asong',
            email: 'member1@progress-savings.demo',
            phone: '+237677002003',
            role: 'member',
          },
          {
            name: 'Linda Tabe',
            email: 'member2@progress-savings.demo',
            phone: '+237677002004',
            role: 'member',
          },
          {
            name: 'Brian Moki',
            email: 'member3@progress-savings.demo',
            phone: '+237677002005',
            role: 'member',
          },
          {
            name: 'Rebecca Fai',
            email: 'member4@progress-savings.demo',
            phone: '+237677002006',
            role: 'member',
          },
          {
            name: 'Charles Ndam',
            email: 'member5@progress-savings.demo',
            phone: '+237677002007',
            role: 'member',
          },
          {
            name: 'Susan Epie',
            email: 'member6@progress-savings.demo',
            phone: '+237677002008',
            role: 'member',
          },
        ],
      },
      {
        slug: 'vision-cooperative',
        name: 'Vision Investment and Welfare Cooperative',
        category: 'Investment and Welfare Cooperative',
        currency: 'XAF',
        meetingFrequency: 'weekly',
        meetingDay: 'Wednesday',
        description:
          'A community cooperative managing investment contributions, welfare funds, member savings, and loans.',
        planCode: 'enterprise',
        weeklyOrMonthlyAmount: 15000,
        loanConfig: {
          productName: 'Cooperative Growth Loan',
          interestMethod: 'declining_fixed_installment',
          interestRate: 2.5,
          ratePeriod: 'monthly',
          repaymentFrequency: 'monthly',
          minAmount: 50000,
          maxAmount: 2500000,
        },
        members: [
          {
            name: 'Patrick Ngu',
            email: 'admin@vision-cooperative.demo',
            phone: '+237677003001',
            role: 'admin',
            password: 'Admin@12345',
          },
          {
            name: 'Florence Niba',
            email: 'treasurer@vision-cooperative.demo',
            phone: '+237677003002',
            role: 'treasurer',
          },
          {
            name: 'Emmanuel Tabi',
            email: 'member1@vision-cooperative.demo',
            phone: '+237677003003',
            role: 'member',
          },
          {
            name: 'Janet Fomukong',
            email: 'member2@vision-cooperative.demo',
            phone: '+237677003004',
            role: 'member',
          },
          {
            name: 'Victor Tata',
            email: 'member3@vision-cooperative.demo',
            phone: '+237677003005',
            role: 'member',
          },
          {
            name: 'Brenda Suh',
            email: 'member4@vision-cooperative.demo',
            phone: '+237677003006',
            role: 'member',
          },
          {
            name: 'Olive Ndi',
            email: 'member5@vision-cooperative.demo',
            phone: '+237677003007',
            role: 'member',
          },
          {
            name: 'Eric Fon',
            email: 'member6@vision-cooperative.demo',
            phone: '+237677003008',
            role: 'member',
          },
        ],
      },
    ],
  };
}

function createSeedDbConnection() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL is not configured. Set your Neon PostgreSQL connection string before running seed:demo.',
    );
  }
  const isNeon =
    connectionString.includes('neon.tech') ||
    connectionString.includes('sslmode=require');

  if (isNeon) {
    neonConfig.webSocketConstructor = ws;
    const pool = new NeonPool({ connectionString });
    return { pool, db: drizzle(pool as any, { schema }) as any };
  }
  const pool = new Pool({ connectionString });
  return { pool, db: drizzle(pool, { schema }) as any };
}

export async function resetDemoData(db: any) {
  if (process.env.DEMO_MODE !== 'true') {
    throw new Error(
      'Refusing to reset demo data when DEMO_MODE is not set to "true".',
    );
  }

  // Delete demo-marked rows in safe reverse foreign-key order
  await db.delete(schema.journalEntryLines).where(eq(schema.journalEntryLines.isDemo, true));
  await db.delete(schema.journalEntries).where(eq(schema.journalEntries.isDemo, true));
  await db.delete(schema.financialPeriods).where(eq(schema.financialPeriods.isDemo, true));
  await db.delete(schema.chartOfAccounts).where(eq(schema.chartOfAccounts.isDemo, true));
  await db.delete(schema.documentRecords).where(eq(schema.documentRecords.isDemo, true));
  await db.delete(schema.approvalRequests).where(eq(schema.approvalRequests.isDemo, true));
  await db.delete(schema.activityLogs).where(eq(schema.activityLogs.isDemo, true));
  await db.delete(schema.supportTickets).where(eq(schema.supportTickets.isDemo, true));
  await db.delete(schema.organisationSubscriptions).where(eq(schema.organisationSubscriptions.isDemo, true));
  await db.delete(schema.loanRepayments).where(eq(schema.loanRepayments.isDemo, true));
  await db.delete(schema.loanRepaymentSchedules).where(eq(schema.loanRepaymentSchedules.isDemo, true));
  await db.delete(schema.loanGuarantors).where(eq(schema.loanGuarantors.isDemo, true));
  await db.delete(schema.loans).where(eq(schema.loans.isDemo, true));
  await db.delete(schema.loanProducts).where(eq(schema.loanProducts.isDemo, true));
  await db.delete(schema.contributionObligations).where(eq(schema.contributionObligations.isDemo, true));
  await db.delete(schema.njangiParticipants).where(eq(schema.njangiParticipants.isDemo, true));
  await db.delete(schema.njangiCycles).where(eq(schema.njangiCycles.isDemo, true));
  await db.delete(schema.notifications).where(eq(schema.notifications.isDemo, true));
  await db.delete(schema.transactions).where(eq(schema.transactions.isDemo, true));
  await db.delete(schema.sessions).where(eq(schema.sessions.isDemo, true));
  await db.delete(schema.accounts).where(eq(schema.accounts.isDemo, true));
  await db.delete(schema.funds).where(eq(schema.funds.isDemo, true));
  await db.delete(schema.members).where(eq(schema.members.isDemo, true));
  await db.delete(schema.organisations).where(eq(schema.organisations.isDemo, true));
  await db.delete(schema.users).where(eq(schema.users.isDemo, true));
}

export async function seedDemoDatabase(db: any, forceReset = false) {
  const blueprint = getDemoSeedBlueprint();

  if (forceReset) {
    await resetDemoData(db);
  } else {
    const [existingUnity] = await db
      .select({ id: schema.organisations.id })
      .from(schema.organisations)
      .where(eq(schema.organisations.slug, 'unity-njangi'))
      .limit(1);
    if (existingUnity) {
      console.log('Demo seed already present (unity-njangi found). Skipping duplicate seed.');
      return { skipped: true };
    }
  }

  const now = new Date();
  const salt = await bcrypt.genSalt(10);
  const platformHash = await bcrypt.hash(blueprint.platformAdmin.password, salt);
  const adminHash = await bcrypt.hash('Admin@12345', salt);
  const memberHash = await bcrypt.hash('Member@12345', salt);

  // 1. Seed Platform Admin
  const [platformAdmin] = await db
    .insert(schema.users)
    .values({
      name: blueprint.platformAdmin.name,
      email: blueprint.platformAdmin.email,
      password: platformHash,
      platformRole: 'admin',
      isEmailVerified: true,
      status: 'active',
      isDemo: true,
    })
    .returning();

  // 2. Seed Subscription Plans (idempotent upsert by code)
  const planMap = new Map<string, typeof schema.subscriptionPlans.$inferSelect>();
  for (const p of blueprint.plans) {
    const [existingPlan] = await db
      .select()
      .from(schema.subscriptionPlans)
      .where(eq(schema.subscriptionPlans.code, p.code))
      .limit(1);
    if (existingPlan) {
      planMap.set(p.code, existingPlan);
    } else {
      const [createdPlan] = await db
        .insert(schema.subscriptionPlans)
        .values({
          code: p.code,
          name: p.name,
          monthlyPrice: p.monthlyPrice,
          annualPrice: p.annualPrice,
          currency: 'XAF',
          maxMembers: p.maxMembers,
          maxFunds: p.maxFunds,
          features: p.features,
          isActive: true,
        })
        .returning();
      planMap.set(p.code, createdPlan);
    }
  }

  // Helper to post balanced journal entry in seed
  async function insertBalancedJournal(params: {
    organisationId: string;
    periodId: string;
    sourceType: string;
    sourceId?: string;
    description: string;
    date: Date;
    createdBy: string;
    lines: Array<{
      accountId: string;
      debit?: string;
      credit?: string;
      memberId?: string;
      fundId?: string;
    }>;
  }) {
    const validated = validateBalancedJournalLines(params.lines);
    const [entry] = await db
      .insert(schema.journalEntries)
      .values({
        organisationId: params.organisationId,
        periodId: params.periodId,
        reference: generateUniqueReference('JRN'),
        sourceType: params.sourceType,
        sourceId: params.sourceId || null,
        transactionDate: params.date,
        postingDate: params.date,
        description: params.description,
        totalDebit: validated.totalDebit,
        totalCredit: validated.totalCredit,
        status: 'posted',
        createdBy: params.createdBy,
        approvedBy: params.createdBy,
        isDemo: true,
      })
      .returning();

    await db.insert(schema.journalEntryLines).values(
      validated.normalizedLines.map((l) => ({
        organisationId: params.organisationId,
        journalEntryId: entry.id,
        accountId: l.accountId,
        memberId: l.memberId || null,
        fundId: l.fundId || null,
        debit: l.debit,
        credit: l.credit,
        description: params.description,
        isDemo: true,
      })),
    );
    return entry;
  }

  // 3. Seed each of the 3 Organisations
  for (let orgIdx = 0; orgIdx < blueprint.organisations.length; orgIdx++) {
    const spec = blueprint.organisations[orgIdx];
    const [org] = await db
      .insert(schema.organisations)
      .values({
        name: spec.name,
        slug: spec.slug,
        category: spec.category,
        passcode: adminHash,
        description: spec.description,
        contactEmail: spec.members[0].email,
        contactPhone: spec.members[0].phone,
        accessStatus: 'active',
        planCode: spec.planCode,
        isDemo: true,
        meetingDay: spec.meetingDay,
        meetingFrequency: spec.meetingFrequency,
        settings: {
          allowKyc: true,
          requireApproval: true,
          currency: spec.currency,
          emailNotifications: true,
          inAppNotifications: true,
          decimalPrecision: 2,
          roundingMode: 'HALF_UP',
          policies: {
            makerCheckerRequired: true,
            selfApprovalAllowed: false,
            defaultGracePeriodDays: 3,
          },
          paymentMethods: {
            mobile_money: { enabled: true, paymentLink: 'https://pay.aflofi.demo' },
            physical_cash: { enabled: true },
            bank_transfer: { enabled: true },
          },
        },
        createdBy: platformAdmin.id,
      })
      .returning();

    // Subscription record
    const plan = planMap.get(spec.planCode)!;
    await db.insert(schema.organisationSubscriptions).values({
      organisationId: org.id,
      planId: plan.id,
      status: 'active',
      billingCycle: 'monthly',
      amount: plan.monthlyPrice,
      currency: 'XAF',
      currentPeriodStart: subDays(now, 15),
      currentPeriodEnd: addDays(now, 15),
      lastInvoiceNumber: generateUniqueReference('INV'),
      isDemo: true,
    });

    // COA + Open Period
    const coaRows = await db
      .insert(schema.chartOfAccounts)
      .values(
        DEFAULT_COA_TEMPLATES.map((tpl) => ({
          organisationId: org.id,
          code: tpl.code,
          name: tpl.name,
          category: tpl.category,
          subType: tpl.subType,
          normalBalance: tpl.normalBalance,
          isSystem: true,
          isActive: true,
          isDemo: true,
        })),
      )
      .returning();

    const coaBySub = new Map<string, any>(
      coaRows.map((c: any) => [c.subType, c]),
    );

    const [period] = await db
      .insert(schema.financialPeriods)
      .values({
        organisationId: org.id,
        name: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
        periodType: 'monthly',
        startDate: subDays(now, 60),
        endDate: addDays(now, 30),
        status: 'open',
        isDemo: true,
      })
      .returning();

    // Members & Users
    const memberRecords: Array<{
      user: typeof schema.users.$inferSelect;
      member: typeof schema.members.$inferSelect;
    }> = [];

    for (let mIdx = 0; mIdx < spec.members.length; mIdx++) {
      const mSpec = spec.members[mIdx];
      const [user] = await db
        .insert(schema.users)
        .values({
          name: mSpec.name,
          email: mSpec.email,
          phone: mSpec.phone,
          password: mSpec.role === 'admin' ? adminHash : memberHash,
          isEmailVerified: true,
          platformRole: 'none',
          status: 'active',
          isDemo: true,
        })
        .returning();

      const [member] = await db
        .insert(schema.members)
        .values({
          userId: user.id,
          organisationId: org.id,
          role: mSpec.role,
          memberCode: `${spec.slug.slice(0, 3).toUpperCase()}-${String(mIdx + 1).padStart(3, '0')}`,
          alias: mSpec.name.split(' ')[0],
          status: 'active',
          kycStatus: 'verified',
          joinedAt: subDays(now, 60 - mIdx * 2),
          isDemo: true,
        })
        .returning();

      memberRecords.push({ user, member });
    }

    const adminUser = memberRecords[0].user;
    await db
      .update(schema.organisations)
      .set({ createdBy: adminUser.id })
      .where(eq(schema.organisations.id, org.id));

    // Funds for this organisation
    const [njangiFund] = await db
      .insert(schema.funds)
      .values({
        organisationId: org.id,
        name:
          orgIdx === 0
            ? 'Weekly Njangi Pool'
            : orgIdx === 1
              ? 'Monthly Group Pool'
              : 'Investment Contribution Fund',
        description: `Primary rotating pool (${spec.weeklyOrMonthlyAmount} ${spec.currency})`,
        type: orgIdx === 2 ? 'investment_fund' : 'njangi_rotating',
        currency: spec.currency,
        amount: formatMinorUnits(spec.weeklyOrMonthlyAmount * 100),
        minContribution: formatMinorUnits(spec.weeklyOrMonthlyAmount * 100),
        frequency: spec.meetingFrequency,
        isMandatory: true,
        allowWithdrawals: false,
        isDemo: true,
      })
      .returning();

    const [savingsFund] = await db
      .insert(schema.funds)
      .values({
        organisationId: org.id,
        name:
          orgIdx === 0
            ? 'Regular Weekly Savings'
            : orgIdx === 1
              ? 'Monthly Target Savings'
              : 'Personal Cooperative Savings',
        description: 'Interest-bearing member savings product',
        type: orgIdx === 1 ? 'target_savings' : 'voluntary_savings',
        currency: spec.currency,
        amount: '5000.00',
        minContribution: '2000.00',
        targetAmount: '250000.00',
        frequency: spec.meetingFrequency,
        allowWithdrawals: true,
        requiresWithdrawalApproval: true,
        interestRate: '4.5',
        isDemo: true,
      })
      .returning();

    const [secondaryFund] = await db
      .insert(schema.funds)
      .values({
        organisationId: org.id,
        name:
          orgIdx === 1
            ? 'Emergency Savings Fund'
            : orgIdx === 2
              ? 'Welfare Solidarity Fund'
              : 'Social Welfare & Trouble Fund',
        description: 'Solidarity and emergency support reserve',
        type: orgIdx === 1 ? 'emergency_fund' : 'welfare_fund',
        currency: spec.currency,
        amount: '5000.00',
        minContribution: '1000.00',
        frequency: 'monthly',
        allowWithdrawals: true,
        requiresWithdrawalApproval: true,
        isDemo: true,
      })
      .returning();

    const orgFunds = [njangiFund, savingsFund, secondaryFund];
    const accountsByMemberFund = new Map<string, any>();

    for (const { member } of memberRecords) {
      for (const fund of orgFunds) {
        const [acc] = await db
          .insert(schema.accounts)
          .values({
            organisationId: org.id,
            memberId: member.id,
            fundId: fund.id,
            accountNumber: generateUniqueReference('ACC'),
            status: 'active',
            openingBalance: '0',
            balance: '0',
            interestEarned: '0',
            targetAmount: fund.targetAmount,
            isDemo: true,
          })
          .returning();
        accountsByMemberFund.set(`${member.id}:${fund.id}`, acc);
      }
    }

    // Seed Savings Deposits & Withdrawal Request across historical 35 days
    const channels = ['physical_cash', 'mobile_money', 'bank_transfer'] as const;
    for (let i = 0; i < memberRecords.length; i++) {
      const { member, user } = memberRecords[i];
      const savAcc = accountsByMemberFund.get(`${member.id}:${savingsFund.id}`);
      const secAcc = accountsByMemberFund.get(`${member.id}:${secondaryFund.id}`);
      const depositAmtMinor = (15000 + i * 5000) * 100;
      const depositStr = formatMinorUnits(depositAmtMinor);
      const txDate = subDays(now, 32 - i * 3);
      const channel = channels[i % channels.length];

      const [depTx] = await db
        .insert(schema.transactions)
        .values({
          organisationId: org.id,
          reference: generateUniqueReference('SAV'),
          memberId: member.id,
          fundId: savingsFund.id,
          accountId: savAcc.id,
          amount: depositStr,
          currency: spec.currency,
          type: 'deposit',
          channel,
          status: 'completed',
          recordedBy: adminUser.id,
          approvedBy: adminUser.id,
          approvedAt: txDate,
          description: `Savings deposit into ${savingsFund.name}`,
          isDemo: true,
          createdAt: txDate,
        })
        .returning();

      await db
        .update(schema.accounts)
        .set({ balance: depositStr })
        .where(eq(schema.accounts.id, savAcc.id));

      const assetSub =
        channel === 'mobile_money'
          ? 'mobile_money'
          : channel === 'bank_transfer'
            ? 'bank'
            : 'cash';

      await insertBalancedJournal({
        organisationId: org.id,
        periodId: period.id,
        sourceType: 'savings_deposit',
        sourceId: depTx.id,
        description: `Savings deposit - ${user.name}`,
        date: txDate,
        createdBy: adminUser.id,
        lines: [
          {
            accountId: coaBySub.get(assetSub).id,
            debit: depositStr,
            memberId: member.id,
            fundId: savingsFund.id,
          },
          {
            accountId: coaBySub.get('member_savings').id,
            credit: depositStr,
            memberId: member.id,
            fundId: savingsFund.id,
          },
        ],
      });

      // Secondary fund contribution
      const secStr = '5000.00';
      const [secTx] = await db
        .insert(schema.transactions)
        .values({
          organisationId: org.id,
          reference: generateUniqueReference('DEP'),
          memberId: member.id,
          fundId: secondaryFund.id,
          accountId: secAcc.id,
          amount: secStr,
          currency: spec.currency,
          type: 'deposit',
          channel: 'physical_cash',
          status: 'completed',
          recordedBy: adminUser.id,
          approvedBy: adminUser.id,
          approvedAt: txDate,
          description: `Deposit into ${secondaryFund.name}`,
          isDemo: true,
          createdAt: txDate,
        })
        .returning();

      await db
        .update(schema.accounts)
        .set({ balance: secStr })
        .where(eq(schema.accounts.id, secAcc.id));

      await insertBalancedJournal({
        organisationId: org.id,
        periodId: period.id,
        sourceType: 'savings_deposit',
        sourceId: secTx.id,
        description: `${secondaryFund.name} contribution - ${user.name}`,
        date: txDate,
        createdBy: adminUser.id,
        lines: [
          {
            accountId: coaBySub.get('cash').id,
            debit: secStr,
            memberId: member.id,
            fundId: secondaryFund.id,
          },
          {
            accountId: coaBySub.get('member_savings').id,
            credit: secStr,
            memberId: member.id,
            fundId: secondaryFund.id,
          },
        ],
      });
    }

    // Pending withdrawal request for member #3 so Approvals Queue is immediately actionable
    const pendingMember = memberRecords[2];
    const pendingSavAcc = accountsByMemberFund.get(
      `${pendingMember.member.id}:${savingsFund.id}`,
    );
    const [pendingWdr] = await db
      .insert(schema.transactions)
      .values({
        organisationId: org.id,
        reference: generateUniqueReference('WDR'),
        memberId: pendingMember.member.id,
        fundId: savingsFund.id,
        accountId: pendingSavAcc.id,
        amount: '5000.00',
        currency: spec.currency,
        type: 'withdrawal',
        channel: 'mobile_money',
        status: 'pending',
        recordedBy: pendingMember.user.id,
        description: 'Pending member savings withdrawal request',
        isDemo: true,
      })
      .returning();

    await db.insert(schema.approvalRequests).values({
      organisationId: org.id,
      requestType: 'withdrawal',
      entityId: pendingWdr.id,
      requestedByUserId: pendingMember.user.id,
      requestedByMemberId: pendingMember.member.id,
      amount: '5000.00',
      status: 'pending',
      notes: 'Member withdrawal awaiting treasurer/admin approval',
      payload: {
        transactionId: pendingWdr.id,
        accountId: pendingSavAcc.id,
        fundId: savingsFund.id,
        channel: 'mobile_money',
      },
      isDemo: true,
    });

    // Seed Rotating Njangi Cycle (8 sessions, 4 completed payouts, 1 ongoing, 3 scheduled)
    const cycleStart = subDays(now, 35);
    const [cycle] = await db
      .insert(schema.njangiCycles)
      .values({
        organisationId: org.id,
        fundId: njangiFund.id,
        name: `${spec.name} Cycle 2026`,
        contributionAmount: formatMinorUnits(spec.weeklyOrMonthlyAmount * 100),
        contributionFrequency: spec.meetingFrequency,
        meetingFrequency: spec.meetingFrequency,
        totalParticipants: memberRecords.length,
        beneficiariesPerSession: 1,
        allocationMethod: 'rotational',
        gracePeriodDays: 2,
        latePenaltyAmount: '1000.00',
        startDate: cycleStart,
        endDate:
          spec.meetingFrequency === 'weekly'
            ? addWeeks(cycleStart, memberRecords.length - 1)
            : addMonths(cycleStart, memberRecords.length - 1),
        status: 'active',
        isDemo: true,
      })
      .returning();

    await db.insert(schema.njangiParticipants).values(
      memberRecords.map(({ member }, idx) => ({
        organisationId: org.id,
        cycleId: cycle.id,
        memberId: member.id,
        positionOrder: idx + 1,
        hasCollected: idx < 4,
        collectedAmount:
          idx < 4
            ? formatMinorUnits(
                spec.weeklyOrMonthlyAmount * memberRecords.length * 100,
              )
            : null,
        collectedAt: idx < 4 ? addWeeks(cycleStart, idx) : null,
        status: 'active',
        isDemo: true,
      })),
    );

    const contribStr = formatMinorUnits(spec.weeklyOrMonthlyAmount * 100);
    const potMinor = spec.weeklyOrMonthlyAmount * memberRecords.length * 100;
    const potStr = formatMinorUnits(potMinor);

    for (let sIdx = 0; sIdx < memberRecords.length; sIdx++) {
      const sDate =
        spec.meetingFrequency === 'weekly'
          ? addWeeks(cycleStart, sIdx)
          : addMonths(cycleStart, sIdx);
      const isCompleted = sIdx < 4;
      const isOngoing = sIdx === 4;
      const beneficiary = memberRecords[sIdx];

      const [session] = await db
        .insert(schema.sessions)
        .values({
          organisationId: org.id,
          cycleId: cycle.id,
          fundId: njangiFund.id,
          sessionNumber: sIdx + 1,
          code: generateUniqueReference('SES'),
          title: `${cycle.name} - Session #${sIdx + 1}`,
          date: sDate,
          status: isCompleted ? 'completed' : isOngoing ? 'ongoing' : 'scheduled',
          beneficiaryId: beneficiary.member.id,
          payoutConfirmed: isCompleted,
          payoutAmount: isCompleted ? potStr : null,
          payoutConfirmedAt: isCompleted ? sDate : null,
          isDemo: true,
        })
        .returning();

      for (let mIdx = 0; mIdx < memberRecords.length; mIdx++) {
        const participant = memberRecords[mIdx];
        const acc = accountsByMemberFund.get(
          `${participant.member.id}:${njangiFund.id}`,
        );
        const paid = isCompleted || (isOngoing && mIdx < 5);

        await db.insert(schema.contributionObligations).values({
          organisationId: org.id,
          cycleId: cycle.id,
          sessionId: session.id,
          memberId: participant.member.id,
          expectedAmount: contribStr,
          paidAmount: paid ? contribStr : '0',
          penaltyAmount: '0',
          dueDate: sDate,
          status: paid ? 'paid' : isOngoing ? 'pending' : 'pending',
          isDemo: true,
        });

        if (paid) {
          const ch = mIdx % 2 === 0 ? 'physical_cash' : 'mobile_money';
          const [cTx] = await db
            .insert(schema.transactions)
            .values({
              organisationId: org.id,
              reference: generateUniqueReference('NJG'),
              memberId: participant.member.id,
              fundId: njangiFund.id,
              accountId: acc.id,
              sessionId: session.id,
              amount: contribStr,
              currency: spec.currency,
              type: 'contribution',
              channel: ch,
              status: 'completed',
              recordedBy: adminUser.id,
              approvedBy: adminUser.id,
              approvedAt: sDate,
              description: `Contribution for ${session.title}`,
              isDemo: true,
              createdAt: sDate,
            })
            .returning();

          await insertBalancedJournal({
            organisationId: org.id,
            periodId: period.id,
            sourceType: 'njangi_contribution',
            sourceId: cTx.id,
            description: `Njangi contribution - ${participant.user.name} (${session.code})`,
            date: sDate,
            createdBy: adminUser.id,
            lines: [
              {
                accountId:
                  coaBySub.get(ch === 'mobile_money' ? 'mobile_money' : 'cash')
                    .id,
                debit: contribStr,
                memberId: participant.member.id,
                fundId: njangiFund.id,
              },
              {
                accountId: coaBySub.get('njangi_obligations').id,
                credit: contribStr,
                memberId: participant.member.id,
                fundId: njangiFund.id,
              },
            ],
          });
        }
      }

      if (isCompleted) {
        const [pTx] = await db
          .insert(schema.transactions)
          .values({
            organisationId: org.id,
            reference: generateUniqueReference('PAY'),
            memberId: beneficiary.member.id,
            fundId: njangiFund.id,
            sessionId: session.id,
            amount: potStr,
            currency: spec.currency,
            type: 'payout',
            channel: 'bank_transfer',
            status: 'completed',
            recordedBy: adminUser.id,
            approvedBy: adminUser.id,
            approvedAt: sDate,
            description: `Beneficiary Njangi payout to ${beneficiary.user.name}`,
            isDemo: true,
            createdAt: sDate,
          })
          .returning();

        await insertBalancedJournal({
          organisationId: org.id,
          periodId: period.id,
          sourceType: 'njangi_payout',
          sourceId: pTx.id,
          description: `Njangi payout to ${beneficiary.user.name}`,
          date: sDate,
          createdBy: adminUser.id,
          lines: [
            {
              accountId: coaBySub.get('njangi_obligations').id,
              debit: potStr,
              memberId: beneficiary.member.id,
              fundId: njangiFund.id,
            },
            {
              accountId: coaBySub.get('bank').id,
              credit: potStr,
              memberId: beneficiary.member.id,
              fundId: njangiFund.id,
            },
          ],
        });
      }
    }

    // Seed Loan Product + 4 Loans across lifecycle states
    const [loanProduct] = await db
      .insert(schema.loanProducts)
      .values({
        organisationId: org.id,
        fundId: savingsFund.id,
        name: spec.loanConfig.productName,
        category: 'personal',
        currency: spec.currency,
        minAmount: String(spec.loanConfig.minAmount),
        maxAmount: String(spec.loanConfig.maxAmount),
        interestMethod: spec.loanConfig.interestMethod,
        interestRate: String(spec.loanConfig.interestRate),
        ratePeriod: spec.loanConfig.ratePeriod,
        repaymentFrequency: spec.loanConfig.repaymentFrequency,
        minDurationInstallments: 2,
        maxDurationInstallments: 12,
        gracePeriodDays: 3,
        latePenaltyPercent: '2',
        requiredGuarantors: 1,
        maxConcurrentLoans: 3,
        isDemo: true,
      })
      .returning();

    const loanScenarios: Array<{
      borrowerIdx: number;
      guarantorIdx: number;
      principal: number;
      installments: number;
      firstDue: Date;
      mode: 'partially_repaid' | 'repaid' | 'overdue' | 'pending';
      purpose: string;
    }> = [
      {
        borrowerIdx: 2, // member1
        guarantorIdx: 3,
        principal: 120000,
        installments: 4,
        firstDue: subDays(now, 20),
        mode: 'partially_repaid',
        purpose: 'Small business inventory expansion',
      },
      {
        borrowerIdx: 4,
        guarantorIdx: 5,
        principal: 60000,
        installments: 2,
        firstDue: subDays(now, 40),
        mode: 'repaid',
        purpose: 'Agricultural inputs & harvest support',
      },
      {
        borrowerIdx: 5,
        guarantorIdx: 6,
        principal: 80000,
        installments: 4,
        firstDue: subDays(now, 25),
        mode: 'overdue',
        purpose: 'Family medical & emergency assistance',
      },
      {
        borrowerIdx: 3,
        guarantorIdx: 2,
        principal: 150000,
        installments: 6,
        firstDue: addDays(now, 30),
        mode: 'pending',
        purpose: 'School fees & household equipment',
      },
    ];

    for (const sc of loanScenarios) {
      const borrower = memberRecords[sc.borrowerIdx];
      const guarantor = memberRecords[sc.guarantorIdx];
      const calc = calculateLoanSchedule({
        principalAmount: sc.principal,
        interestMethod: spec.loanConfig.interestMethod,
        interestRate: spec.loanConfig.interestRate,
        ratePeriod: spec.loanConfig.ratePeriod,
        repaymentFrequency: spec.loanConfig.repaymentFrequency,
        numberOfInstallments: sc.installments,
        firstRepaymentDate: sc.firstDue,
      });

      const isDisbursed = sc.mode !== 'pending';
      const [loan] = await db
        .insert(schema.loans)
        .values({
          organisationId: org.id,
          productId: loanProduct.id,
          memberId: borrower.member.id,
          fundId: savingsFund.id,
          loanNumber: generateUniqueReference('LN'),
          type: 'personal',
          status:
            sc.mode === 'pending'
              ? 'pending'
              : sc.mode === 'overdue'
                ? 'overdue'
                : 'disbursed',
          currency: spec.currency,
          principalAmount: calc.principalAmount,
          interestMethod: spec.loanConfig.interestMethod,
          interestRate: String(spec.loanConfig.interestRate),
          ratePeriod: spec.loanConfig.ratePeriod,
          repaymentFrequency: spec.loanConfig.repaymentFrequency,
          numberOfInstallments: sc.installments,
          totalFees: calc.totalFees,
          totalInterest: calc.totalInterest,
          totalAmount: calc.totalAmount,
          installmentAmount: calc.installmentAmount,
          amountDisbursed: isDisbursed ? calc.principalAmount : '0',
          outstandingPrincipal: calc.principalAmount,
          outstandingInterest: calc.totalInterest,
          outstandingBalance: calc.totalAmount,
          purpose: sc.purpose,
          guarantorIds: [guarantor.member.id],
          firstRepaymentDate: sc.firstDue,
          maturityDate: calc.maturityDate,
          approvedAt: isDisbursed ? subDays(sc.firstDue, 10) : null,
          approvedBy: isDisbursed ? adminUser.id : null,
          disbursedAt: isDisbursed ? subDays(sc.firstDue, 8) : null,
          disbursedBy: isDisbursed ? adminUser.id : null,
          isDemo: true,
        })
        .returning();

      await db.insert(schema.loanGuarantors).values({
        organisationId: org.id,
        loanId: loan.id,
        guarantorMemberId: guarantor.member.id,
        guaranteedAmount: calc.principalAmount,
        status: isDisbursed ? 'accepted' : 'pending',
        respondedAt: isDisbursed ? subDays(sc.firstDue, 11) : null,
        isDemo: true,
      });

      const schedRows = await db
        .insert(schema.loanRepaymentSchedules)
        .values(
          calc.schedule.map((row) => ({
            organisationId: org.id,
            loanId: loan.id,
            installmentNumber: row.installmentNumber,
            dueDate: row.dueDate,
            openingPrincipal: row.openingPrincipal,
            principalAmount: row.principalAmount,
            interestAmount: row.interestAmount,
            feeAmount: row.feeAmount,
            penaltyAmount: '0',
            totalAmount: row.totalAmount,
            outstandingAmount: row.totalAmount,
            closingPrincipal: row.closingPrincipal,
            status:
              sc.mode === 'overdue' && row.dueDate < now
                ? ('overdue' as const)
                : ('pending' as const),
            isDemo: true,
          })),
        )
        .returning();

      if (isDisbursed) {
        const disbDate = subDays(sc.firstDue, 8);
        const [disbTx] = await db
          .insert(schema.transactions)
          .values({
            organisationId: org.id,
            reference: generateUniqueReference('LDS'),
            memberId: borrower.member.id,
            fundId: savingsFund.id,
            loanId: loan.id,
            amount: calc.principalAmount,
            currency: spec.currency,
            type: 'loan_disbursement',
            channel: 'bank_transfer',
            status: 'completed',
            recordedBy: adminUser.id,
            approvedBy: adminUser.id,
            approvedAt: disbDate,
            description: `Loan disbursement ${loan.loanNumber}`,
            isDemo: true,
            createdAt: disbDate,
          })
          .returning();

        await insertBalancedJournal({
          organisationId: org.id,
          periodId: period.id,
          sourceType: 'loan_disbursement',
          sourceId: disbTx.id,
          description: `Loan disbursement ${loan.loanNumber}`,
          date: disbDate,
          createdBy: adminUser.id,
          lines: [
            {
              accountId: coaBySub.get('loan_principal_receivable').id,
              debit: calc.principalAmount,
              memberId: borrower.member.id,
              fundId: savingsFund.id,
            },
            {
              accountId: coaBySub.get('bank').id,
              credit: calc.principalAmount,
              memberId: borrower.member.id,
              fundId: savingsFund.id,
            },
          ],
        });

        await db.insert(schema.documentRecords).values({
          organisationId: org.id,
          documentNumber: generateUniqueReference('DOC'),
          documentType: 'loan_agreement',
          entityType: 'loan',
          entityId: loan.id,
          memberId: borrower.member.id,
          title: `Loan Agreement - ${loan.loanNumber}`,
          amount: calc.principalAmount,
          currency: spec.currency,
          verificationHash: generateUniqueReference('HASH'),
          payload: { loanNumber: loan.loanNumber, totalAmount: calc.totalAmount },
          issuedBy: adminUser.id,
          isDemo: true,
        });
      }

      if (sc.mode === 'partially_repaid' || sc.mode === 'repaid') {
        const payMinor =
          sc.mode === 'repaid'
            ? parseMoneyToMinorUnits(calc.totalAmount)
            : parseMoneyToMinorUnits(calc.installmentAmount);
        const payStr = formatMinorUnits(payMinor);

        const allocation = allocateRepaymentMinorUnits(
          payMinor,
          schedRows.map((r: any) => ({
            id: r.id,
            installmentNumber: r.installmentNumber,
            penaltyDue: 0,
            feeDue: parseMoneyToMinorUnits(r.feeAmount),
            interestDue: parseMoneyToMinorUnits(r.interestAmount),
            principalDue: parseMoneyToMinorUnits(r.principalAmount),
          })),
        );

        for (const upd of allocation.perInstallment) {
          const orig = schedRows.find((r: any) => r.id === upd.id)!;
          const paidTotal = upd.interestPaid + upd.principalPaid + upd.feePaid;
          const out = Math.max(
            0,
            parseMoneyToMinorUnits(orig.totalAmount) - paidTotal,
          );
          await db
            .update(schema.loanRepaymentSchedules)
            .set({
              paidInterest: formatMinorUnits(upd.interestPaid),
              paidPrincipal: formatMinorUnits(upd.principalPaid),
              paidFees: formatMinorUnits(upd.feePaid),
              paidAmount: formatMinorUnits(paidTotal),
              outstandingAmount: formatMinorUnits(out),
              status: out === 0 ? 'paid' : 'partially_paid',
              paidAt: out === 0 ? subDays(now, 3) : null,
            })
            .where(eq(schema.loanRepaymentSchedules.id, orig.id));
        }

        const outPrincipal = Math.max(
          0,
          parseMoneyToMinorUnits(calc.principalAmount) -
            allocation.allocatedPrincipal,
        );
        const outInterest = Math.max(
          0,
          parseMoneyToMinorUnits(calc.totalInterest) -
            allocation.allocatedInterest,
        );
        const outBalance = outPrincipal + outInterest;

        const [repTx] = await db
          .insert(schema.transactions)
          .values({
            organisationId: org.id,
            reference: generateUniqueReference('LRP'),
            memberId: borrower.member.id,
            fundId: savingsFund.id,
            loanId: loan.id,
            amount: payStr,
            currency: spec.currency,
            type: 'loan_repayment',
            channel: 'mobile_money',
            status: 'completed',
            recordedBy: adminUser.id,
            approvedBy: adminUser.id,
            approvedAt: subDays(now, 3),
            description: `Repayment for loan ${loan.loanNumber}`,
            isDemo: true,
            createdAt: subDays(now, 3),
          })
          .returning();

        await db.insert(schema.loanRepayments).values({
          organisationId: org.id,
          loanId: loan.id,
          transactionId: repTx.id,
          reference: generateUniqueReference('REP'),
          amount: payStr,
          allocatedInterest: formatMinorUnits(allocation.allocatedInterest),
          allocatedPrincipal: formatMinorUnits(allocation.allocatedPrincipal),
          channel: 'mobile_money',
          recordedBy: adminUser.id,
          isDemo: true,
          paidAt: subDays(now, 3),
        });

        await db
          .update(schema.loans)
          .set({
            principalRepaid: formatMinorUnits(allocation.allocatedPrincipal),
            interestRepaid: formatMinorUnits(allocation.allocatedInterest),
            amountRepaid: payStr,
            outstandingPrincipal: formatMinorUnits(outPrincipal),
            outstandingInterest: formatMinorUnits(outInterest),
            outstandingBalance: formatMinorUnits(outBalance),
            status: sc.mode === 'repaid' ? 'repaid' : 'partially_repaid',
            closedAt: sc.mode === 'repaid' ? subDays(now, 3) : null,
          })
          .where(eq(schema.loans.id, loan.id));

        const repLines: Array<{
          accountId: string;
          debit?: string;
          credit?: string;
          memberId?: string;
          fundId?: string;
        }> = [
          {
            accountId: coaBySub.get('mobile_money').id,
            debit: payStr,
            memberId: borrower.member.id,
            fundId: savingsFund.id,
          },
        ];
        if (allocation.allocatedPrincipal > 0) {
          repLines.push({
            accountId: coaBySub.get('loan_principal_receivable').id,
            credit: formatMinorUnits(allocation.allocatedPrincipal),
            memberId: borrower.member.id,
            fundId: savingsFund.id,
          });
        }
        if (allocation.allocatedInterest > 0) {
          repLines.push({
            accountId: coaBySub.get('interest_income').id,
            credit: formatMinorUnits(allocation.allocatedInterest),
            memberId: borrower.member.id,
            fundId: savingsFund.id,
          });
        }

        await insertBalancedJournal({
          organisationId: org.id,
          periodId: period.id,
          sourceType: 'loan_repayment',
          sourceId: repTx.id,
          description: `Loan repayment ${loan.loanNumber}`,
          date: subDays(now, 3),
          createdBy: adminUser.id,
          lines: repLines,
        });
      }
    }

    // Notifications, Activity Logs, Reports & Support Ticket
    await db.insert(schema.notifications).values([
      {
        userId: memberRecords[0].user.id,
        organisationId: org.id,
        title: 'Pending Approval Attention',
        message: `${pendingMember.user.name} submitted a savings withdrawal request awaiting your review.`,
        type: 'system',
        isDemo: true,
      },
      {
        userId: memberRecords[2].user.id,
        organisationId: org.id,
        title: 'Upcoming Meeting Reminder',
        message: `${cycle.name} next contribution session is scheduled.`,
        type: 'session',
        isDemo: true,
      },
    ]);

    await db.insert(schema.activityLogs).values([
      {
        organisationId: org.id,
        actorUserId: adminUser.id,
        actorName: adminUser.name,
        eventType: 'njangi.cycle_created',
        entityType: 'njangi_cycle',
        entityId: cycle.id,
        summary: `Launched ${cycle.name} with ${memberRecords.length} participants`,
        isDemo: true,
      },
      {
        organisationId: org.id,
        actorUserId: memberRecords[1].user.id,
        actorName: memberRecords[1].user.name,
        eventType: 'loan.disbursed',
        entityType: 'loan_product',
        entityId: loanProduct.id,
        summary: `Disbursed member loans under ${loanProduct.name}`,
        isDemo: true,
      },
    ]);

    await db.insert(schema.reports).values({
      organisationId: org.id,
      title: `${spec.name} - Initial Financial Summary`,
      data: {
        generatedFor: spec.name,
        members: memberRecords.length,
        currency: spec.currency,
      },
    });

    await db.insert(schema.supportTickets).values({
      ticketNumber: generateUniqueReference('TKT'),
      organisationId: org.id,
      submittedByUserId: adminUser.id,
      subject:
        orgIdx === 0
          ? 'Mobile Money reconciliation webhook question'
          : orgIdx === 1
            ? 'Increase monthly member tier allowance'
            : 'Quarterly audit export format inquiry',
      description: `Support inquiry from ${spec.name} cooperative team.`,
      category: orgIdx === 1 ? 'billing' : 'technical',
      priority: orgIdx === 0 ? 'medium' : 'low',
      status: orgIdx === 2 ? 'resolved' : 'open',
      isDemo: true,
    });

    await db.insert(schema.platformAuditLogs).values({
      actorId: platformAdmin.id,
      organisationId: org.id,
      action: 'organisation.provisioned_demo',
      details: { slug: spec.slug, planCode: spec.planCode },
    });
  }

  await db.insert(schema.backgroundJobRuns).values({
    jobName: 'overdue_penalties_and_reminders',
    idempotencyKey: `demo_seed:${now.toISOString().slice(0, 10)}:${Date.now()}`,
    status: 'completed',
    recordsProcessed: 3,
    details: { message: 'Demo environment baseline automation verification passed' },
    finishedAt: now,
  });

  console.log('Seeded AFLOFI demo environment across 3 organisations successfully.');
  return { skipped: false, organisations: 3 };
}

async function runCli() {
  const isReset = process.argv.includes('--reset');
  if (isReset && process.env.DEMO_MODE !== 'true') {
    console.error('Error: --reset is only allowed when DEMO_MODE=true');
    process.exit(1);
  }
  const { pool, db } = createSeedDbConnection();
  try {
    await seedDemoDatabase(db, isReset);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  runCli().catch((err) => {
    console.error('Demo seed failed:', err);
    process.exit(1);
  });
}
