import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'crypto';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, desc, eq } from 'drizzle-orm';
import { DRIZZLE_PROVIDER } from '../../core/db/database.module';
import * as schema from '../../core/db/schemas';
import { generateUniqueReference } from '../../common/finance/money.util';

@Injectable()
export class DocumentService {
  constructor(
    @Inject(DRIZZLE_PROVIDER)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  computeVerificationHash(
    organisationId: string,
    documentNumber: string,
    payload: Record<string, unknown>,
  ): string {
    return createHash('sha256')
      .update(
        JSON.stringify({
          organisationId,
          documentNumber,
          payload,
        }),
      )
      .digest('hex');
  }

  async issueDocument(
    params: {
      organisationId: string;
      documentType:
        | 'transaction_receipt'
        | 'deposit_slip'
        | 'withdrawal_receipt'
        | 'loan_agreement'
        | 'repayment_receipt'
        | 'member_statement'
        | 'financial_report';
      entityType: 'transaction' | 'loan' | 'member' | 'report';
      entityId?: string | null;
      memberId?: string | null;
      title: string;
      amount?: string | null;
      currency?: string;
      payload: Record<string, unknown>;
      issuedBy?: string | null;
      isDemo?: boolean;
    },
    tx?: NodePgDatabase<typeof schema>,
  ) {
    const executor = tx || this.db;
    const documentNumber = generateUniqueReference('DOC');
    const verificationHash = this.computeVerificationHash(
      params.organisationId,
      documentNumber,
      params.payload,
    );

    const [doc] = await executor
      .insert(schema.documentRecords)
      .values({
        organisationId: params.organisationId,
        documentNumber,
        documentType: params.documentType,
        entityType: params.entityType,
        entityId: params.entityId || null,
        memberId: params.memberId || null,
        title: params.title,
        amount: params.amount || null,
        currency: params.currency || 'XAF',
        verificationHash,
        payload: params.payload,
        issuedBy: params.issuedBy || null,
        isDemo: Boolean(params.isDemo),
      })
      .returning();

    return doc;
  }

  async list(
    organisationId: string,
    filters?: {
      memberId?: string;
      documentType?: string;
      entityType?: string;
      entityId?: string;
    },
  ) {
    const whereClauses = [
      eq(schema.documentRecords.organisationId, organisationId),
    ];
    if (filters?.memberId) {
      whereClauses.push(eq(schema.documentRecords.memberId, filters.memberId));
    }
    if (filters?.documentType) {
      whereClauses.push(
        eq(schema.documentRecords.documentType, filters.documentType),
      );
    }
    if (filters?.entityType) {
      whereClauses.push(
        eq(schema.documentRecords.entityType, filters.entityType),
      );
    }
    if (filters?.entityId) {
      whereClauses.push(eq(schema.documentRecords.entityId, filters.entityId));
    }

    return this.db
      .select()
      .from(schema.documentRecords)
      .where(and(...whereClauses))
      .orderBy(desc(schema.documentRecords.createdAt))
      .limit(100);
  }

  async findById(organisationId: string, id: string) {
    const [doc] = await this.db
      .select()
      .from(schema.documentRecords)
      .where(
        and(
          eq(schema.documentRecords.id, id),
          eq(schema.documentRecords.organisationId, organisationId),
        ),
      )
      .limit(1);

    if (!doc) throw new NotFoundException('Document record not found');
    return doc;
  }

  async verifyByNumber(organisationId: string, documentNumber: string) {
    const [doc] = await this.db
      .select()
      .from(schema.documentRecords)
      .where(
        and(
          eq(schema.documentRecords.organisationId, organisationId),
          eq(schema.documentRecords.documentNumber, documentNumber),
        ),
      )
      .limit(1);

    if (!doc) throw new NotFoundException('Document record not found');
    const expected = this.computeVerificationHash(
      doc.organisationId,
      doc.documentNumber,
      doc.payload,
    );
    return {
      document: doc,
      verified: expected === doc.verificationHash,
    };
  }
}
