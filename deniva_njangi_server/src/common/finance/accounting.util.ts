import { formatMinorUnits, parseMoneyToMinorUnits } from './money.util';

export const DEFAULT_COA_TEMPLATES = [
  { code: '1010', name: 'Cash on Hand', category: 'asset', subType: 'cash', normalBalance: 'debit' },
  { code: '1020', name: 'Bank Accounts', category: 'asset', subType: 'bank', normalBalance: 'debit' },
  { code: '1030', name: 'Mobile Money Balances', category: 'asset', subType: 'mobile_money', normalBalance: 'debit' },
  { code: '1110', name: 'Member Receivables', category: 'asset', subType: 'member_receivables', normalBalance: 'debit' },
  { code: '1210', name: 'Loan Principal Receivable', category: 'asset', subType: 'loan_principal_receivable', normalBalance: 'debit' },
  { code: '1220', name: 'Interest Receivable', category: 'asset', subType: 'interest_receivable', normalBalance: 'debit' },
  { code: '2010', name: 'Member Savings', category: 'liability', subType: 'member_savings', normalBalance: 'credit' },
  { code: '2020', name: 'Njangi Contribution Obligations', category: 'liability', subType: 'njangi_obligations', normalBalance: 'credit' },
  { code: '2030', name: 'Payable Beneficiary Funds', category: 'liability', subType: 'njangi_payable', normalBalance: 'credit' },
  { code: '2040', name: 'Unallocated Member Deposits', category: 'liability', subType: 'unallocated_deposits', normalBalance: 'credit' },
  { code: '3010', name: 'Organization Capital', category: 'equity', subType: 'capital', normalBalance: 'credit' },
  { code: '3020', name: 'Retained Surplus', category: 'equity', subType: 'retained_surplus', normalBalance: 'credit' },
  { code: '3030', name: 'Accumulated Reserves', category: 'equity', subType: 'reserves', normalBalance: 'credit' },
  { code: '4010', name: 'Loan Interest Income', category: 'income', subType: 'interest_income', normalBalance: 'credit' },
  { code: '4020', name: 'Administrative Fees', category: 'income', subType: 'admin_fees', normalBalance: 'credit' },
  { code: '4030', name: 'Membership Fees', category: 'income', subType: 'membership_fees', normalBalance: 'credit' },
  { code: '4040', name: 'Late Payment Penalties', category: 'income', subType: 'penalties', normalBalance: 'credit' },
  { code: '4090', name: 'Other Income', category: 'income', subType: 'other_income', normalBalance: 'credit' },
  { code: '5010', name: 'Operating Expenses', category: 'expense', subType: 'operating_expenses', normalBalance: 'debit' },
  { code: '5020', name: 'Bank Charges', category: 'expense', subType: 'bank_charges', normalBalance: 'debit' },
  { code: '5030', name: 'Mobile Money Charges', category: 'expense', subType: 'momo_charges', normalBalance: 'debit' },
  { code: '5040', name: 'Loan Impairment Expenses', category: 'expense', subType: 'loan_impairment', normalBalance: 'debit' },
] as const;

export interface JournalLineInput {
  accountId: string;
  debit?: string | number;
  credit?: string | number;
  memberId?: string | null;
  fundId?: string | null;
  description?: string;
}

export interface BalancedJournalValidation {
  totalDebitMinor: number;
  totalCreditMinor: number;
  totalDebit: string;
  totalCredit: string;
  normalizedLines: Array<{
    accountId: string;
    debitMinor: number;
    creditMinor: number;
    debit: string;
    credit: string;
    memberId?: string | null;
    fundId?: string | null;
    description?: string;
  }>;
}

export function validateBalancedJournalLines(
  lines: JournalLineInput[],
): BalancedJournalValidation {
  if (!Array.isArray(lines) || lines.length < 2) {
    throw new Error('A journal entry must contain at least 2 lines');
  }

  let totalDebitMinor = 0;
  let totalCreditMinor = 0;
  const normalizedLines: BalancedJournalValidation['normalizedLines'] = [];

  for (const line of lines) {
    const debitMinor = parseMoneyToMinorUnits(line.debit ?? 0);
    const creditMinor = parseMoneyToMinorUnits(line.credit ?? 0);

    if (debitMinor < 0 || creditMinor < 0) {
      throw new Error('Journal line debit and credit amounts cannot be negative');
    }
    if (debitMinor === 0 && creditMinor === 0) {
      throw new Error('Journal line must have a non-zero debit or credit');
    }
    if (debitMinor > 0 && creditMinor > 0) {
      throw new Error('A single journal line cannot have both debit and credit');
    }

    totalDebitMinor += debitMinor;
    totalCreditMinor += creditMinor;

    normalizedLines.push({
      accountId: line.accountId,
      debitMinor,
      creditMinor,
      debit: formatMinorUnits(debitMinor),
      credit: formatMinorUnits(creditMinor),
      memberId: line.memberId,
      fundId: line.fundId,
      description: line.description,
    });
  }

  if (totalDebitMinor === 0 || totalDebitMinor !== totalCreditMinor) {
    throw new Error(
      `Journal entry is out of balance: debits (${formatMinorUnits(totalDebitMinor)}) !== credits (${formatMinorUnits(totalCreditMinor)})`,
    );
  }

  return {
    totalDebitMinor,
    totalCreditMinor,
    totalDebit: formatMinorUnits(totalDebitMinor),
    totalCredit: formatMinorUnits(totalCreditMinor),
    normalizedLines,
  };
}

export interface TrialBalanceAccountInput {
  id: string;
  code: string;
  name: string;
  category: 'asset' | 'liability' | 'equity' | 'income' | 'expense';
  subType: string;
  normalBalance: string;
}

export interface TrialBalanceLineInput {
  accountId: string;
  debit: string | number;
  credit: string | number;
}

export function computeTrialBalance(
  coaAccounts: TrialBalanceAccountInput[],
  lines: TrialBalanceLineInput[],
) {
  const agg = new Map<string, { debitMinor: number; creditMinor: number }>();
  for (const acc of coaAccounts) {
    agg.set(acc.id, { debitMinor: 0, creditMinor: 0 });
  }

  for (const line of lines) {
    const entry = agg.get(line.accountId) || { debitMinor: 0, creditMinor: 0 };
    entry.debitMinor += parseMoneyToMinorUnits(line.debit);
    entry.creditMinor += parseMoneyToMinorUnits(line.credit);
    agg.set(line.accountId, entry);
  }

  let grandDebitMinor = 0;
  let grandCreditMinor = 0;

  const rows = coaAccounts.map((acc) => {
    const sums = agg.get(acc.id) || { debitMinor: 0, creditMinor: 0 };
    grandDebitMinor += sums.debitMinor;
    grandCreditMinor += sums.creditMinor;

    const netMinor =
      acc.normalBalance === 'debit'
        ? sums.debitMinor - sums.creditMinor
        : sums.creditMinor - sums.debitMinor;

    return {
      accountId: acc.id,
      code: acc.code,
      name: acc.name,
      category: acc.category,
      subType: acc.subType,
      normalBalance: acc.normalBalance,
      totalDebit: Number(formatMinorUnits(sums.debitMinor)),
      totalCredit: Number(formatMinorUnits(sums.creditMinor)),
      netBalance: Number(formatMinorUnits(netMinor)),
    };
  });

  return {
    accounts: rows,
    totalDebits: Number(formatMinorUnits(grandDebitMinor)),
    totalCredits: Number(formatMinorUnits(grandCreditMinor)),
    isBalanced: grandDebitMinor === grandCreditMinor,
  };
}
