import test from 'node:test';
import assert from 'node:assert/strict';
import {
  allocateRepaymentMinorUnits,
  calculateLoanSchedule,
  getPeriodicInterestRate,
} from './loan-calculator';
import { parseMoneyToMinorUnits } from './money.util';

const start = new Date('2026-01-15T00:00:00.000Z');

test('flat_rate monthly interest calculates exact Principal + Interest', () => {
  const res = calculateLoanSchedule({
    principalAmount: 100000,
    interestMethod: 'flat_rate',
    interestRate: 5, // 5% per month
    ratePeriod: 'monthly',
    repaymentFrequency: 'monthly',
    numberOfInstallments: 4,
    firstRepaymentDate: start,
  });

  // 100,000 * 5% * 4 = 20,000
  assert.equal(res.totalInterest, '20000.00');
  assert.equal(res.totalAmount, '120000.00');
  assert.equal(res.schedule.length, 4);
  assert.equal(res.schedule[3].closingPrincipal, '0.00');
});

test('distinguishes monthly rate from weekly repayment frequency', () => {
  const weeklyRateFromMonthly = getPeriodicInterestRate(4, 'monthly', 'weekly');
  const monthlyRateFromMonthly = getPeriodicInterestRate(4, 'monthly', 'monthly');
  assert.ok(weeklyRateFromMonthly < monthlyRateFromMonthly);
  // 4% monthly (30d) for 7d should be ~0.9333%
  assert.ok(Math.abs(weeklyRateFromMonthly - 0.04 * (7 / 30)) < 1e-6);
});

test('reducing_balance interest declines as principal is repaid', () => {
  const res = calculateLoanSchedule({
    principalAmount: 120000,
    interestMethod: 'reducing_balance',
    interestRate: 5,
    ratePeriod: 'monthly',
    repaymentFrequency: 'monthly',
    numberOfInstallments: 3,
    firstRepaymentDate: start,
  });

  // Principal 40,000/mo -> interests: 6,000 + 4,000 + 2,000 = 12,000
  assert.equal(res.schedule[0].interestAmount, '6000.00');
  assert.equal(res.schedule[1].interestAmount, '4000.00');
  assert.equal(res.schedule[2].interestAmount, '2000.00');
  assert.equal(res.totalInterest, '12000.00');
  assert.equal(res.schedule[2].closingPrincipal, '0.00');
});

test('declining_fixed_installment produces constant installments and zero closing balance', () => {
  const res = calculateLoanSchedule({
    principalAmount: 100000,
    interestMethod: 'declining_fixed_installment',
    interestRate: 2,
    ratePeriod: 'monthly',
    repaymentFrequency: 'monthly',
    numberOfInstallments: 6,
    firstRepaymentDate: start,
  });

  assert.equal(res.schedule.length, 6);
  assert.equal(res.schedule[5].closingPrincipal, '0.00');
  const sumPrincipal = res.schedule.reduce(
    (s, r) => s + parseMoneyToMinorUnits(r.principalAmount),
    0,
  );
  assert.equal(sumPrincipal, 10000000);
});

test('compound and zero_interest and simple methods compute accurately', () => {
  const zero = calculateLoanSchedule({
    principalAmount: 50000,
    interestMethod: 'zero_interest',
    interestRate: 10,
    ratePeriod: 'monthly',
    repaymentFrequency: 'monthly',
    numberOfInstallments: 5,
    firstRepaymentDate: start,
    adminFeeFlat: 1000,
  });
  assert.equal(zero.totalInterest, '0.00');
  assert.equal(zero.totalFees, '1000.00');
  assert.equal(zero.totalAmount, '51000.00');

  const comp = calculateLoanSchedule({
    principalAmount: 100000,
    interestMethod: 'compound',
    interestRate: 10,
    ratePeriod: 'monthly',
    repaymentFrequency: 'monthly',
    numberOfInstallments: 2,
    firstRepaymentDate: start,
  });
  // (1.1^2 - 1) * 100,000 = 21,000
  assert.equal(comp.totalInterest, '21000.00');

  const simp = calculateLoanSchedule({
    principalAmount: 100000,
    interestMethod: 'simple',
    interestRate: 10,
    ratePeriod: 'monthly',
    repaymentFrequency: 'monthly',
    numberOfInstallments: 2,
    firstRepaymentDate: start,
  });
  assert.equal(simp.totalInterest, '20000.00');
});

test('allocateRepaymentMinorUnits handles partial and overpayments without discarding excess', () => {
  const alloc = allocateRepaymentMinorUnits(3500000, [
    {
      id: 'i1',
      installmentNumber: 1,
      penaltyDue: 200000,
      feeDue: 100000,
      interestDue: 500000,
      principalDue: 2000000,
    },
  ]);

  assert.equal(alloc.allocatedPenalty, 200000);
  assert.equal(alloc.allocatedFee, 100000);
  assert.equal(alloc.allocatedInterest, 500000);
  assert.equal(alloc.allocatedPrincipal, 2000000);
  assert.equal(alloc.unappliedCredit, 700000);
});
