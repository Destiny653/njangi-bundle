import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, desc, eq } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import { AccountingService } from '../accounting/accounting.service';
import { LoanService } from '../loan/loan.service';
import { NjangiService } from '../njangi/njangi.service';
import { DocumentService } from '../document/document.service';
import {
  formatMinorUnits,
  parseMoneyToMinorUnits,
} from '../../common/finance/money.util';

@Injectable()
export class ReportService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly accountingService: AccountingService,
    private readonly loanService: LoanService,
    private readonly njangiService: NjangiService,
    private readonly documentService: DocumentService,
  ) {}

  async getOrganisationDashboard(organisationId: string) {
    const [
      membersList,
      fundsList,
      accountsList,
      loansList,
      txList,
      approvalsList,
      trialBalance,
      cycles,
    ] = await Promise.all([
      this.db
        .select()
        .from(schema.members)
        .where(eq(schema.members.organisationId, organisationId)),
      this.db
        .select()
        .from(schema.funds)
        .where(eq(schema.funds.organisationId, organisationId)),
      this.db
        .select()
        .from(schema.accounts)
        .where(eq(schema.accounts.organisationId, organisationId)),
      this.db
        .select()
        .from(schema.loans)
        .where(eq(schema.loans.organisationId, organisationId)),
      this.db
        .select({
          tx: schema.transactions,
          memberName: schema.users.name,
        })
        .from(schema.transactions)
        .leftJoin(
          schema.members,
          eq(schema.transactions.memberId, schema.members.id),
        )
        .leftJoin(schema.users, eq(schema.members.userId, schema.users.id))
        .where(eq(schema.transactions.organisationId, organisationId))
        .orderBy(desc(schema.transactions.createdAt)),
      this.db
        .select()
        .from(schema.approvalRequests)
        .where(
          and(
            eq(schema.approvalRequests.organisationId, organisationId),
            eq(schema.approvalRequests.status, 'pending'),
          ),
        ),
      this.accountingService.getTrialBalance(organisationId),
      this.njangiService.listCycles(organisationId),
    ]);

    const cashSubTypes = new Set(['cash', 'bank', 'mobile_money']);
    const cashLiquidityFromLedger = trialBalance.accounts
      .filter((a) => cashSubTypes.has(a.subType))
      .reduce((sum, a) => sum + a.netBalance, 0);

    const totalAccountBalancesMinor = accountsList.reduce(
      (sum, a) => sum + parseMoneyToMinorUnits(a.balance),
      0,
    );

    const liquidity =
      cashLiquidityFromLedger > 0
        ? cashLiquidityFromLedger
        : totalAccountBalancesMinor / 100;

    const completedContributionsMinor = txList
      .filter(
        ({ tx }) =>
          tx.status === 'completed' &&
          (tx.type === 'contribution' || tx.type === 'deposit'),
      )
      .reduce((sum, { tx }) => sum + parseMoneyToMinorUnits(tx.amount), 0);

    const statusCounts = {
      pending: loansList.filter((l) =>
        ['pending', 'submitted', 'under_review', 'awaiting_guarantors'].includes(
          l.status,
        ),
      ).length,
      active: loansList.filter((l) =>
        ['approved', 'disbursed', 'active', 'partially_repaid'].includes(l.status),
      ).length,
      completed: loansList.filter((l) =>
        ['repaid', 'fully_repaid'].includes(l.status),
      ).length,
      defaulted: loansList.filter((l) =>
        ['overdue', 'in_default'].includes(l.status),
      ).length,
      rejected: loansList.filter((l) => l.status === 'rejected').length,
    };

    const totalLoanVolume =
      loansList.reduce(
        (sum, l) => sum + parseMoneyToMinorUnits(l.principalAmount),
        0,
      ) / 100;
    const totalLoanOutstanding =
      loansList
        .filter((l) =>
          [
            'disbursed',
            'active',
            'partially_repaid',
            'overdue',
            'in_default',
          ].includes(l.status),
        )
        .reduce(
          (sum, l) => sum + parseMoneyToMinorUnits(l.outstandingBalance),
          0,
        ) / 100;

    const fundStats = fundsList.map((f) => {
      const fAccounts = accountsList.filter((a) => a.fundId === f.id);
      const balanceMinor = fAccounts.reduce(
        (sum, a) => sum + parseMoneyToMinorUnits(a.balance),
        0,
      );
      const contribMinor = txList
        .filter(
          ({ tx }) =>
            tx.fundId === f.id &&
            tx.status === 'completed' &&
            (tx.type === 'contribution' || tx.type === 'deposit'),
        )
        .reduce((sum, { tx }) => sum + parseMoneyToMinorUnits(tx.amount), 0);

      return {
        id: f.id,
        name: f.name,
        type: f.type,
        balance: balanceMinor / 100,
        contributions: contribMinor / 100,
      };
    });

    const recentActivity = txList.slice(0, 10).map(({ tx, memberName }) => ({
      id: tx.id,
      amount: tx.amount,
      type: tx.type,
      status: tx.status,
      channel: tx.channel,
      date: tx.createdAt.toISOString(),
      description: tx.description,
      memberName: memberName || 'Member',
      memberAvatar: null,
    }));

    // Monthly inflow/outflow trend (last 6 buckets)
    const monthlyMap = new Map<
      string,
      { month: string; inflows: number; outflows: number }
    >();
    for (const { tx } of txList) {
      if (tx.status !== 'completed') continue;
      const monthKey = new Date(tx.createdAt).toISOString().slice(0, 7);
      const entry = monthlyMap.get(monthKey) || {
        month: monthKey,
        inflows: 0,
        outflows: 0,
      };
      const val = parseMoneyToMinorUnits(tx.amount) / 100;
      if (
        ['deposit', 'contribution', 'loan_repayment', 'fine', 'fee', 'penalty'].includes(
          tx.type,
        )
      ) {
        entry.inflows += val;
      } else {
        entry.outflows += val;
      }
      monthlyMap.set(monthKey, entry);
    }

    return {
      liquidity,
      loans: {
        totalCount: loansList.length,
        totalVolume: totalLoanVolume,
        totalOutstanding: totalLoanOutstanding,
        statusCounts,
      },
      contributions: completedContributionsMinor / 100,
      members: {
        total: membersList.length,
        active: membersList.filter((m) => m.status === 'active').length,
      },
      recentActivity,
      fundStats,
      pendingApprovalsCount: approvalsList.length,
      njangiCyclesCount: cycles.length,
      cashFlowTrend: Array.from(monthlyMap.values()).sort((a, b) =>
        a.month.localeCompare(b.month),
      ),
    };
  }

  async getMemberDashboard(organisationId: string, memberId: string) {
    const [memberAccounts, memberLoans, memberTxs, obligations] =
      await Promise.all([
        this.db
          .select({
            account: schema.accounts,
            fundName: schema.funds.name,
            fundType: schema.funds.type,
          })
          .from(schema.accounts)
          .innerJoin(schema.funds, eq(schema.accounts.fundId, schema.funds.id))
          .where(
            and(
              eq(schema.accounts.organisationId, organisationId),
              eq(schema.accounts.memberId, memberId),
            ),
          ),
        this.db
          .select()
          .from(schema.loans)
          .where(
            and(
              eq(schema.loans.organisationId, organisationId),
              eq(schema.loans.memberId, memberId),
            ),
          ),
        this.db
          .select()
          .from(schema.transactions)
          .where(
            and(
              eq(schema.transactions.organisationId, organisationId),
              eq(schema.transactions.memberId, memberId),
            ),
          )
          .orderBy(desc(schema.transactions.createdAt)),
        this.db
          .select()
          .from(schema.contributionObligations)
          .where(
            and(
              eq(schema.contributionObligations.organisationId, organisationId),
              eq(schema.contributionObligations.memberId, memberId),
            ),
          ),
      ]);

    const totalBalanceMinor = memberAccounts.reduce(
      (s, a) => s + parseMoneyToMinorUnits(a.account.balance),
      0,
    );

    const contributionsMinor = memberTxs
      .filter(
        (t) =>
          t.status === 'completed' &&
          (t.type === 'contribution' || t.type === 'deposit'),
      )
      .reduce((s, t) => s + parseMoneyToMinorUnits(t.amount), 0);

    const totalPrincipal =
      memberLoans.reduce(
        (s, l) => s + parseMoneyToMinorUnits(l.principalAmount),
        0,
      ) / 100;
    const totalRepaid =
      memberLoans.reduce(
        (s, l) => s + parseMoneyToMinorUnits(l.amountRepaid),
        0,
      ) / 100;
    const totalOutstanding =
      memberLoans
        .filter((l) =>
          ['disbursed', 'active', 'partially_repaid', 'overdue'].includes(
            l.status,
          ),
        )
        .reduce(
          (s, l) => s + parseMoneyToMinorUnits(l.outstandingBalance),
          0,
        ) / 100;

    const monthlyMap = new Map<string, number>();
    for (const tx of memberTxs) {
      if (
        tx.status === 'completed' &&
        (tx.type === 'contribution' || tx.type === 'deposit')
      ) {
        const key = new Date(tx.createdAt).toISOString().slice(0, 7);
        monthlyMap.set(
          key,
          (monthlyMap.get(key) || 0) + parseMoneyToMinorUnits(tx.amount) / 100,
        );
      }
    }
    const monthly = Array.from(monthlyMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, contributions]) => ({ month, contributions }));

    const fundStats = memberAccounts.map((a) => {
      const fundContribsMinor = memberTxs
        .filter(
          (t) =>
            t.fundId === a.account.fundId &&
            t.status === 'completed' &&
            (t.type === 'contribution' || t.type === 'deposit'),
        )
        .reduce((s, t) => s + parseMoneyToMinorUnits(t.amount), 0);

      return {
        id: a.account.id,
        fundId: a.account.fundId,
        name: a.fundName,
        type: a.fundType,
        balance: parseMoneyToMinorUnits(a.account.balance) / 100,
        contributions: fundContribsMinor / 100,
      };
    });

    const recentActivity = memberTxs.slice(0, 10).map((tx) => ({
      id: tx.id,
      amount: tx.amount,
      type: tx.type,
      status: tx.status,
      channel: tx.channel,
      date: tx.createdAt.toISOString(),
      description: tx.description,
      memberName: 'You',
      memberAvatar: null,
    }));

    return {
      liquidity: totalBalanceMinor / 100,
      loans: {
        count: memberLoans.length,
        totalCount: memberLoans.length,
        totalPrincipal,
        totalVolume: totalPrincipal,
        totalRepaid,
        totalOutstanding,
        statusCounts: {
          pending: memberLoans.filter((l) => l.status === 'pending').length,
          active: memberLoans.filter((l) =>
            ['approved', 'disbursed', 'active', 'partially_repaid'].includes(
              l.status,
            ),
          ).length,
          completed: memberLoans.filter((l) =>
            ['repaid', 'fully_repaid'].includes(l.status),
          ).length,
          defaulted: memberLoans.filter((l) => l.status === 'overdue').length,
          rejected: memberLoans.filter((l) => l.status === 'rejected').length,
        },
      },
      contributions: contributionsMinor / 100,
      accounts: {
        totalBalance: totalBalanceMinor / 100,
        detail: memberAccounts.map((a) => ({
          id: a.account.id,
          accountNumber: a.account.accountNumber,
          balance: a.account.balance,
          fundId: a.account.fundId,
          fundName: a.fundName,
          fundType: a.fundType,
        })),
      },
      fundStats,
      recentActivity,
      pendingObligationsCount: obligations.filter(
        (o) =>
          o.status === 'pending' ||
          o.status === 'overdue' ||
          o.status === 'partial',
      ).length,
      charts: {
        monthly,
        monthlyContribution: monthly,
      },
    };
  }

  async getIncomeStatement(organisationId: string) {
    const tb = await this.accountingService.getTrialBalance(organisationId);
    const incomeAccounts = tb.accounts.filter((a) => a.category === 'income');
    const expenseAccounts = tb.accounts.filter((a) => a.category === 'expense');
    const totalIncome = incomeAccounts.reduce((s, a) => s + a.netBalance, 0);
    const totalExpenses = expenseAccounts.reduce((s, a) => s + a.netBalance, 0);

    return {
      generatedAt: new Date().toISOString(),
      incomeAccounts,
      expenseAccounts,
      totalIncome,
      totalExpenses,
      netSurplus: Math.round((totalIncome - totalExpenses) * 100) / 100,
    };
  }

  async getBalanceSheet(organisationId: string) {
    const tb = await this.accountingService.getTrialBalance(organisationId);
    const assets = tb.accounts.filter((a) => a.category === 'asset');
    const liabilities = tb.accounts.filter((a) => a.category === 'liability');
    const equity = tb.accounts.filter((a) => a.category === 'equity');
    const netSurplus =
      tb.accounts
        .filter((a) => a.category === 'income')
        .reduce((s, a) => s + a.netBalance, 0) -
      tb.accounts
        .filter((a) => a.category === 'expense')
        .reduce((s, a) => s + a.netBalance, 0);

    const totalAssets = assets.reduce((s, a) => s + a.netBalance, 0);
    const totalLiabilities = liabilities.reduce((s, a) => s + a.netBalance, 0);
    const totalEquity = equity.reduce((s, a) => s + a.netBalance, 0) + netSurplus;

    return {
      generatedAt: new Date().toISOString(),
      assets,
      liabilities,
      equity,
      currentSurplus: Math.round(netSurplus * 100) / 100,
      totalAssets: Math.round(totalAssets * 100) / 100,
      totalLiabilities: Math.round(totalLiabilities * 100) / 100,
      totalEquity: Math.round(totalEquity * 100) / 100,
      balances:
        Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 0.05,
    };
  }

  async getCashFlowStatement(organisationId: string) {
    const txList = await this.db
      .select()
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.organisationId, organisationId),
          eq(schema.transactions.status, 'completed'),
        ),
      );

    let depositsAndContributionsMinor = 0;
    let loanRepaymentsMinor = 0;
    let withdrawalsAndPayoutsMinor = 0;
    let loanDisbursementsMinor = 0;
    let feesAndPenaltiesMinor = 0;

    for (const tx of txList) {
      const amt = parseMoneyToMinorUnits(tx.amount);
      if (tx.type === 'deposit' || tx.type === 'contribution') {
        depositsAndContributionsMinor += amt;
      } else if (tx.type === 'loan_repayment') {
        loanRepaymentsMinor += amt;
      } else if (
        tx.type === 'withdrawal' ||
        tx.type === 'payout' ||
        tx.type === 'benefit'
      ) {
        withdrawalsAndPayoutsMinor += amt;
      } else if (tx.type === 'loan_disbursement') {
        loanDisbursementsMinor += amt;
      } else if (
        tx.type === 'fee' ||
        tx.type === 'fine' ||
        tx.type === 'penalty'
      ) {
        feesAndPenaltiesMinor += amt;
      }
    }

    const totalInflows =
      depositsAndContributionsMinor + loanRepaymentsMinor + feesAndPenaltiesMinor;
    const totalOutflows = withdrawalsAndPayoutsMinor + loanDisbursementsMinor;

    return {
      generatedAt: new Date().toISOString(),
      depositsAndContributions: formatMinorUnits(depositsAndContributionsMinor),
      loanRepayments: formatMinorUnits(loanRepaymentsMinor),
      feesAndPenalties: formatMinorUnits(feesAndPenaltiesMinor),
      totalInflows: formatMinorUnits(totalInflows),
      withdrawalsAndPayouts: formatMinorUnits(withdrawalsAndPayoutsMinor),
      loanDisbursements: formatMinorUnits(loanDisbursementsMinor),
      totalOutflows: formatMinorUnits(totalOutflows),
      netCashFlow: formatMinorUnits(totalInflows - totalOutflows),
    };
  }

  async getSavingsReport(organisationId: string) {
    const accounts = await this.db
      .select({
        account: schema.accounts,
        fundName: schema.funds.name,
        fundType: schema.funds.type,
        memberName: schema.users.name,
      })
      .from(schema.accounts)
      .innerJoin(schema.funds, eq(schema.accounts.fundId, schema.funds.id))
      .innerJoin(schema.members, eq(schema.accounts.memberId, schema.members.id))
      .innerJoin(schema.users, eq(schema.members.userId, schema.users.id))
      .where(eq(schema.accounts.organisationId, organisationId));

    const totalSavingsMinor = accounts.reduce(
      (s, a) => s + parseMoneyToMinorUnits(a.account.balance),
      0,
    );
    const totalInterestMinor = accounts.reduce(
      (s, a) => s + parseMoneyToMinorUnits(a.account.interestEarned),
      0,
    );

    return {
      totalAccounts: accounts.length,
      totalSavingsBalance: formatMinorUnits(totalSavingsMinor),
      totalInterestEarned: formatMinorUnits(totalInterestMinor),
      accounts: accounts.map((a) => ({
        id: a.account.id,
        accountNumber: a.account.accountNumber,
        memberName: a.memberName,
        fundName: a.fundName,
        fundType: a.fundType,
        balance: a.account.balance,
        interestEarned: a.account.interestEarned,
        status: a.account.status,
      })),
    };
  }

  async generateReportRecord(
    organisationId: string,
    payload: { type?: string },
    actor: any,
  ) {
    const type = (payload?.type || 'transaction') as string;
    const summaryData =
      type === 'loan'
        ? await this.loanService.getMonitoring(organisationId)
        : await this.getIncomeStatement(organisationId);

    const [reportRow] = await this.db
      .insert(schema.reports)
      .values({
        organisationId,
        title: `Financial Report (${type})`,
        data: summaryData as any,
      })
      .returning();

    await this.documentService.issueDocument({
      organisationId,
      documentType: 'financial_report',
      entityType: 'report',
      entityId: null,
      title: `Financial Report (${type})`,
      payload: { reportId: reportRow.id, ...summaryData } as any,
      issuedBy: actor?.userId || actor?.sub,
    });

    return {
      id: String(reportRow.id),
      url: `/api/v1/reports/export/${type}`,
      status: 'completed' as const,
      data: summaryData,
    };
  }

  async exportReportCsv(organisationId: string, reportType: string) {
    if (reportType === 'trial-balance') {
      const tb = await this.accountingService.getTrialBalance(organisationId);
      const header = 'Code,Account,Category,DebitTotal,CreditTotal,NetBalance';
      const rows = tb.accounts.map(
        (a) =>
          `${a.code},"${a.name}",${a.category},${a.totalDebit},${a.totalCredit},${a.netBalance}`,
      );
      return [header, ...rows].join('\n');
    }

    const savings = await this.getSavingsReport(organisationId);
    const header = 'AccountNumber,Member,Fund,Type,Balance,InterestEarned,Status';
    const rows = savings.accounts.map(
      (a) =>
        `${a.accountNumber},"${a.memberName}","${a.fundName}",${a.fundType},${a.balance},${a.interestEarned},${a.status}`,
    );
    return [header, ...rows].join('\n');
  }
}
