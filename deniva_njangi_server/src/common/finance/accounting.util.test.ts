import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTrialBalance,
  validateBalancedJournalLines,
} from './accounting.util';

test('validateBalancedJournalLines enforces debits === credits', () => {
  const valid = validateBalancedJournalLines([
    { accountId: 'cash', debit: '10000.00' },
    { accountId: 'savings', credit: '10000.00' },
  ]);
  assert.equal(valid.totalDebit, '10000.00');
  assert.equal(valid.totalCredit, '10000.00');

  assert.throws(() =>
    validateBalancedJournalLines([
      { accountId: 'cash', debit: '10000.00' },
      { accountId: 'savings', credit: '9500.00' },
    ]),
  );
});

test('computeTrialBalance balances across assets, liabilities, income', () => {
  const coa = [
    {
      id: 'cash',
      code: '1010',
      name: 'Cash',
      category: 'asset' as const,
      subType: 'cash',
      normalBalance: 'debit',
    },
    {
      id: 'savings',
      code: '2010',
      name: 'Member Savings',
      category: 'liability' as const,
      subType: 'member_savings',
      normalBalance: 'credit',
    },
    {
      id: 'interest',
      code: '4010',
      name: 'Loan Interest Income',
      category: 'income' as const,
      subType: 'interest_income',
      normalBalance: 'credit',
    },
  ];
  const tb = computeTrialBalance(coa, [
    { accountId: 'cash', debit: '50000', credit: '0' },
    { accountId: 'savings', debit: '0', credit: '45000' },
    { accountId: 'interest', debit: '0', credit: '5000' },
  ]);

  assert.equal(tb.isBalanced, true);
  assert.equal(tb.totalDebits, 50000);
  assert.equal(tb.totalCredits, 50000);
  assert.equal(tb.accounts.find((a) => a.accountId === 'cash')?.netBalance, 50000);
  assert.equal(tb.accounts.find((a) => a.accountId === 'interest')?.netBalance, 5000);
});
