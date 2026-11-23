import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Payment, PaymentDocument } from '../payments/schemas/payment.schema';
import { Expense, ExpenseDocument } from '../expenses/schemas/expense.schema';
import { Loan, LoanDocument } from '../loans/schemas/loan.schema';

@Injectable()
export class PnlService {
  constructor(
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
    @InjectModel(Expense.name) private expenseModel: Model<ExpenseDocument>,
    @InjectModel(Loan.name) private loanModel: Model<LoanDocument>,
  ) {}

  /**
   * Calculates detailed P&L statement with breakdown across all loan types.
   */
  async calculatePnl(startDateStr?: string, endDateStr?: string, branchId?: string) {
    const end = endDateStr ? new Date(endDateStr) : new Date();
    end.setHours(23, 59, 59, 999);

    const start = startDateStr
      ? new Date(startDateStr)
      : new Date(end.getFullYear(), end.getMonth(), 1); // Default first day of current month
    start.setHours(0, 0, 0, 0);

    const paymentFilter: any = {
      paymentDate: { $gte: start, $lte: end },
      status: 'CONFIRMED',
      isDeleted: false,
    };
    const expenseFilter: any = {
      expenseDate: { $gte: start, $lte: end },
      isDeleted: false,
    };

    if (branchId) {
      paymentFilter.branchId = new Types.ObjectId(branchId);
      expenseFilter.branchId = new Types.ObjectId(branchId);
    }

    const [payments, expenses] = await Promise.all([
      this.paymentModel
        .find(paymentFilter)
        .populate('loanId', 'loanType loanCode principalPaise')
        .exec(),
      this.expenseModel.find(expenseFilter).exec(),
    ]);

    let interestRevenuePaise = 0;
    let penaltyRevenuePaise = 0;
    let principalCollectedPaise = 0;

    // Breakdown by Loan Type (Daily, Weekly, Monthly, Two Wheeler, Four Wheeler, Gold, Silver, etc.)
    const byLoanType: Record<
      string,
      { interestPaise: number; penaltyPaise: number; principalPaise: number; totalRevenuePaise: number }
    > = {};

    for (const p of payments) {
      const interest = p.interestPaidPaise || 0;
      const penalty = p.penaltyPaidPaise || 0;
      const principal = p.principalPaidPaise || 0;

      interestRevenuePaise += interest;
      penaltyRevenuePaise += penalty;
      principalCollectedPaise += principal;

      const loanType = (p.loanId as any)?.loanType || 'DAILY';
      if (!byLoanType[loanType]) {
        byLoanType[loanType] = {
          interestPaise: 0,
          penaltyPaise: 0,
          principalPaise: 0,
          totalRevenuePaise: 0,
        };
      }
      byLoanType[loanType].interestPaise += interest;
      byLoanType[loanType].penaltyPaise += penalty;
      byLoanType[loanType].principalPaise += principal;
      byLoanType[loanType].totalRevenuePaise += interest + penalty;
    }

    const processingFeesPaise = Math.round(interestRevenuePaise * 0.05); // Estimated 5% doc charge
    const totalRevenuePaise = interestRevenuePaise + penaltyRevenuePaise + processingFeesPaise;

    let totalExpensesPaise = 0;
    const expenseByCategory: Record<string, number> = {};

    for (const e of expenses) {
      totalExpensesPaise += e.amountPaise;
      expenseByCategory[e.category] = (expenseByCategory[e.category] || 0) + e.amountPaise;
    }

    const netProfitPaise = totalRevenuePaise - totalExpensesPaise;
    const profitMarginPercent =
      totalRevenuePaise > 0 ? Number(((netProfitPaise / totalRevenuePaise) * 100).toFixed(2)) : 0;

    return {
      period: {
        startDate: start.toISOString().slice(0, 10),
        endDate: end.toISOString().slice(0, 10),
      },
      revenue: {
        interestRevenuePaise,
        penaltyRevenuePaise,
        processingFeesPaise,
        totalRevenuePaise,
        principalCollectedPaise,
      },
      byLoanType,
      expenses: {
        totalExpensesPaise,
        byCategory: expenseByCategory,
      },
      profitability: {
        netProfitPaise,
        profitMarginPercent,
        isProfitable: netProfitPaise >= 0,
      },
    };
  }

  /**
   * Calculates monthly historical P&L trend (month-by-month over 12 months).
   */
  async getMonthlyPnlTrend(monthsCount = 12, branchId?: string) {
    const months = [];
    const now = new Date();

    for (let i = monthsCount - 1; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
      const end = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0, 23, 59, 59, 999);

      const pnl = await this.calculatePnl(
        start.toISOString().slice(0, 10),
        end.toISOString().slice(0, 10),
        branchId
      );

      months.push({
        month: monthDate.toLocaleString('en-IN', { month: 'short', year: 'numeric' }),
        startDate: start.toISOString().slice(0, 10),
        endDate: end.toISOString().slice(0, 10),
        revenuePaise: pnl.revenue.totalRevenuePaise,
        interestPaise: pnl.revenue.interestRevenuePaise,
        penaltyPaise: pnl.revenue.penaltyRevenuePaise,
        expensesPaise: pnl.expenses.totalExpensesPaise,
        netProfitPaise: pnl.profitability.netProfitPaise,
        profitMarginPercent: pnl.profitability.profitMarginPercent,
      });
    }

    return {
      totalMonths: months.length,
      trend: months,
    };
  }

  /**
   * Calculates overall cumulative P&L across all loan types since inception.
   */
  async getOverallPnlByLoanType(branchId?: string) {
    const loanFilter: any = { isDeleted: false };
    if (branchId) loanFilter.branchId = new Types.ObjectId(branchId);

    const [loans, allPnl] = await Promise.all([
      this.loanModel.find(loanFilter).lean(),
      this.calculatePnl('2020-01-01', new Date().toISOString().slice(0, 10), branchId),
    ]);

    const categories = [
      'DAILY',
      'WEEKLY',
      'MONTHLY',
      'TWO_WHEELER',
      'FOUR_WHEELER',
      'METAL',
      'SILVER',
      'PERSONAL',
      'BUSINESS',
      'PROPERTY',
    ];

    const categorySummary: Record<string, any> = {};
    for (const cat of categories) {
      categorySummary[cat] = {
        category: cat,
        totalLoans: 0,
        disbursedPaise: 0,
        outstandingPaise: 0,
        interestEarnedPaise: allPnl.byLoanType[cat]?.interestPaise || 0,
        penaltyEarnedPaise: allPnl.byLoanType[cat]?.penaltyPaise || 0,
        totalRevenuePaise: allPnl.byLoanType[cat]?.totalRevenuePaise || 0,
      };
    }

    for (const l of loans) {
      const c = l.loanType || 'DAILY';
      if (!categorySummary[c]) {
        categorySummary[c] = {
          category: c,
          totalLoans: 0,
          disbursedPaise: 0,
          outstandingPaise: 0,
          interestEarnedPaise: 0,
          penaltyEarnedPaise: 0,
          totalRevenuePaise: 0,
        };
      }
      categorySummary[c].totalLoans++;
      categorySummary[c].disbursedPaise += l.principalPaise || 0;
      categorySummary[c].outstandingPaise +=
        (l.outstandingPrincipalPaise || 0) + (l.outstandingInterestPaise || 0);
    }

    return {
      overallRevenuePaise: allPnl.revenue.totalRevenuePaise,
      overallExpensesPaise: allPnl.expenses.totalExpensesPaise,
      overallNetProfitPaise: allPnl.profitability.netProfitPaise,
      profitMarginPercent: allPnl.profitability.profitMarginPercent,
      categories: Object.values(categorySummary),
    };
  }
}
