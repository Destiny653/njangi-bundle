import { addDays, addMonths, addWeeks } from 'date-fns';
import {
  divideEvenlyWithFinalAdjustment,
  formatMinorUnits,
  parseMoneyToMinorUnits,
} from './money.util';

export type InterestMethod =
  | 'flat_rate'
  | 'reducing_balance'
  | 'declining_fixed_installment'
  | 'simple'
  | 'compound'
  | 'zero_interest'
  | 'custom';

export type RatePeriod = 'daily' | 'weekly' | 'monthly' | 'annual';
export type RepaymentFrequency =
  | 'daily'
  | 'weekly'
  | 'bi-weekly'
  | 'monthly'
  | 'quarterly'
  | 'annual';

export type AllocationBucket = 'penalties' | 'fees' | 'interest' | 'principal';

export interface LoanCalculationInput {
  principalAmount: string | number;
  interestMethod: InterestMethod;
  interestRate: string | number; // percentage, e.g. 5 for 5%
  ratePeriod: RatePeriod;
  repaymentFrequency: RepaymentFrequency;
  numberOfInstallments: number;
  firstRepaymentDate: Date;
  processingFeePercent?: string | number;
  insuranceFeePercent?: string | number;
  adminFeeFlat?: string | number;
  dayCountConvention?: '30/360' | 'ACTUAL/365' | 'ACTUAL/360';
  customInterestTotal?: string | number;
}

export interface RepaymentScheduleRow {
  installmentNumber: number;
  dueDate: Date;
  openingPrincipal: string;
  principalAmount: string;
  interestAmount: string;
  feeAmount: string;
  totalAmount: string;
  closingPrincipal: string;
}

export interface LoanCalculationResult {
  principalAmount: string;
  totalInterest: string;
  totalFees: string;
  totalAmount: string;
  installmentAmount: string;
  maturityDate: Date;
  periodicRateDecimal: number;
  schedule: RepaymentScheduleRow[];
}

function getDaysPerYear(convention: '30/360' | 'ACTUAL/365' | 'ACTUAL/360' = '30/360') {
  return convention === 'ACTUAL/365' ? 365 : 360;
}

function getInstallmentDays(
  freq: RepaymentFrequency,
  convention: '30/360' | 'ACTUAL/365' | 'ACTUAL/360' = '30/360',
): number {
  const daysPerYear = getDaysPerYear(convention);
  switch (freq) {
    case 'daily':
      return 1;
    case 'weekly':
      return 7;
    case 'bi-weekly':
      return 14;
    case 'monthly':
      return daysPerYear / 12;
    case 'quarterly':
      return daysPerYear / 4;
    case 'annual':
      return daysPerYear;
    default:
      return daysPerYear / 12;
  }
}

function getRatePeriodDays(
  period: RatePeriod,
  convention: '30/360' | 'ACTUAL/365' | 'ACTUAL/360' = '30/360',
): number {
  const daysPerYear = getDaysPerYear(convention);
  switch (period) {
    case 'daily':
      return 1;
    case 'weekly':
      return 7;
    case 'monthly':
      return daysPerYear / 12;
    case 'annual':
      return daysPerYear;
    default:
      return daysPerYear / 12;
  }
}

/**
 * Converts a stated interest rate (e.g. 5% monthly) into the equivalent periodic rate
 * matching the chosen repayment frequency (e.g. weekly or monthly).
 */
export function getPeriodicInterestRate(
  ratePercent: number,
  ratePeriod: RatePeriod,
  repaymentFrequency: RepaymentFrequency,
  convention: '30/360' | 'ACTUAL/365' | 'ACTUAL/360' = '30/360',
): number {
  if (ratePercent <= 0) return 0;
  const ratePeriodDays = getRatePeriodDays(ratePeriod, convention);
  const installmentDays = getInstallmentDays(repaymentFrequency, convention);
  return (ratePercent / 100) * (installmentDays / ratePeriodDays);
}

export function advanceInstallmentDate(
  start: Date,
  installmentIndexZeroBased: number,
  frequency: RepaymentFrequency,
): Date {
  const d = new Date(start);
  if (installmentIndexZeroBased === 0) return d;
  switch (frequency) {
    case 'daily':
      return addDays(d, installmentIndexZeroBased);
    case 'weekly':
      return addWeeks(d, installmentIndexZeroBased);
    case 'bi-weekly':
      return addWeeks(d, installmentIndexZeroBased * 2);
    case 'monthly':
      return addMonths(d, installmentIndexZeroBased);
    case 'quarterly':
      return addMonths(d, installmentIndexZeroBased * 3);
    case 'annual':
      return addMonths(d, installmentIndexZeroBased * 12);
    default:
      return addMonths(d, installmentIndexZeroBased);
  }
}

export function calculateLoanSchedule(
  input: LoanCalculationInput,
): LoanCalculationResult {
  const n = Math.max(1, Math.floor(input.numberOfInstallments));
  const principalMinor = parseMoneyToMinorUnits(input.principalAmount);
  if (principalMinor <= 0) {
    throw new Error('Principal amount must be greater than zero');
  }

  const ratePercent = Number(input.interestRate || 0);
  if (ratePercent < 0) {
    throw new Error('Interest rate cannot be negative');
  }

  const convention = input.dayCountConvention || '30/360';
  const periodicRate =
    input.interestMethod === 'zero_interest'
      ? 0
      : getPeriodicInterestRate(
          ratePercent,
          input.ratePeriod,
          input.repaymentFrequency,
          convention,
        );

  const procFeeMinor = Math.round(
    (principalMinor * Number(input.processingFeePercent || 0)) / 100,
  );
  const insFeeMinor = Math.round(
    (principalMinor * Number(input.insuranceFeePercent || 0)) / 100,
  );
  const adminFeeMinor = parseMoneyToMinorUnits(input.adminFeeFlat || 0);
  const totalFeesMinor = procFeeMinor + insFeeMinor + adminFeeMinor;
  const feeDistribution = divideEvenlyWithFinalAdjustment(totalFeesMinor, n);

  const schedule: RepaymentScheduleRow[] = [];
  let totalInterestMinor = 0;

  if (
    input.interestMethod === 'flat_rate' ||
    input.interestMethod === 'simple' ||
    input.interestMethod === 'zero_interest' ||
    input.interestMethod === 'custom'
  ) {
    if (input.interestMethod === 'zero_interest') {
      totalInterestMinor = 0;
    } else if (
      input.interestMethod === 'custom' &&
      input.customInterestTotal !== undefined
    ) {
      totalInterestMinor = parseMoneyToMinorUnits(input.customInterestTotal);
    } else {
      totalInterestMinor = Math.round(principalMinor * periodicRate * n);
    }

    const principalParts = divideEvenlyWithFinalAdjustment(principalMinor, n);
    const interestParts = divideEvenlyWithFinalAdjustment(totalInterestMinor, n);

    let remainingPrincipal = principalMinor;
    for (let i = 0; i < n; i++) {
      const opening = remainingPrincipal;
      const pAmt = principalParts[i];
      const iAmt = interestParts[i];
      const fAmt = feeDistribution[i];
      const closing = Math.max(0, opening - pAmt);
      remainingPrincipal = closing;

      schedule.push({
        installmentNumber: i + 1,
        dueDate: advanceInstallmentDate(
          input.firstRepaymentDate,
          i,
          input.repaymentFrequency,
        ),
        openingPrincipal: formatMinorUnits(opening),
        principalAmount: formatMinorUnits(pAmt),
        interestAmount: formatMinorUnits(iAmt),
        feeAmount: formatMinorUnits(fAmt),
        totalAmount: formatMinorUnits(pAmt + iAmt + fAmt),
        closingPrincipal: formatMinorUnits(closing),
      });
    }
  } else if (input.interestMethod === 'compound') {
    totalInterestMinor = Math.round(
      principalMinor * (Math.pow(1 + periodicRate, n) - 1),
    );
    const principalParts = divideEvenlyWithFinalAdjustment(principalMinor, n);
    const interestParts = divideEvenlyWithFinalAdjustment(totalInterestMinor, n);

    let remainingPrincipal = principalMinor;
    for (let i = 0; i < n; i++) {
      const opening = remainingPrincipal;
      const pAmt = principalParts[i];
      const iAmt = interestParts[i];
      const fAmt = feeDistribution[i];
      const closing = Math.max(0, opening - pAmt);
      remainingPrincipal = closing;

      schedule.push({
        installmentNumber: i + 1,
        dueDate: advanceInstallmentDate(
          input.firstRepaymentDate,
          i,
          input.repaymentFrequency,
        ),
        openingPrincipal: formatMinorUnits(opening),
        principalAmount: formatMinorUnits(pAmt),
        interestAmount: formatMinorUnits(iAmt),
        feeAmount: formatMinorUnits(fAmt),
        totalAmount: formatMinorUnits(pAmt + iAmt + fAmt),
        closingPrincipal: formatMinorUnits(closing),
      });
    }
  } else if (input.interestMethod === 'reducing_balance') {
    const principalParts = divideEvenlyWithFinalAdjustment(principalMinor, n);
    let remainingPrincipal = principalMinor;

    for (let i = 0; i < n; i++) {
      const opening = remainingPrincipal;
      const pAmt = principalParts[i];
      const iAmt = Math.round(opening * periodicRate);
      const fAmt = feeDistribution[i];
      const closing = Math.max(0, opening - pAmt);
      remainingPrincipal = closing;
      totalInterestMinor += iAmt;

      schedule.push({
        installmentNumber: i + 1,
        dueDate: advanceInstallmentDate(
          input.firstRepaymentDate,
          i,
          input.repaymentFrequency,
        ),
        openingPrincipal: formatMinorUnits(opening),
        principalAmount: formatMinorUnits(pAmt),
        interestAmount: formatMinorUnits(iAmt),
        feeAmount: formatMinorUnits(fAmt),
        totalAmount: formatMinorUnits(pAmt + iAmt + fAmt),
        closingPrincipal: formatMinorUnits(closing),
      });
    }
  } else if (input.interestMethod === 'declining_fixed_installment') {
    if (periodicRate === 0) {
      const principalParts = divideEvenlyWithFinalAdjustment(principalMinor, n);
      let remainingPrincipal = principalMinor;
      for (let i = 0; i < n; i++) {
        const opening = remainingPrincipal;
        const pAmt = principalParts[i];
        const fAmt = feeDistribution[i];
        const closing = Math.max(0, opening - pAmt);
        remainingPrincipal = closing;
        schedule.push({
          installmentNumber: i + 1,
          dueDate: advanceInstallmentDate(
            input.firstRepaymentDate,
            i,
            input.repaymentFrequency,
          ),
          openingPrincipal: formatMinorUnits(opening),
          principalAmount: formatMinorUnits(pAmt),
          interestAmount: '0.00',
          feeAmount: formatMinorUnits(fAmt),
          totalAmount: formatMinorUnits(pAmt + fAmt),
          closingPrincipal: formatMinorUnits(closing),
        });
      }
    } else {
      const emiExact =
        (principalMinor * periodicRate) / (1 - Math.pow(1 + periodicRate, -n));
      const emiMinor = Math.round(emiExact);
      let remainingPrincipal = principalMinor;

      for (let i = 0; i < n; i++) {
        const opening = remainingPrincipal;
        const iAmt = Math.round(opening * periodicRate);
        const pAmt =
          i === n - 1
            ? opening
            : Math.min(opening, Math.max(0, emiMinor - iAmt));
        const fAmt = feeDistribution[i];
        const closing = Math.max(0, opening - pAmt);
        remainingPrincipal = closing;
        totalInterestMinor += iAmt;

        schedule.push({
          installmentNumber: i + 1,
          dueDate: advanceInstallmentDate(
            input.firstRepaymentDate,
            i,
            input.repaymentFrequency,
          ),
          openingPrincipal: formatMinorUnits(opening),
          principalAmount: formatMinorUnits(pAmt),
          interestAmount: formatMinorUnits(iAmt),
          feeAmount: formatMinorUnits(fAmt),
          totalAmount: formatMinorUnits(pAmt + iAmt + fAmt),
          closingPrincipal: formatMinorUnits(closing),
        });
      }
    }
  }

  const totalAmountMinor = principalMinor + totalInterestMinor + totalFeesMinor;
  const installmentAmountMinor =
    schedule.length > 0 ? parseMoneyToMinorUnits(schedule[0].totalAmount) : 0;

  return {
    principalAmount: formatMinorUnits(principalMinor),
    totalInterest: formatMinorUnits(totalInterestMinor),
    totalFees: formatMinorUnits(totalFeesMinor),
    totalAmount: formatMinorUnits(totalAmountMinor),
    installmentAmount: formatMinorUnits(installmentAmountMinor),
    maturityDate:
      schedule[schedule.length - 1]?.dueDate || input.firstRepaymentDate,
    periodicRateDecimal: periodicRate,
    schedule,
  };
}

export interface InstallmentAllocationTarget {
  id: string;
  installmentNumber: number;
  penaltyDue: number;
  feeDue: number;
  interestDue: number;
  principalDue: number;
}

export interface RepaymentAllocationResult {
  allocatedPenalty: number;
  allocatedFee: number;
  allocatedInterest: number;
  allocatedPrincipal: number;
  unappliedCredit: number;
  perInstallment: Array<{
    id: string;
    penaltyPaid: number;
    feePaid: number;
    interestPaid: number;
    principalPaid: number;
  }>;
}

/**
 * Allocates a payment across ordered installments respecting configurable bucket priority.
 * Never silently discards overpayments — returns excess in `unappliedCredit`.
 */
export function allocateRepaymentMinorUnits(
  paymentMinor: number,
  installments: InstallmentAllocationTarget[],
  allocationOrder: AllocationBucket[] = [
    'penalties',
    'fees',
    'interest',
    'principal',
  ],
): RepaymentAllocationResult {
  if (paymentMinor <= 0) {
    throw new Error('Repayment amount must be positive');
  }

  let remaining = paymentMinor;
  let allocatedPenalty = 0;
  let allocatedFee = 0;
  let allocatedInterest = 0;
  let allocatedPrincipal = 0;

  const sorted = [...installments].sort(
    (a, b) => a.installmentNumber - b.installmentNumber,
  );
  const perInstallmentMap = new Map(
    sorted.map((inst) => [
      inst.id,
      {
        id: inst.id,
        penaltyPaid: 0,
        feePaid: 0,
        interestPaid: 0,
        principalPaid: 0,
      },
    ]),
  );

  // Allocate installment by installment in priority order
  for (const inst of sorted) {
    if (remaining <= 0) break;
    const rec = perInstallmentMap.get(inst.id)!;

    for (const bucket of allocationOrder) {
      if (remaining <= 0) break;
      if (bucket === 'penalties' && inst.penaltyDue > 0) {
        const pay = Math.min(remaining, inst.penaltyDue);
        rec.penaltyPaid += pay;
        allocatedPenalty += pay;
        remaining -= pay;
      } else if (bucket === 'fees' && inst.feeDue > 0) {
        const pay = Math.min(remaining, inst.feeDue);
        rec.feePaid += pay;
        allocatedFee += pay;
        remaining -= pay;
      } else if (bucket === 'interest' && inst.interestDue > 0) {
        const pay = Math.min(remaining, inst.interestDue);
        rec.interestPaid += pay;
        allocatedInterest += pay;
        remaining -= pay;
      } else if (bucket === 'principal' && inst.principalDue > 0) {
        const pay = Math.min(remaining, inst.principalDue);
        rec.principalPaid += pay;
        allocatedPrincipal += pay;
        remaining -= pay;
      }
    }
  }

  return {
    allocatedPenalty,
    allocatedFee,
    allocatedInterest,
    allocatedPrincipal,
    unappliedCredit: remaining,
    perInstallment: sorted
      .map((s) => perInstallmentMap.get(s.id)!)
      .filter(
        (r) =>
          r.penaltyPaid + r.feePaid + r.interestPaid + r.principalPaid > 0,
      ),
  };
}
