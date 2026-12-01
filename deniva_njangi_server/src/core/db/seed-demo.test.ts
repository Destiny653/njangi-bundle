import test from 'node:test';
import assert from 'node:assert/strict';
import { getDemoSeedBlueprint } from './seed-demo';
import { calculateLoanSchedule } from '../../common/finance/loan-calculator';
import { validateBalancedJournalLines } from '../../common/finance/accounting.util';

test('demo seed blueprint defines platform admin, 4 plans, and 3 organisations with >= 8 members each', () => {
  const blueprint = getDemoSeedBlueprint();

  assert.equal(blueprint.platformAdmin.email, 'platform.admin@aflofi.demo');
  assert.equal(blueprint.plans.length, 4);
  assert.equal(blueprint.organisations.length, 3);

  const slugs = blueprint.organisations.map((o) => o.slug);
  assert.deepEqual(slugs, [
    'unity-njangi',
    'progress-savings',
    'vision-cooperative',
  ]);

  for (const org of blueprint.organisations) {
    assert.ok(org.members.length >= 8, `${org.slug} must have at least 8 members`);
    assert.equal(org.members[0].role, 'admin');
    assert.ok(org.members.some((m) => m.role === 'treasurer'));
    assert.ok(org.members.some((m) => m.role === 'member'));
  }

  assert.equal(blueprint.organisations[0].members[0].email, 'admin@unity-njangi.demo');
  assert.equal(blueprint.organisations[0].members[2].email, 'member1@unity-njangi.demo');
});

test('all three seeded loan configurations produce valid balanced amortization schedules', () => {
  const blueprint = getDemoSeedBlueprint();
  for (const org of blueprint.organisations) {
    const schedule = calculateLoanSchedule({
      principalAmount: 100000,
      interestMethod: org.loanConfig.interestMethod,
      interestRate: org.loanConfig.interestRate,
      ratePeriod: org.loanConfig.ratePeriod,
      repaymentFrequency: org.loanConfig.repaymentFrequency,
      numberOfInstallments: 4,
      firstRepaymentDate: new Date('2026-02-01T00:00:00Z'),
    });
    assert.equal(schedule.schedule.length, 4);
    assert.equal(
      schedule.schedule[schedule.schedule.length - 1].closingPrincipal,
      '0.00',
    );

    const balanced = validateBalancedJournalLines([
      { accountId: 'loan-rec', debit: schedule.principalAmount },
      { accountId: 'bank', credit: schedule.principalAmount },
    ]);
    assert.equal(balanced.totalDebit, balanced.totalCredit);
  }
});
