import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, desc, eq } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import { SavingsService } from '../savings/savings.service';
import { LoanService } from '../loan/loan.service';
import { ActivityService } from '../activity/activity.service';
import { NotificationService } from '../notification/notification.service';

@Injectable()
export class ApprovalService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
    private readonly savingsService: SavingsService,
    private readonly loanService: LoanService,
    private readonly activityService: ActivityService,
    private readonly notificationService: NotificationService,
  ) {}

  async list(organisationId: string, status?: string) {
    const filters = [eq(schema.approvalRequests.organisationId, organisationId)];
    if (status) {
      filters.push(eq(schema.approvalRequests.status, status));
    }

    const rows = await this.db
      .select({
        request: schema.approvalRequests,
        requesterName: schema.users.name,
        requesterEmail: schema.users.email,
      })
      .from(schema.approvalRequests)
      .leftJoin(
        schema.users,
        eq(schema.approvalRequests.requestedByUserId, schema.users.id),
      )
      .where(and(...filters))
      .orderBy(desc(schema.approvalRequests.createdAt));

    return rows.map((r) => ({
      ...r.request,
      requesterName: r.requesterName || 'System',
      requesterEmail: r.requesterEmail || null,
    }));
  }

  async review(
    organisationId: string,
    id: string,
    decision: 'approved' | 'rejected',
    notes: string | undefined,
    actor: any,
  ) {
    const [request] = await this.db
      .select()
      .from(schema.approvalRequests)
      .where(
        and(
          eq(schema.approvalRequests.id, id),
          eq(schema.approvalRequests.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!request) throw new NotFoundException('Approval request not found');
    if (request.status !== 'pending') {
      throw new BadRequestException(
        `Approval request has already been ${request.status}`,
      );
    }

    const [org] = await this.db
      .select()
      .from(schema.organisations)
      .where(eq(schema.organisations.id, organisationId))
      .limit(1);

    const selfApprovalAllowed = Boolean(
      (org?.settings as any)?.policies?.selfApprovalAllowed ?? false,
    );
    const actorUserId = actor?.userId || actor?.sub;
    if (
      !selfApprovalAllowed &&
      request.requestedByUserId &&
      actorUserId &&
      request.requestedByUserId === actorUserId
    ) {
      throw new ForbiddenException(
        'Maker-checker policy forbids self-approval of your own request',
      );
    }

    return this.db.transaction(async (tx) => {
      if (decision === 'approved') {
        if (request.requestType === 'withdrawal') {
          const payload = (request.payload || {}) as any;
          if (payload.accountId && request.requestedByMemberId) {
            await this.savingsService.executeWithdrawalSettlement(
              organisationId,
              {
                existingTransactionId: payload.transactionId || request.entityId,
                accountId: payload.accountId,
                memberId: request.requestedByMemberId,
                fundId: payload.fundId,
                amountStr: String(request.amount || '0'),
                channel: payload.channel || 'physical_cash',
                description: notes || request.notes || 'Approved withdrawal',
              },
              actor,
              tx as any,
            );
          }
        } else if (request.requestType === 'loan') {
          await this.loanService.approve(
            organisationId,
            request.entityId,
            { notes },
            actor,
          );
        } else if (request.requestType === 'transaction') {
          await tx
            .update(schema.transactions)
            .set({
              status: 'completed',
              approvedBy: actorUserId || null,
              approvedAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(schema.transactions.id, request.entityId));
        }
      } else {
        if (
          request.requestType === 'withdrawal' ||
          request.requestType === 'transaction'
        ) {
          const txId =
            (request.payload as any)?.transactionId || request.entityId;
          await tx
            .update(schema.transactions)
            .set({
              status: 'cancelled',
              updatedAt: new Date(),
            })
            .where(eq(schema.transactions.id, txId));
        } else if (request.requestType === 'loan') {
          await this.loanService.reject(
            organisationId,
            request.entityId,
            { rejectionReason: notes || 'Rejected by approver' },
            actor,
          );
        }
      }

      const [updated] = await tx
        .update(schema.approvalRequests)
        .set({
          status: decision,
          reviewedByUserId: actorUserId || null,
          reviewedAt: new Date(),
          notes: notes || request.notes,
          updatedAt: new Date(),
        })
        .where(eq(schema.approvalRequests.id, request.id))
        .returning();

      await this.activityService.record(
        {
          organisationId,
          actorUserId,
          actorName: actor?.name || 'Approver',
          eventType: `approval.${decision}`,
          entityType: 'approval_request',
          entityId: request.id,
          summary: `${decision === 'approved' ? 'Approved' : 'Rejected'} ${request.requestType} request (${request.amount || ''})`,
          isDemo: request.isDemo,
        },
        tx as any,
      );

      if (request.requestedByUserId) {
        await this.notificationService.create({
          userId: request.requestedByUserId,
          organisationId,
          title: `Request ${decision === 'approved' ? 'Approved' : 'Rejected'}`,
          message: `Your ${request.requestType} request has been ${decision}.${notes ? ` Note: ${notes}` : ''}`,
          type: 'system',
        });
      }

      return updated;
    });
  }
}
