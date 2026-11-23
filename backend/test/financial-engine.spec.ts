import { Money } from '../src/common/utils/money';

describe('Financial Calculation Engine & Loan Integrity', () => {
  describe('Money Precision & Paise Conversion', () => {
    it('should accurately convert rupees float to integer paise without binary float drift', () => {
      expect(Money.rupeesToPaise(100.5)).toBe(10050);
      expect(Money.rupeesToPaise(1234.56)).toBe(123456);
      expect(Money.rupeesToPaise(0.1 + 0.2)).toBe(30); // 0.30000000000000004 -> 30
      expect(Money.paiseToRupees(10050)).toBe(100.5);
    });

    it('should round half up properly', () => {
      expect(Money.roundHalfUp(10.5)).toBe(11);
      expect(Money.roundHalfUp(10.49)).toBe(10);
      expect(Money.roundHalfUp(10.51)).toBe(11);
    });
  });

  describe('Reducing Balance (EMI) Amortization', () => {
    it('should generate balanced schedule where sum of principal parts matches principalPaise exactly', () => {
      const principalPaise = 10000000; // ₹1,00,000
      const annualRatePercent = 12.0;
      const tenureMonths = 12;

      const result = Money.calculateReducingLoan(principalPaise, annualRatePercent, tenureMonths);

      expect(result.schedule.length).toBe(12);
      expect(result.monthlyEmiPaise).toBeGreaterThan(0);

      // Verify that the sum of principal portions equals the original principal to the exact single paise
      const sumPrincipal = result.schedule.reduce((acc, item) => acc + item.principalPaise, 0);
      expect(sumPrincipal).toBe(principalPaise);

      // Verify that the final installment has closing balance of 0
      expect(result.schedule[11].closingBalancePaise).toBe(0);

      // Verify total interest matches sum of schedule interest parts
      const sumInterest = result.schedule.reduce((acc, item) => acc + item.interestPaise, 0);
      expect(sumInterest).toBe(result.totalInterestPaise);
    });
  });

  describe('Flat Rate Loan Calculation', () => {
    it('should evenly distribute flat rate interest and principal across tenure', () => {
      const principalPaise = 2000000; // ₹20,000
      const annualRatePercent = 12.0;
      const tenureMonths = 10;

      const result = Money.calculateFlatLoan(principalPaise, annualRatePercent, tenureMonths);

      expect(result.schedule.length).toBe(10);
      const sumPrincipal = result.schedule.reduce((acc, item) => acc + item.principalPaise, 0);
      expect(sumPrincipal).toBe(principalPaise);

      const sumInterest = result.schedule.reduce((acc, item) => acc + item.interestPaise, 0);
      expect(sumInterest).toBe(result.totalInterestPaise);
    });
  });

  describe('Micro Loan (Daily / Weekly)', () => {
    it('should distribute total payable across micro installments', () => {
      const principalPaise = 1000000; // ₹10,000
      const chargeRatePercent = 10.0; // ₹1,000 charge
      const installmentsCount = 100; // 100 daily installments

      const result = Money.calculateMicroLoan(principalPaise, chargeRatePercent, installmentsCount);

      expect(result.schedule.length).toBe(100);
      expect(result.totalPayablePaise).toBe(1100000); // ₹11,000
      expect(result.installmentPaise).toBe(11000); // ₹110 / day

      const sumDue = result.schedule.reduce((acc, item) => acc + item.totalDuePaise, 0);
      expect(sumDue).toBe(1100000);
    });
  });

  describe('Bullet / Interest-Only Loan', () => {
    it('should calculate monthly interest with full principal on the final installment', () => {
      const principalPaise = 5000000; // ₹50,000
      const annualRatePercent = 12.0; // 1% per month = ₹500/mo (50000 paise)
      const tenureMonths = 6;

      const result = Money.calculateBulletLoan(principalPaise, annualRatePercent, tenureMonths);

      expect(result.schedule.length).toBe(6);
      expect(result.monthlyInterestPaise).toBe(50000); // ₹500
      expect(result.schedule[0].principalPaise).toBe(0);
      expect(result.schedule[0].totalDuePaise).toBe(50000);

      // Final installment has full principal
      expect(result.schedule[5].principalPaise).toBe(5000000);
      expect(result.schedule[5].totalDuePaise).toBe(5050000);
      expect(result.totalInterestPaise).toBe(300000); // ₹3,000
    });
  });

  describe('Waterfall Payment Allocation', () => {
    it('should allocate strictly in order: Penalty -> Interest -> Principal -> Advance', () => {
      const penaltyDue = 50000; // ₹500
      const interestDue = 150000; // ₹1,500
      const principalDue = 800000; // ₹8,000

      // Case 1: Partial payment that only covers penalty and part of interest
      const alloc1 = Money.allocatePayment(100000, penaltyDue, interestDue, principalDue);
      expect(alloc1.penaltyPaidPaise).toBe(50000);
      expect(alloc1.interestPaidPaise).toBe(50000);
      expect(alloc1.principalPaidPaise).toBe(0);
      expect(alloc1.remainingAmountPaise).toBe(0);

      // Case 2: Payment that covers penalty, all interest, and part of principal
      const alloc2 = Money.allocatePayment(300000, penaltyDue, interestDue, principalDue);
      expect(alloc2.penaltyPaidPaise).toBe(50000);
      expect(alloc2.interestPaidPaise).toBe(150000);
      expect(alloc2.principalPaidPaise).toBe(100000);
      expect(alloc2.remainingAmountPaise).toBe(0);

      // Case 3: Overpayment that covers everything and leaves advance
      const alloc3 = Money.allocatePayment(1200000, penaltyDue, interestDue, principalDue);
      expect(alloc3.penaltyPaidPaise).toBe(50000);
      expect(alloc3.interestPaidPaise).toBe(150000);
      expect(alloc3.principalPaidPaise).toBe(800000);
      expect(alloc3.remainingAmountPaise).toBe(200000); // ₹2,000 advance
    });
  });

  describe('Next EMI Due Calculation & Edge Cases', () => {
    const today = new Date('2026-10-25T00:00:00Z');

    it('should return earliest overdue installment if one exists', () => {
      const schedule = [
        { installmentNo: 1, dueDate: '2026-09-25T00:00:00Z', totalDuePaise: 500000, paidPaise: 500000 },
        { installmentNo: 2, dueDate: '2026-10-10T00:00:00Z', totalDuePaise: 500000, paidPaise: 0 }, // Overdue!
        { installmentNo: 3, dueDate: '2026-11-10T00:00:00Z', totalDuePaise: 500000, paidPaise: 0 },
      ];

      const nextEmi = Money.calculateNextEmi(schedule, today);
      expect(nextEmi.installmentNo).toBe(2);
      expect(nextEmi.isOverdue).toBe(true);
      expect(nextEmi.daysOverdue).toBe(15);
      expect(nextEmi.remainingDuePaise).toBe(500000);
    });

    it('should correctly calculate remaining due for partially paid installment', () => {
      const schedule = [
        { installmentNo: 1, dueDate: '2026-10-20T00:00:00Z', totalDuePaise: 500000, paidPaise: 300000 }, // Partial overdue
        { installmentNo: 2, dueDate: '2026-11-20T00:00:00Z', totalDuePaise: 500000, paidPaise: 0 },
      ];

      const nextEmi = Money.calculateNextEmi(schedule, today);
      expect(nextEmi.installmentNo).toBe(1);
      expect(nextEmi.remainingDuePaise).toBe(200000); // ₹2,000 remaining
      expect(nextEmi.status).toBe('PARTIAL');
    });

    it('should return settled when all installments are fully paid', () => {
      const schedule = [
        { installmentNo: 1, dueDate: '2026-09-25T00:00:00Z', totalDuePaise: 500000, paidPaise: 500000 },
        { installmentNo: 2, dueDate: '2026-10-25T00:00:00Z', totalDuePaise: 500000, paidPaise: 500000 },
      ];

      const nextEmi = Money.calculateNextEmi(schedule, today);
      expect(nextEmi.isSettled).toBe(true);
      expect(nextEmi.remainingDuePaise).toBe(0);
      expect(nextEmi.installmentNo).toBeNull();
    });
  });

  describe('Last EMI Paid Calculation', () => {
    it('should identify latest confirmed payment and ignore canceled ones', () => {
      const payments = [
        { paymentCode: 'PAY-001', receiptNo: 'RCP-001', amountPaise: 500000, paymentDate: '2026-09-10T10:00:00Z', status: 'CONFIRMED' },
        { paymentCode: 'PAY-002', receiptNo: 'RCP-002', amountPaise: 700000, paymentDate: '2026-10-15T12:00:00Z', status: 'CANCELLED' },
        { paymentCode: 'PAY-003', receiptNo: 'RCP-003', amountPaise: 500000, paymentDate: '2026-10-12T14:00:00Z', status: 'CONFIRMED' },
      ];

      const lastEmi = Money.calculateLastEmi(payments);
      expect(lastEmi.hasPayments).toBe(true);
      expect(lastEmi.receiptNo).toBe('RCP-003');
      expect(lastEmi.amountPaise).toBe(500000);
    });

    it('should handle zero payments gracefully', () => {
      const lastEmi = Money.calculateLastEmi([]);
      expect(lastEmi.hasPayments).toBe(false);
      expect(lastEmi.amountPaise).toBe(0);
    });
  });
});
