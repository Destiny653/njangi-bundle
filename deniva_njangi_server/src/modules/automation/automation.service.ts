import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, desc, eq, inArray, lt } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import { ActivityService } from '../activity/activity.service';
import { NotificationService } from '../notification/notification.service';
import {
  formatMinorUnits,
  generateUniqueReference,
  parseMoneyToMinorUnits,
} from '../../common/finance/money.util';

@Injectable()
export class AutomationService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly activityService: ActivityService,
    private readonly notificationService: NotificationService,
  ) {}

  async listJobRuns(organisationId?: string) {
    return this.db
      .select()
      .from(schema.backgroundJobRuns)
      .where(
        organisationId
          ? eq(schema.backgroundJobRuns.organisationId, organisationId)
          : undefined,
      )
      .orderBy(desc(schema.backgroundJobRuns.startedAt))
      .limit(50);
  }

  async runDueChecks(organisationId: string, force = false) {
    const todayKey = new Date().toISOString().slice(0, 10);
    const idempotencyKey = force
      ? `manual:${organisationId}:${Date.now()}`
      : `daily_checks:${organisationId}:${todayKey}`;

    const [existing] = await this.db
      .select()
      .from(schema.backgroundJobRuns)
      .where(eq(schema.backgroundJobRuns.idempotencyKey, idempotencyKey))
      .limit(1);

    if (existing) {
      return { skipped: true, reason: 'Already executed for period', run: existing };
    }

    const [run] = await this.db
      .insert(schema.backgroundJobRuns)
      .values({
        jobName: 'overdue_penalties_and_reminders',
        idempotencyKey,
        organisationId,
        status: 'running',
      })
      .returning();

    try {
      const now = new Date();
      let overdueInstallmentsMarked = 0;
      let overdueObligationsMarked = 0;
      let remindersSent = 0;

      // 1. Mark overdue loan installments & loans
      const dueSchedules = await this.db
        .select()
        .from(schema.loanRepaymentSchedules)
        .where(
          and(
            eq(schema.loanRepaymentSchedules.organisationId, organisationId),
            inArray(schema.loanRepaymentSchedules.status, [
              'pending',
              'due',
              'upcoming',
              'partially_paid',
            ]),
            lt(schema.loanRepaymentSchedules.dueDate, now),
          ),
        );

      const touchedLoans = new Set<string>();
      for (const sched of dueSchedules) {
        const [loan] = await this.db
          .select()
          .from(schema.loans)
          .where(eq(schema.loans.id, sched.loanId))
          .limit(1);
        if (!loan || loan.status === 'repaid' || loan.status === 'fully_repaid') {
          continue;
        }
        const graceMs = (loan.gracePeriodDays || 3) * 86400000;
        if (now.getTime() - new Date(sched.dueDate).getTime() <= graceMs) {
          continue;
        }

        const outMinor = parseMoneyToMinorUnits(sched.outstandingAmount);
        const existingPen = parseMoneyToMinorUnits(sched.penaltyAmount);
        const penaltyPercent = Number(loan.latePenaltyPercent || 0);
        const addedPenalty =
          existingPen === 0 && penaltyPercent > 0
            ? Math.round((outMinor * penaltyPercent) / 100)
            : 0;

        await this.db
          .update(schema.loanRepaymentSchedules)
          .set({
            status: 'overdue',
            penaltyAmount: formatMinorUnits(existingPen + addedPenalty),
            outstandingAmount: formatMinorUnits(outMinor + addedPenalty),
            updatedAt: now,
          })
          .where(eq(schema.loanRepaymentSchedules.id, sched.id));

        if (addedPenalty > 0) {
          await this.db
            .update(schema.loans)
            .set({
              status: 'overdue',
              outstandingPenalties: formatMinorUnits(
                parseMoneyToMinorUnits(loan.outstandingPenalties) + addedPenalty,
              ),
              outstandingBalance: formatMinorUnits(
                parseMoneyToMinorUnits(loan.outstandingBalance) + addedPenalty,
              ),
              updatedAt: now,
            })
            .where(eq(schema.loans.id, loan.id));
        } else if (loan.status !== 'overdue') {
          await this.db
            .update(schema.loans)
            .set({ status: 'overdue', updatedAt: now })
            .where(eq(schema.loans.id, loan.id));
        }

        touchedLoans.add(loan.id);
        overdueInstallmentsMarked++;
      }

      // Notify borrowers with overdue loans
      for (const loanId of touchedLoans) {
        const [loan] = await this.db
          .select()
          .from(schema.loans)
          .where(eq(schema.loans.id, loanId))
          .limit(1);
        if (loan) {
          const [member] = await this.db
            .select()
            .from(schema.members)
            .where(eq(schema.members.id, loan.memberId))
            .limit(1);
          if (member) {
            await this.notificationService.create({
              userId: member.userId,
              organisationId,
              title: 'Overdue Loan Installment Reminder',
              message: `Loan ${loan.loanNumber} has an overdue installment. Outstanding balance: ${loan.outstandingBalance} ${loan.currency}.`,
              type: 'warning',
            });
            remindersSent++;
          }
        }
      }

      // 2. Mark overdue Njangi obligations
      const dueObls = await this.db
        .select()
        .from(schema.contributionObligations)
        .where(
          and(
            eq(schema.contributionObligations.organisationId, organisationId),
            inArray(schema.contributionObligations.status, ['pending', 'partial']),
            lt(schema.contributionObligations.dueDate, now),
          ),
        );

      for (const ob of dueObls) {
        await this.db
          .update(schema.contributionObligations)
          .set({ status: 'overdue', updatedAt: now })
          .where(eq(schema.contributionObligations.id, ob.id));
        overdueObligationsMarked++;
      }

      const [completed] = await this.db
        .update(schema.backgroundJobRuns)
        .set({
          status: 'completed',
          recordsProcessed:
            overdueInstallmentsMarked + overdueObligationsMarked + remindersSent,
          details: {
            overdueInstallmentsMarked,
            overdueObligationsMarked,
            remindersSent,
            reference: generateUniqueReference('JOB'),
          },
          finishedAt: new Date(),
        })
        .where(eq(schema.backgroundJobRuns.id, run.id))
        .returning();

      await this.activityService.record({
        organisationId,
        actorName: 'Automation Engine',
        eventType: 'automation.checks_completed',
        entityType: 'job',
        entityId: run.id,
        summary: `Automation run processed ${overdueInstallmentsMarked} overdue loan installments and ${overdueObligationsMarked} overdue contributions`,
      });

      return { skipped: false, run: completed };
    } catch (err: any) {
      await this.db
        .update(schema.backgroundJobRuns)
        .set({
          status: 'failed',
          errorMessage: err?.message || 'Automation job failed',
          finishedAt: new Date(),
        })
        .where(eq(schema.backgroundJobRuns.id, run.id));
      throw err;
    }
  }
}
