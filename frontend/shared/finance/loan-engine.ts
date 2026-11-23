/**
 * Shri Amudha Small Finance - Unified Financial Calculation Engine
 * 
 * Strict Financial Rules:
 * 1. Money precision in integer minor units (paise). 1 INR = 100 paise.
 * 2. Single source of truth across Backend, Web Portal, and Mobile.
 * 3. Derived statuses: never assumed, strictly derived from stored installment balances and payment records.
 * 4. Waterfall allocation: Penalty -> Interest -> Principal -> Advance.
 * 5. Next EMI due prioritizes earliest overdue installment and reflects remaining unpaid installment balance.
 */

export type LoanCategory =
  | 'DAILY'
  | 'WEEKLY'
  | 'MONTHLY'
  | 'TWO_WHEELER'
  | 'FOUR_WHEELER'
  | 'METAL'
  | 'SILVER'
  | 'PERSONAL'
  | 'BUSINESS'
  | 'PROPERTY';

export type CalculationMethod = 'FLAT' | 'REDUCING' | 'BULLET';

export type RepaymentFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'BULLET';

export type InstallmentStatus =
  | 'UPCOMING'
  | 'DUE_TODAY'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'OVERDUE'
  | 'WAIVED';

export interface InstallmentScheduleItem {
  installmentNo: number;
  dueDate: string | Date;
  principalDuePaise: number;
  interestDuePaise: number;
  penaltyDuePaise: number;
  totalDuePaise: number;
  paidPaise: number;
  status: InstallmentStatus;
  paidDate?: string | Date | null;
  openingBalancePaise?: number;
  closingBalancePaise?: number;
}

export interface PaymentAllocationResult {
  penaltyPaidPaise: number;
  interestPaidPaise: number;
  principalPaidPaise: number;
  advancePaidPaise: number;
  remainingAmountPaise: number;
}

export interface NextEmiResult {
  installmentNo: number | null;
  dueDate: string | Date | null;
  totalDuePaise: number;
  alreadyPaidPaise: number;
  remainingDuePaise: number;
  isOverdue: boolean;
  daysOverdue: number;
  isSettled: boolean;
  status: InstallmentStatus;
}

export interface LastEmiResult {
  paymentCode?: string;
  receiptNo?: string;
  paymentDate?: string | Date | null;
  amountPaise: number;
  paymentMode?: string;
  hasPayments: boolean;
}

export interface LoanFinancialSummary {
  principalPaise: number;
  totalInterestPaise: number;
  totalPayablePaise: number;
  installmentAmountPaise: number;
  totalPaidPaise: number;
  outstandingPrincipalPaise: number;
  outstandingInterestPaise: number;
  outstandingPenaltyPaise: number;
  netPayoffPaise: number;
  paidPercentage: number;
  overdueInstallmentsCount: number;
  totalOverduePaise: number;
  nextEmi: NextEmiResult;
  lastEmi: LastEmiResult;
  isFullySettled: boolean;
}

/**
 * Standard Round-Half-Up for financial paise conversion.
 */
export function roundHalfUp(val: number): number {
  return Math.floor(val + 0.5);
}

/**
 * Standard date normalizer (sets to 00:00:00 local/UTC comparison).
 */
export function normalizeDate(d: string | Date): Date {
  const date = new Date(d);
  date.setHours(0, 0, 0, 0);
  return date;
}

/**
 * Calculates number of calendar days difference between two dates (b - a).
 */
export function getDaysDiff(a: Date, b: Date): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.floor((b.getTime() - a.getTime()) / msPerDay);
}

/**
 * Calculates repayment schedule for any loan category and calculation method.
 */
export function calculateSchedule(params: {
  principalPaise: number;
  annualRatePercent: number;
  tenure: number;
  tenureUnit: 'DAYS' | 'WEEKS' | 'MONTHS';
  calculationMethod: CalculationMethod;
  repaymentFrequency: RepaymentFrequency;
  disbursalDate?: Date | string;
}): {
  totalInterestPaise: number;
  totalPayablePaise: number;
  installmentAmountPaise: number;
  schedule: InstallmentScheduleItem[];
} {
  const {
    principalPaise,
    annualRatePercent,
    tenure,
    tenureUnit,
    calculationMethod,
    repaymentFrequency,
    disbursalDate = new Date(),
  } = params;

  const startDate = new Date(disbursalDate);
  const schedule: InstallmentScheduleItem[] = [];

  let totalInterestPaise = 0;
  let totalPayablePaise = 0;
  let installmentAmountPaise = 0;

  if (calculationMethod === 'REDUCING' && tenureUnit === 'MONTHS') {
    // Standard Reducing Balance Amortization (Equated Monthly Installment)
    const monthlyRate = annualRatePercent / 12 / 100;
    const factor = Math.pow(1 + monthlyRate, tenure);
    const rawEmi = (principalPaise * monthlyRate * factor) / (factor - 1);
    installmentAmountPaise = roundHalfUp(rawEmi);

    let currentBalancePaise = principalPaise;
    let accumulatedInterest = 0;

    for (let i = 1; i <= tenure; i++) {
      const isLast = i === tenure;
      const interestPart = roundHalfUp(currentBalancePaise * monthlyRate);
      let principalPart = installmentAmountPaise - interestPart;

      if (isLast || principalPart > currentBalancePaise) {
        principalPart = currentBalancePaise;
      }

      accumulatedInterest += interestPart;
      const closingBalancePaise = Math.max(0, currentBalancePaise - principalPart);

      const dueDate = new Date(startDate);
      dueDate.setMonth(startDate.getMonth() + i);

      schedule.push({
        installmentNo: i,
        dueDate,
        principalDuePaise: principalPart,
        interestDuePaise: interestPart,
        penaltyDuePaise: 0,
        totalDuePaise: principalPart + interestPart,
        paidPaise: 0,
        status: 'UPCOMING',
        openingBalancePaise: currentBalancePaise,
        closingBalancePaise,
      });

      currentBalancePaise = closingBalancePaise;
    }

    totalInterestPaise = accumulatedInterest;
    totalPayablePaise = principalPaise + totalInterestPaise;
  } else if (calculationMethod === 'BULLET') {
    // Bullet / Interest-Only (Standard for Gold / Silver Pawn Loans):
    // Customer pays interest each month; full principal is due at maturity.
    const monthlyRate = annualRatePercent / 12 / 100;
    const monthlyInterestPaise = roundHalfUp(principalPaise * monthlyRate);

    for (let i = 1; i <= tenure; i++) {
      const isLast = i === tenure;
      const principalPart = isLast ? principalPaise : 0;
      const interestPart = monthlyInterestPaise;

      const dueDate = new Date(startDate);
      dueDate.setMonth(startDate.getMonth() + i);

      schedule.push({
        installmentNo: i,
        dueDate,
        principalDuePaise: principalPart,
        interestDuePaise: interestPart,
        penaltyDuePaise: 0,
        totalDuePaise: principalPart + interestPart,
        paidPaise: 0,
        status: 'UPCOMING',
        openingBalancePaise: principalPaise,
        closingBalancePaise: isLast ? 0 : principalPaise,
      });
    }

    totalInterestPaise = monthlyInterestPaise * tenure;
    totalPayablePaise = principalPaise + totalInterestPaise;
    installmentAmountPaise = monthlyInterestPaise;
  } else {
    // Flat Rate Interest (Micro / Daily / Weekly / Consumer Durable)
    // Total Interest = Principal * (annualRate / 100) * (time in years)
    const timeInYears =
      tenureUnit === 'DAYS' ? tenure / 365 : tenureUnit === 'WEEKS' ? tenure / 52 : tenure / 12;

    totalInterestPaise = roundHalfUp(principalPaise * (annualRatePercent / 100) * timeInYears);
    totalPayablePaise = principalPaise + totalInterestPaise;

    const basePrincipal = Math.floor(principalPaise / tenure);
    const baseInterest = Math.floor(totalInterestPaise / tenure);

    let accumulatedPrincipal = 0;
    let accumulatedInterest = 0;

    for (let i = 1; i <= tenure; i++) {
      const isLast = i === tenure;
      const principalPart = isLast ? principalPaise - accumulatedPrincipal : basePrincipal;
      const interestPart = isLast ? totalInterestPaise - accumulatedInterest : baseInterest;

      accumulatedPrincipal += principalPart;
      accumulatedInterest += interestPart;

      const dueDate = new Date(startDate);
      if (repaymentFrequency === 'DAILY') {
        dueDate.setDate(startDate.getDate() + i);
      } else if (repaymentFrequency === 'WEEKLY') {
        dueDate.setDate(startDate.getDate() + i * 7);
      } else {
        dueDate.setMonth(startDate.getMonth() + i);
      }

      schedule.push({
        installmentNo: i,
        dueDate,
        principalDuePaise: principalPart,
        interestDuePaise: interestPart,
        penaltyDuePaise: 0,
        totalDuePaise: principalPart + interestPart,
        paidPaise: 0,
        status: 'UPCOMING',
      });
    }

    installmentAmountPaise = schedule[0]?.totalDuePaise || 0;
  }

  return {
    totalInterestPaise,
    totalPayablePaise,
    installmentAmountPaise,
    schedule,
  };
}

/**
 * Derives installment status strictly based on stored paid amounts and calendar date.
 */
export function deriveInstallmentStatus(
  item: InstallmentScheduleItem,
  asOfDate: Date | string = new Date()
): InstallmentStatus {
  if (item.paidPaise >= item.totalDuePaise && item.totalDuePaise > 0) {
    return 'PAID';
  }

  const today = normalizeDate(asOfDate);
  const due = normalizeDate(item.dueDate);

  if (due.getTime() < today.getTime()) {
    return item.paidPaise > 0 ? 'PARTIALLY_PAID' : 'OVERDUE';
  }

  if (due.getTime() === today.getTime()) {
    return item.paidPaise > 0 ? 'PARTIALLY_PAID' : 'DUE_TODAY';
  }

  if (item.paidPaise > 0) {
    return 'PARTIALLY_PAID';
  }

  return 'UPCOMING';
}

/**
 * Calculates the exact Next EMI due.
 * Edge cases handled:
 * 1. Prioritizes earliest OVERDUE installment.
 * 2. Due amount is the remaining balance (totalDue - paidPaise), not full installment.
 * 3. Returns settled status if all installments are fully paid.
 */
export function calculateNextEmi(
  schedule: InstallmentScheduleItem[],
  asOfDate: Date | string = new Date()
): NextEmiResult {
  const today = normalizeDate(asOfDate);

  // Find the earliest installment that is not fully paid
  const nextItem = schedule.find((item) => item.paidPaise < item.totalDuePaise);

  if (!nextItem) {
    return {
      installmentNo: null,
      dueDate: null,
      totalDuePaise: 0,
      alreadyPaidPaise: 0,
      remainingDuePaise: 0,
      isOverdue: false,
      daysOverdue: 0,
      isSettled: true,
      status: 'PAID',
    };
  }

  const dueDate = normalizeDate(nextItem.dueDate);
  const isOverdue = dueDate.getTime() < today.getTime();
  const daysOverdue = isOverdue ? Math.max(0, getDaysDiff(dueDate, today)) : 0;
  const remainingDuePaise = Math.max(0, nextItem.totalDuePaise - nextItem.paidPaise);

  const status = deriveInstallmentStatus(nextItem, asOfDate);

  return {
    installmentNo: nextItem.installmentNo,
    dueDate: nextItem.dueDate,
    totalDuePaise: nextItem.totalDuePaise,
    alreadyPaidPaise: nextItem.paidPaise,
    remainingDuePaise,
    isOverdue,
    daysOverdue,
    isSettled: false,
    status,
  };
}

/**
 * Derives Last EMI paid from confirmed payment records.
 */
export function calculateLastEmi(payments: Array<any>): LastEmiResult {
  if (!payments || payments.length === 0) {
    return {
      amountPaise: 0,
      hasPayments: false,
      paymentDate: null,
    };
  }

  // Filter confirmed payments and sort descending by paymentDate
  const confirmed = payments
    .filter((p) => p.status === 'CONFIRMED' || !p.status)
    .sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());

  if (confirmed.length === 0) {
    return {
      amountPaise: 0,
      hasPayments: false,
      paymentDate: null,
    };
  }

  const latest = confirmed[0];
  return {
    paymentCode: latest.paymentCode,
    receiptNo: latest.receiptNo,
    paymentDate: latest.paymentDate,
    amountPaise: latest.amountPaise,
    paymentMode: latest.paymentMode,
    hasPayments: true,
  };
}

/**
 * Waterfall Payment Allocation Algorithm:
 * 1. Penalties & late fees
 * 2. Accrued interest
 * 3. Outstanding principal
 * 4. Advance (excess towards future installments)
 */
export function allocatePaymentWaterfall(
  amountPaidPaise: number,
  penaltyDuePaise: number,
  interestDuePaise: number,
  principalDuePaise: number
): PaymentAllocationResult {
  let unallocated = amountPaidPaise;

  // 1. Settle Penalty
  const penaltyPaidPaise = Math.min(unallocated, penaltyDuePaise);
  unallocated -= penaltyPaidPaise;

  // 2. Settle Interest
  const interestPaidPaise = Math.min(unallocated, interestDuePaise);
  unallocated -= interestPaidPaise;

  // 3. Settle Principal
  const principalPaidPaise = Math.min(unallocated, principalDuePaise);
  unallocated -= principalPaidPaise;

  return {
    penaltyPaidPaise,
    interestPaidPaise,
    principalPaidPaise,
    advancePaidPaise: unallocated,
    remainingAmountPaise: unallocated,
  };
}

export const allocatePayment = allocatePaymentWaterfall;

/**
 * Calculates complete unified financial summary for a loan account.
 */
export function calculateLoanFinancialSummary(
  loan: {
    principalPaise: number;
    totalInterestPaise: number;
    totalPayablePaise: number;
    installmentAmountPaise: number;
    outstandingPrincipalPaise: number;
    outstandingInterestPaise: number;
    outstandingPenaltyPaise: number;
    totalPaidPaise?: number;
    schedule: InstallmentScheduleItem[];
  },
  payments: Array<any> = [],
  asOfDate: Date | string = new Date()
): LoanFinancialSummary {
  const nextEmi = calculateNextEmi(loan.schedule, asOfDate);
  const lastEmi = calculateLastEmi(payments);

  let overdueCount = 0;
  let totalOverduePaise = 0;
  const today = normalizeDate(asOfDate);

  for (const item of loan.schedule) {
    const due = normalizeDate(item.dueDate);
    if (due.getTime() < today.getTime() && item.paidPaise < item.totalDuePaise) {
      overdueCount++;
      totalOverduePaise += item.totalDuePaise - item.paidPaise;
    }
  }

  const netPayoffPaise =
    loan.outstandingPrincipalPaise +
    loan.outstandingInterestPaise +
    loan.outstandingPenaltyPaise;

  const totalPaid = loan.totalPaidPaise ?? (loan.totalPayablePaise - netPayoffPaise);
  const paidPercentage =
    loan.totalPayablePaise > 0
      ? Number(Math.min(100, Math.max(0, (totalPaid / loan.totalPayablePaise) * 100)).toFixed(1))
      : 0;

  return {
    principalPaise: loan.principalPaise,
    totalInterestPaise: loan.totalInterestPaise,
    totalPayablePaise: loan.totalPayablePaise,
    installmentAmountPaise: loan.installmentAmountPaise,
    totalPaidPaise: totalPaid,
    outstandingPrincipalPaise: loan.outstandingPrincipalPaise,
    outstandingInterestPaise: loan.outstandingInterestPaise,
    outstandingPenaltyPaise: loan.outstandingPenaltyPaise,
    netPayoffPaise,
    paidPercentage,
    overdueInstallmentsCount: overdueCount,
    totalOverduePaise,
    nextEmi,
    lastEmi,
    isFullySettled: netPayoffPaise <= 0,
  };
}

/**
 * Calculates Bullion Market Valuation & Statutory LTV (75% for Gold, 70% for Silver).
 */
export function calculateBullionValuation(
  ornaments: Array<{
    netWeightGrams: number;
    ratePerGramPaise: number;
  }>,
  ltvCeilingPercent = 75,
  metalType: 'GOLD' | 'SILVER' = 'GOLD'
): {
  totalNetGrams: number;
  totalValuationPaise: number;
  maxSanctionLoanPaise: number;
  ltvCeilingPercent: number;
  metalType: 'GOLD' | 'SILVER';
} {
  let totalNetGrams = 0;
  let totalValuationPaise = 0;

  for (const item of ornaments) {
    totalNetGrams += item.netWeightGrams;
    totalValuationPaise += roundHalfUp(item.netWeightGrams * item.ratePerGramPaise);
  }

  const maxAllowedLtv = metalType === 'SILVER' ? 70 : 75;
  const cappedLtv = Math.min(maxAllowedLtv, Math.max(1, ltvCeilingPercent));
  const maxSanctionLoanPaise = Math.floor((totalValuationPaise * cappedLtv) / 100);

  return {
    totalNetGrams: Number(totalNetGrams.toFixed(2)),
    totalValuationPaise,
    maxSanctionLoanPaise,
    ltvCeilingPercent: cappedLtv,
    metalType,
  };
}
