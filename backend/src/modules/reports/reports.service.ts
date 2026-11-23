import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Loan, LoanDocument, LoanStatus } from '../loans/schemas/loan.schema';
import { Payment, PaymentDocument } from '../payments/schemas/payment.schema';

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Loan.name) private loanModel: Model<LoanDocument>,
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
  ) {}

  async getPortfolioSummary(branchId?: string) {
    const filter: any = { isDeleted: false };
    if (branchId) filter.branchId = new Types.ObjectId(branchId);

    const loans = await this.loanModel.find(filter).exec();

    let activeLoansCount = 0;
    let closedLoansCount = 0;
    let overdueLoansCount = 0;
    let totalPrincipalDisbursedPaise = 0;
    let totalOutstandingPrincipalPaise = 0;
    let totalOutstandingInterestPaise = 0;
    let totalOutstandingPenaltyPaise = 0;
    let totalCollectedPaise = 0;

    for (const l of loans) {
      if (l.status === LoanStatus.ACTIVE || l.status === LoanStatus.DISBURSED) {
        activeLoansCount++;
      } else if (l.status === LoanStatus.CLOSED) {
        closedLoansCount++;
      } else if (l.status === LoanStatus.OVERDUE) {
        overdueLoansCount++;
      }

      totalPrincipalDisbursedPaise += l.principalPaise;
      totalOutstandingPrincipalPaise += l.outstandingPrincipalPaise;
      totalOutstandingInterestPaise += l.outstandingInterestPaise;
      totalOutstandingPenaltyPaise += l.outstandingPenaltyPaise;
      totalCollectedPaise += l.totalPaidPaise;
    }

    const totalPortfolioOutstandingPaise =
      totalOutstandingPrincipalPaise +
      totalOutstandingInterestPaise +
      totalOutstandingPenaltyPaise;

    const totalCommitment = totalPrincipalDisbursedPaise;
    const recoveryRate =
      totalCommitment > 0 ? Number(((totalCollectedPaise / totalCommitment) * 100).toFixed(2)) : 0;

    return {
      activeLoansCount,
      closedLoansCount,
      overdueLoansCount,
      totalLoansCount: loans.length,
      totalPrincipalDisbursedPaise,
      totalOutstandingPrincipalPaise,
      totalOutstandingInterestPaise,
      totalOutstandingPenaltyPaise,
      totalPortfolioOutstandingPaise,
      totalCollectedPaise,
      recoveryRatePercent: recoveryRate,
    };
  }

  async getParReport(branchId?: string) {
    const filter: any = {
      status: { $in: [LoanStatus.ACTIVE, LoanStatus.OVERDUE] },
      isDeleted: false,
    };
    if (branchId) filter.branchId = new Types.ObjectId(branchId);

    const loans = await this.loanModel.find(filter).exec();
    const today = new Date();

    let currentPaise = 0;
    let par1To30Paise = 0;
    let par31To60Paise = 0;
    let par61To90Paise = 0;
    let npaOver90Paise = 0;

    for (const loan of loans) {
      const outstanding =
        loan.outstandingPrincipalPaise + loan.outstandingInterestPaise + loan.outstandingPenaltyPaise;

      // Find oldest unpaid overdue installment
      const overdueItem = loan.schedule.find(
        (s) => s.status === 'OVERDUE' || (s.status === 'PENDING' && new Date(s.dueDate) < today)
      );

      if (!overdueItem) {
        currentPaise += outstanding;
      } else {
        const daysOverdue = Math.floor(
          (today.getTime() - new Date(overdueItem.dueDate).getTime()) / (1000 * 60 * 60 * 24)
        );

        if (daysOverdue <= 30) par1To30Paise += outstanding;
        else if (daysOverdue <= 60) par31To60Paise += outstanding;
        else if (daysOverdue <= 90) par61To90Paise += outstanding;
        else npaOver90Paise += outstanding;
      }
    }

    const totalPortfolio =
      currentPaise + par1To30Paise + par31To60Paise + par61To90Paise + npaOver90Paise;

    return {
      totalPortfolioPaise: totalPortfolio,
      currentPaise,
      par1To30Paise,
      par31To60Paise,
      par61To90Paise,
      npaOver90Paise,
      npaRatioPercent:
        totalPortfolio > 0 ? Number(((npaOver90Paise / totalPortfolio) * 100).toFixed(2)) : 0,
    };
  }

  async getRoutePerformance(branchId?: string) {
    const filter: any = { isDeleted: false };
    if (branchId) filter.branchId = new Types.ObjectId(branchId);

    const loans = await this.loanModel.find(filter).exec();
    const routeMap: Record<
      string,
      { routeId: string; totalLoans: number; totalDuePaise: number; totalCollectedPaise: number }
    > = {};

    for (const l of loans) {
      const rId = l.assignedRouteId || 'ROUTE-001';
      if (!routeMap[rId]) {
        routeMap[rId] = {
          routeId: rId,
          totalLoans: 0,
          totalDuePaise: 0,
          totalCollectedPaise: 0,
        };
      }
      routeMap[rId].totalLoans++;
      routeMap[rId].totalDuePaise += l.totalPayablePaise;
      routeMap[rId].totalCollectedPaise += l.totalPaidPaise;
    }

    return Object.values(routeMap).map((r) => ({
      ...r,
      efficiencyPercent:
        r.totalDuePaise > 0
          ? Number(((r.totalCollectedPaise / r.totalDuePaise) * 100).toFixed(2))
          : 0,
    }));
  }

  /**
   * Generates a comprehensive summary report across all loan types
   * (Daily, Weekly, Monthly, Two Wheeler, Four Wheeler, Gold, Silver, Personal, Business, Property).
   */
  async getAllLoanTypesReport(branchId?: string) {
    const filter: any = { isDeleted: false };
    if (branchId) filter.branchId = new Types.ObjectId(branchId);

    const loans = await this.loanModel.find(filter).exec();

    const categories = [
      'DAILY',
      'WEEKLY',
      'MONTHLY',
      'TWO_WHEELER',
      'FOUR_WHEELER',
      'METAL', // Gold
      'SILVER',
      'PERSONAL',
      'BUSINESS',
      'PROPERTY',
    ];

    const typeBreakdown: Record<string, {
      category: string;
      label: string;
      totalLoans: number;
      activeLoans: number;
      closedLoans: number;
      overdueLoans: number;
      disbursedPaise: number;
      outstandingPrincipalPaise: number;
      outstandingInterestPaise: number;
      outstandingPenaltyPaise: number;
      totalOutstandingPaise: number;
      totalCollectedPaise: number;
      collectionEfficiencyPercent: number;
    }> = {};

    const categoryLabels: Record<string, string> = {
      DAILY: 'Daily Loan',
      WEEKLY: 'Weekly Loan',
      MONTHLY: 'Monthly Loan',
      TWO_WHEELER: 'Two Wheeler Loan',
      FOUR_WHEELER: 'Four Wheeler Loan',
      METAL: 'Gold Loan',
      SILVER: 'Silver Loan',
      PERSONAL: 'Personal Loan',
      BUSINESS: 'Business Loan',
      PROPERTY: 'Property Loan',
    };

    for (const cat of categories) {
      typeBreakdown[cat] = {
        category: cat,
        label: categoryLabels[cat] || cat,
        totalLoans: 0,
        activeLoans: 0,
        closedLoans: 0,
        overdueLoans: 0,
        disbursedPaise: 0,
        outstandingPrincipalPaise: 0,
        outstandingInterestPaise: 0,
        outstandingPenaltyPaise: 0,
        totalOutstandingPaise: 0,
        totalCollectedPaise: 0,
        collectionEfficiencyPercent: 0,
      };
    }

    let grandTotalLoans = 0;
    let grandDisbursedPaise = 0;
    let grandOutstandingPaise = 0;
    let grandCollectedPaise = 0;

    for (const loan of loans) {
      const cat = loan.loanType || 'DAILY';
      if (!typeBreakdown[cat]) {
        typeBreakdown[cat] = {
          category: cat,
          label: categoryLabels[cat] || cat,
          totalLoans: 0,
          activeLoans: 0,
          closedLoans: 0,
          overdueLoans: 0,
          disbursedPaise: 0,
          outstandingPrincipalPaise: 0,
          outstandingInterestPaise: 0,
          outstandingPenaltyPaise: 0,
          totalOutstandingPaise: 0,
          totalCollectedPaise: 0,
          collectionEfficiencyPercent: 0,
        };
      }

      const item = typeBreakdown[cat];
      item.totalLoans++;
      grandTotalLoans++;

      if (loan.status === LoanStatus.ACTIVE || loan.status === LoanStatus.DISBURSED) {
        item.activeLoans++;
      } else if (loan.status === LoanStatus.CLOSED) {
        item.closedLoans++;
      } else if (loan.status === LoanStatus.OVERDUE) {
        item.overdueLoans++;
      }

      item.disbursedPaise += loan.principalPaise || 0;
      grandDisbursedPaise += loan.principalPaise || 0;

      item.outstandingPrincipalPaise += loan.outstandingPrincipalPaise || 0;
      item.outstandingInterestPaise += loan.outstandingInterestPaise || 0;
      item.outstandingPenaltyPaise += loan.outstandingPenaltyPaise || 0;

      const outstanding =
        (loan.outstandingPrincipalPaise || 0) +
        (loan.outstandingInterestPaise || 0) +
        (loan.outstandingPenaltyPaise || 0);

      item.totalOutstandingPaise += outstanding;
      grandOutstandingPaise += outstanding;

      item.totalCollectedPaise += loan.totalPaidPaise || 0;
      grandCollectedPaise += loan.totalPaidPaise || 0;
    }

    // Compute efficiency percentages
    for (const key of Object.keys(typeBreakdown)) {
      const item = typeBreakdown[key];
      const totalDue = item.disbursedPaise;
      item.collectionEfficiencyPercent =
        totalDue > 0 ? Number(((item.totalCollectedPaise / totalDue) * 100).toFixed(2)) : 0;
    }

    return {
      generatedAt: new Date().toISOString(),
      summary: {
        totalLoans: grandTotalLoans,
        totalDisbursedPaise: grandDisbursedPaise,
        totalOutstandingPaise: grandOutstandingPaise,
        totalCollectedPaise: grandCollectedPaise,
        overallEfficiencyPercent:
          grandDisbursedPaise > 0
            ? Number(((grandCollectedPaise / grandDisbursedPaise) * 100).toFixed(2))
            : 0,
      },
      byLoanType: Object.values(typeBreakdown),
    };
  }
}
