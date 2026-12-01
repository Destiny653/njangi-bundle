import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, asc, count, desc, eq, inArray } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import { AccountingService } from '../accounting/accounting.service';
import { ActivityService } from '../activity/activity.service';
import { DocumentService } from '../document/document.service';
import { NotificationService } from '../notification/notification.service';
import {
  allocateRepaymentMinorUnits,
  AllocationBucket,
  calculateLoanSchedule,
  InterestMethod,
  RatePeriod,
  RepaymentFrequency,
} from '../../common/finance/loan-calculator';
import {
  formatMinorUnits,
  generateUniqueReference,
  parseMoneyToMinorUnits,
} from '../../common/finance/money.util';
import { JournalLineInput } from '../../common/finance/accounting.util';

@Injectable()
export class LoanService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly accountingService: AccountingService,
    private readonly activityService: ActivityService,
    private readonly documentService: DocumentService,
    private readonly notificationService: NotificationService,
  ) {}

  async listProducts(organisationId: string) {
    return this.db
      .select()
      .from(schema.loanProducts)
      .where(eq(schema.loanProducts.organisationId, organisationId))
      .orderBy(desc(schema.loanProducts.createdAt));
  }

  async createProduct(organisationId: string, dto: any, actor: any) {
    const [org] = await this.db
      .select()
      .from(schema.organisations)
      .where(eq(schema.organisations.id, organisationId))
      .limit(1);
    if (!org) throw new NotFoundException('Organisation not found');

    const [created] = await this.db
      .insert(schema.loanProducts)
      .values({
        organisationId,
        fundId: dto.fundId || null,
        name: String(dto.name || 'Loan Product').trim(),
        category: dto.category || 'personal',
        description: dto.description || null,
        currency: dto.currency || ((org.settings as any)?.currency as string) || 'XAF',
        minAmount: String(dto.minAmount ?? 5000),
        maxAmount: String(dto.maxAmount ?? 5000000),
        minMembershipDays: Number(dto.minMembershipDays ?? 0),
        minSavingsBalance: String(dto.minSavingsBalance ?? 0),
        maxLoanToSavingsRatio:
          dto.maxLoanToSavingsRatio !== undefined &&
          dto.maxLoanToSavingsRatio !== null
            ? String(dto.maxLoanToSavingsRatio)
            : null,
        interestMethod: (dto.interestMethod || 'flat_rate') as InterestMethod,
        interestRate: String(dto.interestRate ?? 5),
        ratePeriod: (dto.ratePeriod || 'monthly') as RatePeriod,
        compoundingPeriod: dto.compoundingPeriod || 'monthly',
        dayCountConvention: dto.dayCountConvention || '30/360',
        processingFeePercent: String(dto.processingFeePercent ?? 0),
        insuranceFeePercent: String(dto.insuranceFeePercent ?? 0),
        adminFeeFlat: String(dto.adminFeeFlat ?? 0),
        repaymentFrequency: dto.repaymentFrequency || 'monthly',
        minDurationInstallments: Number(dto.minDurationInstallments ?? 1),
        maxDurationInstallments: Number(dto.maxDurationInstallments ?? 24),
        gracePeriodDays: Number(dto.gracePeriodDays ?? 3),
        latePenaltyPercent: String(dto.latePenaltyPercent ?? 2),
        requiredGuarantors: Number(dto.requiredGuarantors ?? 1),
        requiresCollateral: Boolean(dto.requiresCollateral),
        maxConcurrentLoans: Number(dto.maxConcurrentLoans ?? 2),
        earlyRepaymentAllowed: dto.earlyRepaymentAllowed ?? true,
        paymentAllocationOrder: dto.paymentAllocationOrder || [
          'penalties',
          'fees',
          'interest',
          'principal',
        ],
        status: 'active',
        isDemo: org.isDemo,
      })
      .returning();

    await this.activityService.record({
      organisationId,
      actorUserId: actor?.userId || actor?.sub,
      actorName: actor?.name || 'Admin',
      eventType: 'loan_product.created',
      entityType: 'loan_product',
      entityId: created.id,
      summary: `Created loan product "${created.name}" (${created.interestMethod}, ${created.interestRate}% ${created.ratePeriod})`,
      isDemo: org.isDemo,
    });

    return created;
  }

  previewLoan(dto: {
    principalAmount: string | number;
    interestMethod?: InterestMethod;
    interestRate?: string | number;
    ratePeriod?: RatePeriod;
    repaymentFrequency?: RepaymentFrequency;
    numberOfInstallments?: number;
    firstRepaymentDate?: string;
    processingFeePercent?: string | number;
    insuranceFeePercent?: string | number;
    adminFeeFlat?: string | number;
    dayCountConvention?: '30/360' | 'ACTUAL/365' | 'ACTUAL/360';
    customInterestTotal?: string | number;
  }) {
    try {
      return calculateLoanSchedule({
        principalAmount: dto.principalAmount,
        interestMethod: dto.interestMethod || 'flat_rate',
        interestRate: dto.interestRate ?? 5,
        ratePeriod: dto.ratePeriod || 'monthly',
        repaymentFrequency: dto.repaymentFrequency || 'monthly',
        numberOfInstallments: Number(dto.numberOfInstallments || 6),
        firstRepaymentDate: dto.firstRepaymentDate
          ? new Date(dto.firstRepaymentDate)
          : new Date(Date.now() + 30 * 86400000),
        processingFeePercent: dto.processingFeePercent ?? 0,
        insuranceFeePercent: dto.insuranceFeePercent ?? 0,
        adminFeeFlat: dto.adminFeeFlat ?? 0,
        dayCountConvention: dto.dayCountConvention || '30/360',
        customInterestTotal: dto.customInterestTotal,
      });
    } catch (err: any) {
      throw new BadRequestException(err?.message || 'Invalid loan parameters');
    }
  }

  async create(organisationId: string, dto: any, actor: any) {
    const memberId =
      actor?.role === 'member' ? actor.memberId : dto.memberId || actor?.memberId;
    if (!memberId) throw new BadRequestException('memberId is required');

    const [memberRow] = await this.db
      .select({ member: schema.members, userName: schema.users.name })
      .from(schema.members)
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .where(
        and(
          eq(schema.members.id, memberId),
          eq(schema.members.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!memberRow) throw new NotFoundException('Member not found');
    if (memberRow.member.status !== 'active') {
      throw new ForbiddenException('Only active members can apply for loans');
    }

    const [fund] = await this.db
      .select()
      .from(schema.funds)
      .where(
        and(
          eq(schema.funds.id, dto.fundId),
          eq(schema.funds.organisationId, organisationId),
        ),
      )
      .limit(1);
    if (!fund) throw new NotFoundException('Loan source fund not found');

    let product: typeof schema.loanProducts.$inferSelect | undefined;
    if (dto.productId) {
      const [foundProd] = await this.db
        .select()
        .from(schema.loanProducts)
        .where(
          and(
            eq(schema.loanProducts.id, dto.productId),
            eq(schema.loanProducts.organisationId, organisationId),
          ),
        )
        .limit(1);
      if (!foundProd) throw new NotFoundException('Loan product not found');
      product = foundProd;
    }

    const principalMinor = parseMoneyToMinorUnits(dto.principalAmount);
    if (principalMinor <= 0) {
      throw new BadRequestException('Principal amount must be positive');
    }

    // Eligibility validations when a Loan Product is selected
    if (product) {
      if (principalMinor < parseMoneyToMinorUnits(product.minAmount)) {
        throw new BadRequestException(
          `Minimum loan amount for ${product.name} is ${product.minAmount} ${product.currency}`,
        );
      }
      if (principalMinor > parseMoneyToMinorUnits(product.maxAmount)) {
        throw new BadRequestException(
          `Maximum loan amount for ${product.name} is ${product.maxAmount} ${product.currency}`,
        );
      }

      const numInst = Number(dto.numberOfInstallments || 1);
      if (
        numInst < product.minDurationInstallments ||
        numInst > product.maxDurationInstallments
      ) {
        throw new BadRequestException(
          `Duration must be between ${product.minDurationInstallments} and ${product.maxDurationInstallments} installments`,
        );
      }

      if (product.minMembershipDays > 0) {
        const joinedAt = memberRow.member.joinedAt || new Date();
        const memberDays = Math.floor(
          (Date.now() - new Date(joinedAt).getTime()) / 86400000,
        );
        if (memberDays < product.minMembershipDays) {
          throw new ForbiddenException(
            `Minimum membership tenure of ${product.minMembershipDays} days required`,
          );
        }
      }

      const memberAccounts = await this.db
        .select()
        .from(schema.accounts)
        .where(
          and(
            eq(schema.accounts.memberId, memberId),
            eq(schema.accounts.organisationId, organisationId),
          ),
        );
      const totalSavingsMinor = memberAccounts.reduce(
        (acc, a) => acc + parseMoneyToMinorUnits(a.balance),
        0,
      );
      if (totalSavingsMinor < parseMoneyToMinorUnits(product.minSavingsBalance)) {
        throw new ForbiddenException(
          `Minimum savings balance of ${product.minSavingsBalance} ${product.currency} is required`,
        );
      }
      if (product.maxLoanToSavingsRatio) {
        const ratio = Number(product.maxLoanToSavingsRatio);
        const maxAllowed = Math.round(totalSavingsMinor * ratio);
        if (totalSavingsMinor > 0 && principalMinor > maxAllowed) {
          throw new ForbiddenException(
            `Loan amount exceeds ${ratio}x your savings balance (${formatMinorUnits(maxAllowed)} ${product.currency})`,
          );
        }
      }

      const activeLoans = await this.db
        .select({ total: count() })
        .from(schema.loans)
        .where(
          and(
            eq(schema.loans.memberId, memberId),
            eq(schema.loans.organisationId, organisationId),
            inArray(schema.loans.status, [
              'pending',
              'approved',
              'disbursed',
              'active',
              'partially_repaid',
              'overdue',
            ]),
          ),
        );
      if (Number(activeLoans[0]?.total ?? 0) >= product.maxConcurrentLoans) {
        throw new ForbiddenException(
          `Maximum of ${product.maxConcurrentLoans} concurrent active/pending loans reached`,
        );
      }
    }

    const interestMethod = (dto.interestMethod ||
      product?.interestMethod ||
      'flat_rate') as InterestMethod;
    const interestRate = Number(dto.interestRate ?? product?.interestRate ?? 5);
    const ratePeriod = (dto.ratePeriod ||
      product?.ratePeriod ||
      'monthly') as RatePeriod;
    const repaymentFrequency = (dto.repaymentFrequency ||
      product?.repaymentFrequency ||
      'monthly') as RepaymentFrequency;
    const numberOfInstallments = Number(dto.numberOfInstallments || 6);
    const firstRepaymentDate = dto.firstRepaymentDate
      ? new Date(dto.firstRepaymentDate)
      : new Date(Date.now() + 30 * 86400000);

    const calc = calculateLoanSchedule({
      principalAmount: formatMinorUnits(principalMinor),
      interestMethod,
      interestRate,
      ratePeriod,
      repaymentFrequency,
      numberOfInstallments,
      firstRepaymentDate,
      processingFeePercent:
        dto.processingFeePercent ?? product?.processingFeePercent ?? 0,
      insuranceFeePercent:
        dto.insuranceFeePercent ?? product?.insuranceFeePercent ?? 0,
      adminFeeFlat: dto.adminFeeFlat ?? product?.adminFeeFlat ?? 0,
      dayCountConvention: (product?.dayCountConvention as any) || '30/360',
    });

    const guarantorIds: string[] = Array.isArray(dto.guarantorIds)
      ? dto.guarantorIds.filter((g: string) => g && g !== memberId)
      : [];

    return this.db.transaction(async (tx) => {
      const loanNumber = generateUniqueReference('LN');
      const [created] = await tx
        .insert(schema.loans)
        .values({
          organisationId,
          productId: product?.id || null,
          memberId,
          fundId: fund.id,
          loanNumber,
          type: dto.type || product?.category || 'personal',
          status: 'pending',
          currency: fund.currency || 'XAF',
          principalAmount: calc.principalAmount,
          interestMethod,
          interestRate: String(interestRate),
          ratePeriod,
          repaymentFrequency,
          numberOfInstallments,
          totalFees: calc.totalFees,
          totalInterest: calc.totalInterest,
          totalAmount: calc.totalAmount,
          installmentAmount: calc.installmentAmount,
          gracePeriodDays: product?.gracePeriodDays ?? 3,
          latePenaltyPercent: product?.latePenaltyPercent ?? '2',
          paymentAllocationOrder: product?.paymentAllocationOrder || [
            'penalties',
            'fees',
            'interest',
            'principal',
          ],
          outstandingPrincipal: calc.principalAmount,
          outstandingInterest: calc.totalInterest,
          outstandingBalance: calc.totalAmount,
          purpose: dto.purpose || null,
          collateral: dto.collateral || null,
          guarantorIds,
          firstRepaymentDate,
          deadline: dto.deadline ? new Date(dto.deadline) : calc.maturityDate,
          maturityDate: calc.maturityDate,
          notes: dto.notes || null,
          isDemo: fund.isDemo,
        })
        .returning();

      if (guarantorIds.length > 0) {
        await tx.insert(schema.loanGuarantors).values(
          guarantorIds.map((gid) => ({
            organisationId,
            loanId: created.id,
            guarantorMemberId: gid,
            guaranteedAmount: calc.principalAmount,
            status: 'pending',
            isDemo: fund.isDemo,
          })),
        );
      }

      if (calc.schedule.length > 0) {
        await tx.insert(schema.loanRepaymentSchedules).values(
          calc.schedule.map((row) => ({
            organisationId,
            loanId: created.id,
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
            status: 'pending' as const,
            isDemo: fund.isDemo,
          })),
        );
      }

      await this.activityService.record(
        {
          organisationId,
          actorUserId: actor?.userId || actor?.sub,
          actorMemberId: memberId,
          actorName: actor?.name || memberRow.userName,
          eventType: 'loan.applied',
          entityType: 'loan',
          entityId: created.id,
          summary: `${memberRow.userName} applied for a ${calc.principalAmount} ${created.currency} loan (${loanNumber})`,
          isDemo: fund.isDemo,
        },
        tx as any,
      );

      await this.notificationService.create({
        userId: memberRow.member.userId,
        organisationId,
        title: 'Loan Application Submitted',
        message: `Loan ${loanNumber} for ${calc.principalAmount} ${created.currency} has been submitted for review.`,
        type: 'loan',
      });

      return this.serializeLoan(created, memberRow.userName, fund.name);
    });
  }

  async findAll(
    organisationId: string,
    query: {
      page?: number;
      limit?: number;
      memberId?: string;
      fundId?: string;
      status?: string;
      type?: string;
    },
    actor: any,
  ) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const offset = (page - 1) * limit;

    const filters = [eq(schema.loans.organisationId, organisationId)];
    if (actor?.role === 'member') {
      filters.push(eq(schema.loans.memberId, actor.memberId));
    } else if (query.memberId) {
      filters.push(eq(schema.loans.memberId, query.memberId));
    }
    if (query.fundId) filters.push(eq(schema.loans.fundId, query.fundId));
    if (query.status) filters.push(eq(schema.loans.status, query.status as any));
    if (query.type) filters.push(eq(schema.loans.type, query.type));

    const where = and(...filters);
    const [rows, totalRows] = await Promise.all([
      this.db
        .select({
          loan: schema.loans,
          memberName: schema.users.name,
          fundName: schema.funds.name,
        })
        .from(schema.loans)
        .innerJoin(schema.members, eq(schema.loans.memberId, schema.members.id))
        .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
        .innerJoin(schema.funds, eq(schema.loans.fundId, schema.funds.id))
        .where(where)
        .orderBy(desc(schema.loans.createdAt))
        .limit(limit)
        .offset(offset),
      this.db.select({ total: count() }).from(schema.loans).where(where),
    ]);

    const total = Number(totalRows[0]?.total ?? 0);
    return {
      data: rows.map((r) => this.serializeLoan(r.loan, r.memberName, r.fundName)),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findByOrganisation(organisationId: string, actor: any) {
    const res = await this.findAll(
      organisationId,
      { page: 1, limit: 100 },
      actor,
    );
    return res.data;
  }

  async findByMember(organisationId: string, memberId: string, actor: any) {
    if (actor?.role === 'member' && actor.memberId !== memberId) {
      throw new ForbiddenException('You can only view your own loans');
    }
    const rows = await this.db
      .select({
        loan: schema.loans,
        memberName: schema.users.name,
        fundName: schema.funds.name,
      })
      .from(schema.loans)
      .innerJoin(schema.members, eq(schema.loans.memberId, schema.members.id))
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .innerJoin(schema.funds, eq(schema.loans.fundId, schema.funds.id))
      .where(
        and(
          eq(schema.loans.organisationId, organisationId),
          eq(schema.loans.memberId, memberId),
        ),
      )
      .orderBy(desc(schema.loans.createdAt));

    return rows.map((r) => this.serializeLoan(r.loan, r.memberName, r.fundName));
  }

  async findOne(organisationId: string, loanId: string, actor: any) {
    const [row] = await this.db
      .select({
        loan: schema.loans,
        memberName: schema.users.name,
        memberEmail: schema.users.email,
        fundName: schema.funds.name,
      })
      .from(schema.loans)
      .innerJoin(schema.members, eq(schema.loans.memberId, schema.members.id))
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .innerJoin(schema.funds, eq(schema.loans.fundId, schema.funds.id))
      .where(
        and(
          eq(schema.loans.id, loanId),
          eq(schema.loans.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!row) throw new NotFoundException('Loan not found');
    if (actor?.role === 'member' && row.loan.memberId !== actor.memberId) {
      throw new ForbiddenException('Access denied to another member loan');
    }

    const [schedule, guarantors, repayments] = await Promise.all([
      this.getSchedule(organisationId, loanId, actor),
      this.db
        .select({
          guarantor: schema.loanGuarantors,
          memberName: schema.users.name,
        })
        .from(schema.loanGuarantors)
        .innerJoin(
          schema.members,
          eq(schema.loanGuarantors.guarantorMemberId, schema.members.id),
        )
        .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
        .where(eq(schema.loanGuarantors.loanId, loanId)),
      this.db
        .select()
        .from(schema.loanRepayments)
        .where(eq(schema.loanRepayments.loanId, loanId))
        .orderBy(desc(schema.loanRepayments.paidAt)),
    ]);

    return {
      ...this.serializeLoan(row.loan, row.memberName, row.fundName),
      memberEmail: row.memberEmail,
      schedule,
      guarantors: guarantors.map((g) => ({
        ...g.guarantor,
        memberName: g.memberName,
      })),
      repayments,
    };
  }

  async getSchedule(organisationId: string, loanId: string, actor: any) {
    const [loan] = await this.db
      .select()
      .from(schema.loans)
      .where(
        and(
          eq(schema.loans.id, loanId),
          eq(schema.loans.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!loan) throw new NotFoundException('Loan not found');
    if (actor?.role === 'member' && loan.memberId !== actor.memberId) {
      throw new ForbiddenException('Access denied');
    }

    const rows = await this.db
      .select()
      .from(schema.loanRepaymentSchedules)
      .where(eq(schema.loanRepaymentSchedules.loanId, loanId))
      .orderBy(asc(schema.loanRepaymentSchedules.installmentNumber));

    return rows.map((r) => ({
      ...r,
      principalAmount: Number(r.principalAmount),
      interestAmount: Number(r.interestAmount),
      feeAmount: Number(r.feeAmount),
      penaltyAmount: Number(r.penaltyAmount),
      totalAmount: Number(r.totalAmount),
      paidAmount: Number(r.paidAmount),
      outstandingAmount: Number(r.outstandingAmount),
      status:
        r.status === 'partially_paid'
          ? 'pending'
          : r.status === 'paid'
            ? 'paid'
            : r.status === 'overdue'
              ? 'overdue'
              : 'pending',
    }));
  }

  async updateLoan(organisationId: string, loanId: string, dto: any) {
    const [loan] = await this.db
      .select()
      .from(schema.loans)
      .where(
        and(
          eq(schema.loans.id, loanId),
          eq(schema.loans.organisationId, organisationId),
        ),
      )
      .limit(1);
    if (!loan) throw new NotFoundException('Loan not found');

    if (['disbursed', 'active', 'repaid', 'fully_repaid'].includes(loan.status)) {
      const [updatedNotes] = await this.db
        .update(schema.loans)
        .set({ notes: dto.notes ?? loan.notes, updatedAt: new Date() })
        .where(eq(schema.loans.id, loan.id))
        .returning();
      return updatedNotes;
    }

    const [updated] = await this.db
      .update(schema.loans)
      .set({
        notes: dto.notes ?? loan.notes,
        interestRate:
          dto.interestRate !== undefined
            ? String(dto.interestRate)
            : loan.interestRate,
        updatedAt: new Date(),
      })
      .where(eq(schema.loans.id, loan.id))
      .returning();
    return updated;
  }

  async respondAsGuarantor(
    organisationId: string,
    loanId: string,
    decision: 'accepted' | 'rejected',
    notes: string | undefined,
    actor: any,
  ) {
    if (!actor?.memberId) {
      throw new ForbiddenException('Member context required');
    }
    const [guarantor] = await this.db
      .select()
      .from(schema.loanGuarantors)
      .where(
        and(
          eq(schema.loanGuarantors.loanId, loanId),
          eq(schema.loanGuarantors.organisationId, organisationId),
          eq(schema.loanGuarantors.guarantorMemberId, actor.memberId),
        ),
      )
      .limit(1);

    if (!guarantor) {
      throw new NotFoundException('Guarantor invitation not found');
    }

    const [updated] = await this.db
      .update(schema.loanGuarantors)
      .set({
        status: decision,
        respondedAt: new Date(),
        notes: notes || null,
      })
      .where(eq(schema.loanGuarantors.id, guarantor.id))
      .returning();

    return updated;
  }

  async approve(organisationId: string, loanId: string, dto: any, actor: any) {
    const [loan] = await this.db
      .select()
      .from(schema.loans)
      .where(
        and(
          eq(schema.loans.id, loanId),
          eq(schema.loans.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!loan) throw new NotFoundException('Loan not found');
    if (
      !['pending', 'submitted', 'under_review', 'awaiting_guarantors'].includes(
        loan.status,
      )
    ) {
      throw new BadRequestException(
        `Cannot approve loan in status "${loan.status}"`,
      );
    }

    const termsSnapshot = {
      principalAmount: loan.principalAmount,
      interestMethod: loan.interestMethod,
      interestRate: loan.interestRate,
      ratePeriod: loan.ratePeriod,
      repaymentFrequency: loan.repaymentFrequency,
      numberOfInstallments: loan.numberOfInstallments,
      totalInterest: loan.totalInterest,
      totalFees: loan.totalFees,
      totalAmount: loan.totalAmount,
      installmentAmount: loan.installmentAmount,
      paymentAllocationOrder: loan.paymentAllocationOrder,
      approvedAt: new Date().toISOString(),
    };

    const [updated] = await this.db
      .update(schema.loans)
      .set({
        status: 'approved',
        approvedBy: actor?.memberId || actor?.userId || dto?.approvedBy || null,
        approvedAt: new Date(),
        notes: dto?.notes || loan.notes,
        termsSnapshot,
        updatedAt: new Date(),
      })
      .where(eq(schema.loans.id, loan.id))
      .returning();

    const [borrower] = await this.db
      .select()
      .from(schema.members)
      .where(eq(schema.members.id, loan.memberId))
      .limit(1);

    if (borrower) {
      await this.notificationService.create({
        userId: borrower.userId,
        organisationId,
        title: 'Loan Approved',
        message: `Your loan ${loan.loanNumber} (${loan.principalAmount} ${loan.currency}) has been approved and is awaiting disbursement.`,
        type: 'loan',
      });
    }

    await this.activityService.record({
      organisationId,
      actorUserId: actor?.userId || actor?.sub,
      actorName: actor?.name || 'Admin',
      eventType: 'loan.approved',
      entityType: 'loan',
      entityId: loan.id,
      summary: `Approved loan ${loan.loanNumber} (${loan.principalAmount} ${loan.currency})`,
      isDemo: loan.isDemo,
    });

    return updated;
  }

  async reject(organisationId: string, loanId: string, dto: any, actor: any) {
    const [loan] = await this.db
      .select()
      .from(schema.loans)
      .where(
        and(
          eq(schema.loans.id, loanId),
          eq(schema.loans.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!loan) throw new NotFoundException('Loan not found');
    if (
      !['pending', 'submitted', 'under_review', 'awaiting_guarantors'].includes(
        loan.status,
      )
    ) {
      throw new BadRequestException(
        `Cannot reject loan in status "${loan.status}"`,
      );
    }

    const [updated] = await this.db
      .update(schema.loans)
      .set({
        status: 'rejected',
        rejectionReason: dto?.rejectionReason || 'Declined after review',
        updatedAt: new Date(),
      })
      .where(eq(schema.loans.id, loan.id))
      .returning();

    const [borrower] = await this.db
      .select()
      .from(schema.members)
      .where(eq(schema.members.id, loan.memberId))
      .limit(1);

    if (borrower) {
      await this.notificationService.create({
        userId: borrower.userId,
        organisationId,
        title: 'Loan Application Declined',
        message: `Your loan ${loan.loanNumber} was declined: ${updated.rejectionReason}`,
        type: 'loan',
      });
    }

    await this.activityService.record({
      organisationId,
      actorUserId: actor?.userId || actor?.sub,
      actorName: actor?.name || 'Admin',
      eventType: 'loan.rejected',
      entityType: 'loan',
      entityId: loan.id,
      summary: `Rejected loan ${loan.loanNumber}: ${updated.rejectionReason}`,
      isDemo: loan.isDemo,
    });

    return updated;
  }

  async disburse(
    organisationId: string,
    loanId: string,
    dto: { channel?: string; notes?: string } = {},
    actor: any,
  ) {
    const [loan] = await this.db
      .select()
      .from(schema.loans)
      .where(
        and(
          eq(schema.loans.id, loanId),
          eq(schema.loans.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!loan) throw new NotFoundException('Loan not found');
    if (!['approved', 'awaiting_disbursement'].includes(loan.status)) {
      throw new BadRequestException(
        `Loan ${loan.loanNumber} must be approved before disbursement (current: ${loan.status})`,
      );
    }

    const channel = dto?.channel || 'physical_cash';

    return this.db.transaction(async (tx) => {
      const reference = generateUniqueReference('LDS');
      const [txRecord] = await tx
        .insert(schema.transactions)
        .values({
          organisationId,
          reference,
          memberId: loan.memberId,
          fundId: loan.fundId,
          loanId: loan.id,
          amount: loan.principalAmount,
          currency: loan.currency,
          type: 'loan_disbursement',
          channel: channel as any,
          status: 'completed',
          recordedBy: actor?.userId || actor?.sub || null,
          approvedBy: actor?.userId || actor?.sub || null,
          approvedAt: new Date(),
          description: dto?.notes || `Loan disbursement for ${loan.loanNumber}`,
          isDemo: loan.isDemo,
        })
        .returning();

      const [updated] = await tx
        .update(schema.loans)
        .set({
          status: 'disbursed',
          amountDisbursed: loan.principalAmount,
          disbursedAt: new Date(),
          disbursedBy: actor?.userId || actor?.sub || null,
          updatedAt: new Date(),
        })
        .where(eq(schema.loans.id, loan.id))
        .returning();

      const loanReceivable = await this.accountingService.getAccountBySubType(
        organisationId,
        'loan_principal_receivable',
        tx as any,
      );
      const assetSubType =
        await this.accountingService.getChannelAssetSubType(channel);
      const assetAcc = await this.accountingService.getAccountBySubType(
        organisationId,
        assetSubType,
        tx as any,
      );

      await this.accountingService.postJournalEntry({
        organisationId,
        sourceType: 'loan_disbursement',
        sourceId: txRecord.id,
        description: `Loan disbursement ${loan.loanNumber}`,
        createdBy: actor?.userId || actor?.sub,
        approvedBy: actor?.userId || actor?.sub,
        lines: [
          {
            accountId: loanReceivable.id,
            debit: loan.principalAmount,
            memberId: loan.memberId,
            fundId: loan.fundId,
          },
          {
            accountId: assetAcc.id,
            credit: loan.principalAmount,
            memberId: loan.memberId,
            fundId: loan.fundId,
          },
        ],
        isDemo: loan.isDemo,
        tx: tx as any,
      });

      const agreementDoc = await this.documentService.issueDocument(
        {
          organisationId,
          documentType: 'loan_agreement',
          entityType: 'loan',
          entityId: loan.id,
          memberId: loan.memberId,
          title: `Loan Disbursement Agreement - ${loan.loanNumber}`,
          amount: loan.principalAmount,
          currency: loan.currency,
          payload: {
            loanNumber: loan.loanNumber,
            principalAmount: loan.principalAmount,
            totalInterest: loan.totalInterest,
            totalFees: loan.totalFees,
            totalAmount: loan.totalAmount,
            interestMethod: loan.interestMethod,
            interestRate: loan.interestRate,
            ratePeriod: loan.ratePeriod,
            repaymentFrequency: loan.repaymentFrequency,
            disbursementReference: reference,
          },
          issuedBy: actor?.userId || actor?.sub,
          isDemo: loan.isDemo,
        },
        tx as any,
      );

      const [borrower] = await tx
        .select()
        .from(schema.members)
        .where(eq(schema.members.id, loan.memberId))
        .limit(1);

      if (borrower) {
        await this.notificationService.create({
          userId: borrower.userId,
          organisationId,
          title: 'Loan Disbursed',
          message: `${loan.principalAmount} ${loan.currency} for loan ${loan.loanNumber} has been disbursed (${reference}).`,
          type: 'loan',
        });
      }

      await this.activityService.record(
        {
          organisationId,
          actorUserId: actor?.userId || actor?.sub,
          actorName: actor?.name || 'Treasurer',
          eventType: 'loan.disbursed',
          entityType: 'loan',
          entityId: loan.id,
          summary: `Disbursed ${loan.principalAmount} ${loan.currency} for loan ${loan.loanNumber}`,
          isDemo: loan.isDemo,
        },
        tx as any,
      );

      return { loan: updated, transaction: txRecord, document: agreementDoc };
    });
  }

  async repay(
    organisationId: string,
    loanId: string,
    dto: {
      amount: number | string;
      channel?: string;
      notes?: string;
      idempotencyKey?: string;
    },
    actor: any,
  ) {
    const paymentMinor = parseMoneyToMinorUnits(dto.amount);
    if (paymentMinor <= 0) {
      throw new BadRequestException('Repayment amount must be greater than zero');
    }

    const [loan] = await this.db
      .select()
      .from(schema.loans)
      .where(
        and(
          eq(schema.loans.id, loanId),
          eq(schema.loans.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!loan) throw new NotFoundException('Loan not found');
    if (actor?.role === 'member' && loan.memberId !== actor.memberId) {
      throw new ForbiddenException('You can only repay your own loan');
    }
    if (
      !['disbursed', 'active', 'partially_repaid', 'overdue'].includes(
        loan.status,
      )
    ) {
      throw new BadRequestException(
        `Loan ${loan.loanNumber} is not in an active repayable state (${loan.status})`,
      );
    }

    const channel = dto.channel || 'physical_cash';

    return this.db.transaction(async (tx) => {
      const scheduleRows = await tx
        .select()
        .from(schema.loanRepaymentSchedules)
        .where(eq(schema.loanRepaymentSchedules.loanId, loan.id))
        .orderBy(asc(schema.loanRepaymentSchedules.installmentNumber));

      const targets = scheduleRows
        .filter((r) => r.status !== 'paid' && r.status !== 'waived')
        .map((r) => ({
          id: r.id,
          installmentNumber: r.installmentNumber,
          penaltyDue: Math.max(
            0,
            parseMoneyToMinorUnits(r.penaltyAmount) -
              parseMoneyToMinorUnits(r.paidPenalties),
          ),
          feeDue: Math.max(
            0,
            parseMoneyToMinorUnits(r.feeAmount) -
              parseMoneyToMinorUnits(r.paidFees),
          ),
          interestDue: Math.max(
            0,
            parseMoneyToMinorUnits(r.interestAmount) -
              parseMoneyToMinorUnits(r.paidInterest),
          ),
          principalDue: Math.max(
            0,
            parseMoneyToMinorUnits(r.principalAmount) -
              parseMoneyToMinorUnits(r.paidPrincipal),
          ),
        }));

      const allocation = allocateRepaymentMinorUnits(
        paymentMinor,
        targets,
        (loan.paymentAllocationOrder as AllocationBucket[]) || [
          'penalties',
          'fees',
          'interest',
          'principal',
        ],
      );

      for (const upd of allocation.perInstallment) {
        const orig = scheduleRows.find((r) => r.id === upd.id)!;
        const newPaidPenalties =
          parseMoneyToMinorUnits(orig.paidPenalties) + upd.penaltyPaid;
        const newPaidFees = parseMoneyToMinorUnits(orig.paidFees) + upd.feePaid;
        const newPaidInterest =
          parseMoneyToMinorUnits(orig.paidInterest) + upd.interestPaid;
        const newPaidPrincipal =
          parseMoneyToMinorUnits(orig.paidPrincipal) + upd.principalPaid;
        const totalScheduled =
          parseMoneyToMinorUnits(orig.principalAmount) +
          parseMoneyToMinorUnits(orig.interestAmount) +
          parseMoneyToMinorUnits(orig.feeAmount) +
          parseMoneyToMinorUnits(orig.penaltyAmount);
        const newTotalPaid =
          newPaidPenalties + newPaidFees + newPaidInterest + newPaidPrincipal;
        const remaining = Math.max(0, totalScheduled - newTotalPaid);

        await tx
          .update(schema.loanRepaymentSchedules)
          .set({
            paidPenalties: formatMinorUnits(newPaidPenalties),
            paidFees: formatMinorUnits(newPaidFees),
            paidInterest: formatMinorUnits(newPaidInterest),
            paidPrincipal: formatMinorUnits(newPaidPrincipal),
            paidAmount: formatMinorUnits(newTotalPaid),
            outstandingAmount: formatMinorUnits(remaining),
            status:
              remaining === 0
                ? 'paid'
                : newTotalPaid > 0
                  ? 'partially_paid'
                  : orig.status,
            paidAt: remaining === 0 ? new Date() : orig.paidAt,
            updatedAt: new Date(),
          })
          .where(eq(schema.loanRepaymentSchedules.id, orig.id));
      }

      const newPrincipalRepaid =
        parseMoneyToMinorUnits(loan.principalRepaid) +
        allocation.allocatedPrincipal;
      const newInterestRepaid =
        parseMoneyToMinorUnits(loan.interestRepaid) +
        allocation.allocatedInterest;
      const newFeesRepaid =
        parseMoneyToMinorUnits(loan.feesRepaid) + allocation.allocatedFee;
      const newPenaltiesRepaid =
        parseMoneyToMinorUnits(loan.penaltiesRepaid) +
        allocation.allocatedPenalty;
      const newAmountRepaid =
        parseMoneyToMinorUnits(loan.amountRepaid) + paymentMinor;
      const newOutstandingPrincipal = Math.max(
        0,
        parseMoneyToMinorUnits(loan.principalAmount) - newPrincipalRepaid,
      );
      const newOutstandingInterest = Math.max(
        0,
        parseMoneyToMinorUnits(loan.totalInterest) - newInterestRepaid,
      );
      const newOutstandingPenalties = Math.max(
        0,
        parseMoneyToMinorUnits(loan.outstandingPenalties) -
          allocation.allocatedPenalty,
      );
      const newUnappliedCredit =
        parseMoneyToMinorUnits(loan.unappliedCredit) +
        allocation.unappliedCredit;
      const newOutstandingBalance =
        newOutstandingPrincipal +
        newOutstandingInterest +
        newOutstandingPenalties +
        Math.max(0, parseMoneyToMinorUnits(loan.totalFees) - newFeesRepaid);

      const nextStatus =
        newOutstandingBalance === 0 ? 'repaid' : 'partially_repaid';

      const paymentStr = formatMinorUnits(paymentMinor);
      const txReference = generateUniqueReference('LRP');
      const [txRecord] = await tx
        .insert(schema.transactions)
        .values({
          organisationId,
          reference: txReference,
          memberId: loan.memberId,
          fundId: loan.fundId,
          loanId: loan.id,
          amount: paymentStr,
          currency: loan.currency,
          type: 'loan_repayment',
          channel: channel as any,
          status: 'completed',
          idempotencyKey: dto.idempotencyKey || null,
          recordedBy: actor?.userId || actor?.sub || null,
          approvedBy: actor?.userId || actor?.sub || null,
          approvedAt: new Date(),
          description:
            dto.notes || `Loan repayment for ${loan.loanNumber} (${txReference})`,
          isDemo: loan.isDemo,
        })
        .returning();

      const [repaymentRecord] = await tx
        .insert(schema.loanRepayments)
        .values({
          organisationId,
          loanId: loan.id,
          transactionId: txRecord.id,
          reference: generateUniqueReference('REP'),
          amount: paymentStr,
          allocatedPenalty: formatMinorUnits(allocation.allocatedPenalty),
          allocatedFee: formatMinorUnits(allocation.allocatedFee),
          allocatedInterest: formatMinorUnits(allocation.allocatedInterest),
          allocatedPrincipal: formatMinorUnits(allocation.allocatedPrincipal),
          unappliedCreditAdded: formatMinorUnits(allocation.unappliedCredit),
          channel,
          recordedBy: actor?.userId || actor?.sub || null,
          notes: dto.notes || null,
          isDemo: loan.isDemo,
        })
        .returning();

      const [updatedLoan] = await tx
        .update(schema.loans)
        .set({
          principalRepaid: formatMinorUnits(newPrincipalRepaid),
          interestRepaid: formatMinorUnits(newInterestRepaid),
          feesRepaid: formatMinorUnits(newFeesRepaid),
          penaltiesRepaid: formatMinorUnits(newPenaltiesRepaid),
          amountRepaid: formatMinorUnits(newAmountRepaid),
          outstandingPrincipal: formatMinorUnits(newOutstandingPrincipal),
          outstandingInterest: formatMinorUnits(newOutstandingInterest),
          outstandingPenalties: formatMinorUnits(newOutstandingPenalties),
          unappliedCredit: formatMinorUnits(newUnappliedCredit),
          outstandingBalance: formatMinorUnits(newOutstandingBalance),
          status: nextStatus as any,
          closedAt: nextStatus === 'repaid' ? new Date() : loan.closedAt,
          updatedAt: new Date(),
        })
        .where(eq(schema.loans.id, loan.id))
        .returning();

      // Double-entry journal lines for repayment components
      const assetSubType =
        await this.accountingService.getChannelAssetSubType(channel);
      const assetAcc = await this.accountingService.getAccountBySubType(
        organisationId,
        assetSubType,
        tx as any,
      );
      const journalLines: JournalLineInput[] = [
        {
          accountId: assetAcc.id,
          debit: paymentStr,
          memberId: loan.memberId,
          fundId: loan.fundId,
        },
      ];

      if (allocation.allocatedPrincipal > 0) {
        const principalRec = await this.accountingService.getAccountBySubType(
          organisationId,
          'loan_principal_receivable',
          tx as any,
        );
        journalLines.push({
          accountId: principalRec.id,
          credit: formatMinorUnits(allocation.allocatedPrincipal),
          memberId: loan.memberId,
          fundId: loan.fundId,
        });
      }
      if (allocation.allocatedInterest > 0) {
        const intIncome = await this.accountingService.getAccountBySubType(
          organisationId,
          'interest_income',
          tx as any,
        );
        journalLines.push({
          accountId: intIncome.id,
          credit: formatMinorUnits(allocation.allocatedInterest),
          memberId: loan.memberId,
          fundId: loan.fundId,
        });
      }
      if (allocation.allocatedFee > 0) {
        const feeIncome = await this.accountingService.getAccountBySubType(
          organisationId,
          'admin_fees',
          tx as any,
        );
        journalLines.push({
          accountId: feeIncome.id,
          credit: formatMinorUnits(allocation.allocatedFee),
          memberId: loan.memberId,
          fundId: loan.fundId,
        });
      }
      if (allocation.allocatedPenalty > 0) {
        const penIncome = await this.accountingService.getAccountBySubType(
          organisationId,
          'penalties',
          tx as any,
        );
        journalLines.push({
          accountId: penIncome.id,
          credit: formatMinorUnits(allocation.allocatedPenalty),
          memberId: loan.memberId,
          fundId: loan.fundId,
        });
      }
      if (allocation.unappliedCredit > 0) {
        const unallocAcc = await this.accountingService.getAccountBySubType(
          organisationId,
          'unallocated_deposits',
          tx as any,
        );
        journalLines.push({
          accountId: unallocAcc.id,
          credit: formatMinorUnits(allocation.unappliedCredit),
          memberId: loan.memberId,
          fundId: loan.fundId,
        });
      }

      await this.accountingService.postJournalEntry({
        organisationId,
        sourceType: 'loan_repayment',
        sourceId: txRecord.id,
        description: `Loan repayment ${loan.loanNumber}`,
        createdBy: actor?.userId || actor?.sub,
        lines: journalLines,
        isDemo: loan.isDemo,
        tx: tx as any,
      });

      const receipt = await this.documentService.issueDocument(
        {
          organisationId,
          documentType: 'repayment_receipt',
          entityType: 'loan',
          entityId: loan.id,
          memberId: loan.memberId,
          title: `Loan Repayment Receipt - ${loan.loanNumber}`,
          amount: paymentStr,
          currency: loan.currency,
          payload: {
            loanNumber: loan.loanNumber,
            transactionReference: txReference,
            amountPaid: paymentStr,
            allocatedPrincipal: formatMinorUnits(allocation.allocatedPrincipal),
            allocatedInterest: formatMinorUnits(allocation.allocatedInterest),
            allocatedFee: formatMinorUnits(allocation.allocatedFee),
            allocatedPenalty: formatMinorUnits(allocation.allocatedPenalty),
            unappliedCredit: formatMinorUnits(allocation.unappliedCredit),
            remainingBalance: formatMinorUnits(newOutstandingBalance),
          },
          issuedBy: actor?.userId || actor?.sub,
          isDemo: loan.isDemo,
        },
        tx as any,
      );

      await this.activityService.record(
        {
          organisationId,
          actorUserId: actor?.userId || actor?.sub,
          actorName: actor?.name || 'Member',
          eventType: 'loan.repayment',
          entityType: 'loan',
          entityId: loan.id,
          summary: `Recorded ${paymentStr} ${loan.currency} repayment on loan ${loan.loanNumber}`,
          isDemo: loan.isDemo,
        },
        tx as any,
      );

      return {
        loan: updatedLoan,
        repayment: repaymentRecord,
        transaction: txRecord,
        receipt,
      };
    });
  }

  async getMonitoring(organisationId: string) {
    const [allLoans, allSchedules] = await Promise.all([
      this.db
        .select()
        .from(schema.loans)
        .where(eq(schema.loans.organisationId, organisationId)),
      this.db
        .select()
        .from(schema.loanRepaymentSchedules)
        .where(eq(schema.loanRepaymentSchedules.organisationId, organisationId)),
    ]);

    const now = Date.now();
    const activeLoans = allLoans.filter((l) =>
      ['disbursed', 'active', 'partially_repaid', 'overdue', 'in_default'].includes(
        l.status,
      ),
    );
    const totalDisbursedMinor = allLoans.reduce(
      (s, l) => s + parseMoneyToMinorUnits(l.amountDisbursed),
      0,
    );
    const totalRepaidMinor = allLoans.reduce(
      (s, l) => s + parseMoneyToMinorUnits(l.amountRepaid),
      0,
    );
    const totalOutstandingMinor = activeLoans.reduce(
      (s, l) => s + parseMoneyToMinorUnits(l.outstandingBalance),
      0,
    );

    const aging = {
      '1_7': 0,
      '8_30': 0,
      '31_60': 0,
      '61_90': 0,
      '90_plus': 0,
    };
    let par30Minor = 0;

    for (const loan of activeLoans) {
      const overdueInst = allSchedules.filter(
        (s) =>
          s.loanId === loan.id &&
          s.status !== 'paid' &&
          s.status !== 'waived' &&
          new Date(s.dueDate).getTime() < now,
      );
      if (overdueInst.length > 0) {
        const oldestDue = Math.min(
          ...overdueInst.map((s) => new Date(s.dueDate).getTime()),
        );
        const daysPastDue = Math.floor((now - oldestDue) / 86400000);
        const loanOut = parseMoneyToMinorUnits(loan.outstandingBalance);
        if (daysPastDue <= 7) aging['1_7'] += loanOut;
        else if (daysPastDue <= 30) aging['8_30'] += loanOut;
        else if (daysPastDue <= 60) {
          aging['31_60'] += loanOut;
          par30Minor += loanOut;
        } else if (daysPastDue <= 90) {
          aging['61_90'] += loanOut;
          par30Minor += loanOut;
        } else {
          aging['90_plus'] += loanOut;
          par30Minor += loanOut;
        }
      }
    }

    const totalExpectedMinor = allLoans.reduce(
      (s, l) =>
        s +
        (['disbursed', 'active', 'partially_repaid', 'overdue', 'repaid', 'fully_repaid'].includes(
          l.status,
        )
          ? parseMoneyToMinorUnits(l.totalAmount)
          : 0),
      0,
    );

    return {
      totalLoans: allLoans.length,
      activeLoans: activeLoans.length,
      overdueLoans: allLoans.filter(
        (l) => l.status === 'overdue' || l.status === 'in_default',
      ).length,
      repaidLoans: allLoans.filter(
        (l) => l.status === 'repaid' || l.status === 'fully_repaid',
      ).length,
      pendingLoans: allLoans.filter((l) => l.status === 'pending').length,
      totalDisbursed: formatMinorUnits(totalDisbursedMinor),
      totalRepaid: formatMinorUnits(totalRepaidMinor),
      totalOutstanding: formatMinorUnits(totalOutstandingMinor),
      recoveryRatePercent:
        totalExpectedMinor > 0
          ? Math.round((totalRepaidMinor / totalExpectedMinor) * 1000) / 10
          : 100,
      par30Percent:
        totalOutstandingMinor > 0
          ? Math.round((par30Minor / totalOutstandingMinor) * 1000) / 10
          : 0,
      agingBuckets: {
        days1to7: formatMinorUnits(aging['1_7']),
        days8to30: formatMinorUnits(aging['8_30']),
        days31to60: formatMinorUnits(aging['31_60']),
        days61to90: formatMinorUnits(aging['61_90']),
        days90Plus: formatMinorUnits(aging['90_plus']),
      },
    };
  }

  private serializeLoan(
    loan: typeof schema.loans.$inferSelect,
    memberName?: string,
    fundName?: string,
  ) {
    // Map extended backend statuses cleanly while preserving full status in exactStatus
    const compatStatus =
      loan.status === 'fully_repaid'
        ? 'repaid'
        : loan.status === 'active'
          ? 'disbursed'
          : loan.status === 'in_default'
            ? 'overdue'
            : loan.status;

    return {
      ...loan,
      status: compatStatus,
      exactStatus: loan.status,
      memberName: memberName || undefined,
      fundName: fundName || undefined,
    };
  }
}
