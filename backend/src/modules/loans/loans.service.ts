import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Loan, LoanDocument, LoanStatus, LoanType } from './schemas/loan.schema';
import { Customer, CustomerDocument } from '../customers/schemas/customer.schema';
import { Payment, PaymentDocument } from '../payments/schemas/payment.schema';
import { CreateLoanDto, UpdateLoanDto, PreviewLoanDto, ApproveLoanDto } from './dto/create-loan.dto';
import { CounterService } from '../../database/counters/counter.service';
import { Money } from '../../common/utils/money';

@Injectable()
export class LoansService {
  constructor(
    @InjectModel(Loan.name) private loanModel: Model<LoanDocument>,
    @InjectModel(Customer.name) private customerModel: Model<CustomerDocument>,
    @InjectModel(Payment.name) private paymentModel: Model<PaymentDocument>,
    private counterService: CounterService,
  ) {}

  preview(dto: PreviewLoanDto) {
    let calculationResult: any;

    if (dto.calculationType === 'REDUCING' && dto.tenureUnit === 'MONTHS') {
      calculationResult = Money.calculateReducingLoan(
        dto.principalPaise,
        dto.interestRatePercent,
        dto.tenure
      );
    } else if (dto.loanType === LoanType.DAILY || dto.loanType === LoanType.WEEKLY) {
      calculationResult = Money.calculateMicroLoan(
        dto.principalPaise,
        dto.interestRatePercent,
        dto.tenure
      );
    } else if (dto.loanType === LoanType.METAL && dto.repaymentFrequency === 'MONTHLY' && dto.calculationType === 'FLAT') {
      // Bullet interest-only for bullion loans
      calculationResult = Money.calculateBulletLoan(
        dto.principalPaise,
        dto.interestRatePercent,
        dto.tenure
      );
    } else {
      const tenureInMonths =
        dto.tenureUnit === 'DAYS'
          ? dto.tenure / 30
          : dto.tenureUnit === 'WEEKS'
          ? dto.tenure / 4.33
          : dto.tenure;

      calculationResult = Money.calculateFlatLoan(
        dto.principalPaise,
        dto.interestRatePercent,
        tenureInMonths
      );
    }

    const today = new Date();
    const scheduleItems = calculationResult.schedule.map((item: any, index: number) => {
      const dueDate = new Date(today);
      if (dto.repaymentFrequency === 'DAILY') {
        dueDate.setDate(today.getDate() + (index + 1));
      } else if (dto.repaymentFrequency === 'WEEKLY') {
        dueDate.setDate(today.getDate() + (index + 1) * 7);
      } else {
        dueDate.setMonth(today.getMonth() + (index + 1));
      }

      return {
        installmentNo: item.installmentNo,
        dueDate,
        principalDuePaise: item.principalPaise || item.totalDuePaise,
        interestDuePaise: item.interestPaise || item.chargePaise || 0,
        penaltyDuePaise: 0,
        totalDuePaise: item.totalDuePaise,
        paidPaise: 0,
        status: 'PENDING',
      };
    });

    const totalInterestPaise =
      calculationResult.totalInterestPaise || calculationResult.totalChargesPaise || 0;
    const totalPayablePaise = calculationResult.totalPayablePaise;
    const installmentAmountPaise =
      calculationResult.monthlyInstallmentPaise ||
      calculationResult.monthlyEmiPaise ||
      calculationResult.installmentPaise ||
      calculationResult.monthlyInterestPaise ||
      scheduleItems[0]?.totalDuePaise ||
      0;

    return {
      principalPaise: dto.principalPaise,
      interestRatePercent: dto.interestRatePercent,
      tenure: dto.tenure,
      tenureUnit: dto.tenureUnit,
      calculationType: dto.calculationType,
      repaymentFrequency: dto.repaymentFrequency,
      totalInterestPaise,
      totalPayablePaise,
      installmentAmountPaise,
      schedule: scheduleItems,
    };
  }

  async create(dto: CreateLoanDto, user: any): Promise<Loan> {
    const customer = await this.customerModel.findOne({ _id: dto.customerId, isDeleted: false });
    if (!customer) {
      throw new NotFoundException(`Customer ${dto.customerId} not found`);
    }

    // Gold/Silver LTV statutory ceiling guard (Max 75% for Gold, 70% for Silver)
    if (dto.loanType === LoanType.METAL || dto.loanType === LoanType.SILVER) {
      if (!dto.metalCollateral) {
        throw new BadRequestException('Metal collateral details are required for Gold/Silver loans');
      }
      const maxLtv = dto.loanType === LoanType.SILVER ? 70 : 75;
      const maxAllowedPrincipalPaise = Math.floor(
        (dto.metalCollateral.totalValuationPaise * Math.min(maxLtv, dto.metalCollateral.ltvPercent)) / 100
      );
      if (dto.principalPaise > maxAllowedPrincipalPaise) {
        throw new BadRequestException(
          `Loan principal (₹${dto.principalPaise / 100}) exceeds statutory LTV ceiling of ${maxLtv}% (₹${maxAllowedPrincipalPaise / 100})`
        );
      }
    }

    // Vehicle Collateral Check
    if (
      (dto.loanType === LoanType.TWO_WHEELER || dto.loanType === LoanType.FOUR_WHEELER) &&
      !dto.vehicleCollateral
    ) {
      throw new BadRequestException('Vehicle collateral details are required for Vehicle loans');
    }

    // Business Details Check
    if (dto.loanType === LoanType.BUSINESS && !dto.businessDetails) {
      throw new BadRequestException('Business profile details are required for Business loans');
    }

    // Property Collateral Check
    if (dto.loanType === LoanType.PROPERTY && !dto.propertyCollateral) {
      throw new BadRequestException('Property collateral details are required for Property loans');
    }

    const preview = this.preview(dto);
    const datePrefix = new Date().toISOString().slice(0, 7).replace('-', '');
    const loanCode = await this.counterService.generateFormattedCode(
      `LN-${datePrefix}`,
      'loan_code',
      5
    );

    const branchId = customer.branchId || (user.branchId ? new Types.ObjectId(user.branchId) : new Types.ObjectId());
    const assignedTo = customer.assignedTo || new Types.ObjectId(user.id);
    const assignedRouteId = dto.assignedRouteId || customer.assignedRouteId || 'ROUTE-001';

    const loan = new this.loanModel({
      loanCode,
      loanType: dto.loanType,
      customerId: new Types.ObjectId(dto.customerId),
      branchId,
      assignedRouteId,
      assignedTo,
      principalPaise: dto.principalPaise,
      interestRatePercent: dto.interestRatePercent,
      tenure: dto.tenure,
      tenureUnit: dto.tenureUnit,
      calculationType: dto.calculationType,
      repaymentFrequency: dto.repaymentFrequency,
      totalInterestPaise: preview.totalInterestPaise,
      totalPayablePaise: preview.totalPayablePaise,
      installmentAmountPaise: preview.installmentAmountPaise,
      outstandingPrincipalPaise: dto.principalPaise,
      outstandingInterestPaise: preview.totalInterestPaise,
      outstandingPenaltyPaise: 0,
      totalPaidPaise: 0,
      status: LoanStatus.SUBMITTED,
      schedule: preview.schedule,
      vehicleCollateral: dto.vehicleCollateral,
      metalCollateral: dto.metalCollateral,
      businessDetails: dto.businessDetails,
      propertyCollateral: dto.propertyCollateral,
      penaltyType: dto.penaltyType || 'FIXED_DAILY',
      penaltyValue: dto.penaltyValue !== undefined ? dto.penaltyValue : 1000,
      gracePeriodDays: dto.gracePeriodDays !== undefined ? dto.gracePeriodDays : 0,
      noGst: dto.noGst !== undefined ? dto.noGst : true,
      notes: dto.notes || '',
      createdBy: new Types.ObjectId(user.id),
      rev: 1,
    });

    return loan.save();
  }

  async approve(id: string, dto: ApproveLoanDto, user: any): Promise<Loan> {
    const loan = await this.loanModel.findOne({ _id: id, isDeleted: false });
    if (!loan) {
      throw new NotFoundException(`Loan ${id} not found`);
    }

    if (loan.status !== LoanStatus.SUBMITTED) {
      throw new BadRequestException(`Cannot approve loan with status ${loan.status}`);
    }

    // Maker-Checker Security Rule:
    const isSuperAdmin = user.roles?.includes('SUPER_ADMIN');
    if (loan.createdBy.toString() === user.id && !isSuperAdmin) {
      throw new ForbiddenException(
        'Maker-Checker Policy: You cannot approve a loan application you created.'
      );
    }

    loan.status = LoanStatus.APPROVED;
    loan.approvedBy = new Types.ObjectId(user.id);
    loan.approvedAt = new Date();
    loan.approvalRemarks = dto.remarks || '';
    loan.rev += 1;

    return loan.save();
  }

  async disburse(id: string, user: any): Promise<Loan> {
    const loan = await this.loanModel.findOne({ _id: id, isDeleted: false });
    if (!loan) {
      throw new NotFoundException(`Loan ${id} not found`);
    }

    if (loan.status !== LoanStatus.APPROVED) {
      throw new BadRequestException(`Loan must be in APPROVED status to disburse (Current: ${loan.status})`);
    }

    const now = new Date();
    loan.status = LoanStatus.ACTIVE;
    loan.disbursedAt = now;
    loan.disbursedBy = new Types.ObjectId(user.id);

    // Re-anchor schedule dates starting from today
    loan.schedule.forEach((item, index) => {
      const dueDate = new Date(now);
      if (loan.repaymentFrequency === 'DAILY') {
        dueDate.setDate(now.getDate() + (index + 1));
      } else if (loan.repaymentFrequency === 'WEEKLY') {
        dueDate.setDate(now.getDate() + (index + 1) * 7);
      } else {
        dueDate.setMonth(now.getMonth() + (index + 1));
      }
      item.dueDate = dueDate;
    });

    loan.maturityDate = loan.schedule[loan.schedule.length - 1]?.dueDate || now;
    loan.rev += 1;

    return loan.save();
  }

  async getCategoriesSummary(user: any) {
    const filter: any = { isDeleted: false };
    if (user.roles?.includes('SALESPERSON')) {
      filter.assignedTo = new Types.ObjectId(user.id);
    } else if (user.roles?.includes('MANAGER') && user.branchId) {
      filter.branchId = new Types.ObjectId(user.branchId);
    }

    const allLoans = await this.loanModel.find(filter).lean();
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const categoriesDef: Array<{ code: LoanType; label: string; icon: string }> = [
      { code: LoanType.DAILY, label: 'Daily Micro Loan', icon: '🗓️' },
      { code: LoanType.WEEKLY, label: 'Weekly Loan', icon: '📅' },
      { code: LoanType.MONTHLY, label: 'Monthly EMI', icon: '🏢' },
      { code: LoanType.TWO_WHEELER, label: 'Two Wheeler', icon: '🛵' },
      { code: LoanType.FOUR_WHEELER, label: 'Four Wheeler', icon: '🚗' },
      { code: LoanType.METAL, label: 'Gold Bullion', icon: '🥇' },
      { code: LoanType.SILVER, label: 'Silver Bullion', icon: '🥈' },
      { code: LoanType.PERSONAL, label: 'Personal Loan', icon: '👤' },
      { code: LoanType.BUSINESS, label: 'Business Merchant', icon: '🏬' },
      { code: LoanType.PROPERTY, label: 'Property Mortgage', icon: '🏠' },
    ];

    const categoryMap: Record<string, any> = {};
    for (const c of categoriesDef) {
      categoryMap[c.code] = {
        category: c.code,
        label: c.label,
        icon: c.icon,
        totalLoansCount: 0,
        activeLoansCount: 0,
        totalDisbursedPaise: 0,
        totalOutstandingPaise: 0,
        overdueCount: 0,
        totalOverduePaise: 0,
        parPercent: 0,
      };
    }

    let portfolioTotalDisbursedPaise = 0;
    let portfolioTotalOutstandingPaise = 0;
    let portfolioOverdueLoansCount = 0;
    let portfolioTotalOverduePaise = 0;
    let portfolioActiveLoansCount = 0;

    for (const loan of allLoans) {
      const type = loan.loanType;
      const cat = categoryMap[type] || {
        category: type,
        label: type,
        icon: '📄',
        totalLoansCount: 0,
        activeLoansCount: 0,
        totalDisbursedPaise: 0,
        totalOutstandingPaise: 0,
        overdueCount: 0,
        totalOverduePaise: 0,
        parPercent: 0,
      };

      cat.totalLoansCount += 1;
      const isActive = [LoanStatus.ACTIVE, LoanStatus.DISBURSED, LoanStatus.OVERDUE].includes(loan.status);

      if (isActive) {
        cat.activeLoansCount += 1;
        portfolioActiveLoansCount += 1;

        const outstanding = (loan.outstandingPrincipalPaise || 0) + (loan.outstandingInterestPaise || 0);
        cat.totalOutstandingPaise += outstanding;
        portfolioTotalOutstandingPaise += outstanding;

        cat.totalDisbursedPaise += loan.principalPaise || 0;
        portfolioTotalDisbursedPaise += loan.principalPaise || 0;

        // Check if any schedule installment is overdue
        let isLoanOverdue = false;
        let loanOverduePaise = 0;
        if (loan.schedule && loan.schedule.length > 0) {
          for (const s of loan.schedule) {
            const d = new Date(s.dueDate);
            d.setHours(0, 0, 0, 0);
            if (d.getTime() < now.getTime() && s.paidPaise < s.totalDuePaise) {
              isLoanOverdue = true;
              loanOverduePaise += s.totalDuePaise - s.paidPaise;
            }
          }
        }

        if (isLoanOverdue || loan.status === LoanStatus.OVERDUE) {
          cat.overdueCount += 1;
          cat.totalOverduePaise += loanOverduePaise;
          portfolioOverdueLoansCount += 1;
          portfolioTotalOverduePaise += loanOverduePaise;
        }
      }

      categoryMap[type] = cat;
    }

    const categoriesList = Object.values(categoryMap).map((cat: any) => {
      cat.parPercent =
        cat.totalOutstandingPaise > 0
          ? Number(((cat.totalOverduePaise / cat.totalOutstandingPaise) * 100).toFixed(1))
          : 0;
      return cat;
    });

    const portfolioParPercent =
      portfolioTotalOutstandingPaise > 0
        ? Number(((portfolioTotalOverduePaise / portfolioTotalOutstandingPaise) * 100).toFixed(1))
        : 0;

    return {
      portfolio: {
        totalLoansCount: allLoans.length,
        activeLoansCount: portfolioActiveLoansCount,
        totalDisbursedPaise: portfolioTotalDisbursedPaise,
        totalOutstandingPaise: portfolioTotalOutstandingPaise,
        overdueLoansCount: portfolioOverdueLoansCount,
        totalOverduePaise: portfolioTotalOverduePaise,
        parPercent: portfolioParPercent,
      },
      categories: categoriesList,
    };
  }

  async findAll(
    user: any,
    query: {
      page?: number;
      limit?: number;
      category?: string;
      status?: string;
      routeId?: string;
      search?: string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    }
  ) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter: any = { isDeleted: false };

    if (user.roles?.includes('SALESPERSON')) {
      filter.assignedTo = new Types.ObjectId(user.id);
    } else if (user.roles?.includes('MANAGER') && user.branchId) {
      filter.branchId = new Types.ObjectId(user.branchId);
    }

    if (query.category) {
      filter.loanType = query.category;
    }
    if (query.status) {
      filter.status = query.status;
    }
    if (query.routeId) {
      filter.assignedRouteId = query.routeId;
    }

    let customerIds: any[] = [];
    if (query.search) {
      const searchRegex = { $regex: query.search, $options: 'i' };
      const matchedCustomers = await this.customerModel
        .find({
          $or: [{ fullName: searchRegex }, { customerCode: searchRegex }, { mobile: searchRegex }],
          isDeleted: false,
        })
        .select('_id')
        .lean();

      customerIds = matchedCustomers.map((c) => c._id);

      filter.$or = [
        { loanCode: searchRegex },
        { customerId: { $in: customerIds } },
      ];
    }

    const sortField = query.sortBy || 'createdAt';
    const sortDir = query.sortOrder === 'asc' ? 1 : -1;
    const sort: any = { [sortField]: sortDir };

    const [items, total] = await Promise.all([
      this.loanModel
        .find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('customerId', 'customerCode fullName mobile address maskedAadhaar')
        .populate('assignedTo', 'fullName employeeCode')
        .exec(),
      this.loanModel.countDocuments(filter),
    ]);

    // Enhance each loan with derived Next EMI for list view
    const today = new Date();
    const enhancedItems = items.map((l) => {
      const plain = l.toObject();
      const nextEmi = Money.calculateNextEmi(plain.schedule || [], today);
      const remainingBalancePaise =
        (plain.outstandingPrincipalPaise || 0) +
        (plain.outstandingInterestPaise || 0) +
        (plain.outstandingPenaltyPaise || 0);

      return {
        ...plain,
        nextEmi,
        remainingBalancePaise,
      };
    });

    return {
      items: enhancedItems,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string, user: any) {
    const loan = await this.loanModel
      .findOne({ _id: id, isDeleted: false })
      .populate('customerId', 'customerCode fullName mobile address maskedAadhaar maskedPan cibilScore guarantor documents')
      .populate('assignedTo', 'fullName employeeCode mobile')
      .populate('createdBy', 'fullName role')
      .populate('approvedBy', 'fullName role')
      .populate('disbursedBy', 'fullName role')
      .exec();

    if (!loan) {
      throw new NotFoundException(`Loan ${id} not found`);
    }

    if (user.roles?.includes('SALESPERSON') && loan.assignedTo?._id?.toString() !== user.id) {
      throw new ForbiddenException('You can only view loans assigned to your route');
    }

    // Fetch payments history ledger for this loan
    const payments = await this.paymentModel
      .find({ loanId: loan._id, isDeleted: false })
      .sort({ paymentDate: -1 })
      .populate('collectedBy', 'fullName employeeCode')
      .lean();

    const plainLoan = loan.toObject();
    const today = new Date();
    const nextEmi = Money.calculateNextEmi(plainLoan.schedule || [], today);
    const lastEmi = Money.calculateLastEmi(payments);

    let overdueCount = 0;
    let totalOverduePaise = 0;
    const nowNorm = new Date(today);
    nowNorm.setHours(0, 0, 0, 0);

    for (const item of plainLoan.schedule || []) {
      const due = new Date(item.dueDate);
      due.setHours(0, 0, 0, 0);
      if (due.getTime() < nowNorm.getTime() && item.paidPaise < item.totalDuePaise) {
        overdueCount++;
        totalOverduePaise += item.totalDuePaise - item.paidPaise;
      }
    }

    const netPayoffPaise =
      plainLoan.outstandingPrincipalPaise +
      plainLoan.outstandingInterestPaise +
      plainLoan.outstandingPenaltyPaise;

    const paidPercentage =
      plainLoan.totalPayablePaise > 0
        ? Number(Math.min(100, ((plainLoan.totalPaidPaise || 0) / plainLoan.totalPayablePaise) * 100).toFixed(1))
        : 0;

    const financialSummary = {
      principalPaise: plainLoan.principalPaise,
      totalInterestPaise: plainLoan.totalInterestPaise,
      totalPayablePaise: plainLoan.totalPayablePaise,
      installmentAmountPaise: plainLoan.installmentAmountPaise,
      totalPaidPaise: plainLoan.totalPaidPaise || 0,
      outstandingPrincipalPaise: plainLoan.outstandingPrincipalPaise,
      outstandingInterestPaise: plainLoan.outstandingInterestPaise,
      outstandingPenaltyPaise: plainLoan.outstandingPenaltyPaise,
      netPayoffPaise,
      paidPercentage,
      overdueInstallmentsCount: overdueCount,
      totalOverduePaise,
      nextEmi,
      lastEmi,
      isFullySettled: plainLoan.status === LoanStatus.CLOSED || netPayoffPaise <= 0,
    };

    return {
      loan: plainLoan,
      financialSummary,
      payments,
    };
  }

  async getSchedule(id: string, user: any) {
    const loan = await this.loanModel.findOne({ _id: id, isDeleted: false }).lean();
    if (!loan) {
      throw new NotFoundException(`Loan ${id} not found`);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const enhancedSchedule = (loan.schedule || []).map((item) => {
      const due = new Date(item.dueDate);
      due.setHours(0, 0, 0, 0);

      let derivedStatus = 'UPCOMING';
      if (item.paidPaise >= item.totalDuePaise && item.totalDuePaise > 0) {
        derivedStatus = 'PAID';
      } else if (due.getTime() < today.getTime()) {
        derivedStatus = item.paidPaise > 0 ? 'PARTIAL' : 'OVERDUE';
      } else if (due.getTime() === today.getTime()) {
        derivedStatus = item.paidPaise > 0 ? 'PARTIAL' : 'DUE_TODAY';
      } else if (item.paidPaise > 0) {
        derivedStatus = 'PARTIAL';
      }

      return {
        ...item,
        status: derivedStatus,
        remainingDuePaise: Math.max(0, item.totalDuePaise - item.paidPaise),
      };
    });

    return {
      loanCode: loan.loanCode,
      installmentAmountPaise: loan.installmentAmountPaise,
      totalInstallments: enhancedSchedule.length,
      schedule: enhancedSchedule,
    };
  }

  async settleCollateral(id: string, user: any) {
    const loan = await this.loanModel.findOne({ _id: id, isDeleted: false });
    if (!loan) {
      throw new NotFoundException(`Loan ${id} not found`);
    }

    const totalRemaining =
      loan.outstandingPrincipalPaise +
      loan.outstandingInterestPaise +
      loan.outstandingPenaltyPaise;

    if (totalRemaining > 0 && loan.status !== LoanStatus.CLOSED) {
      throw new BadRequestException(
        `Cannot release collateral: Loan has an outstanding balance of ₹${totalRemaining / 100}`
      );
    }

    const now = new Date();
    if (loan.metalCollateral) {
      loan.metalCollateral.status = 'RELEASED';
      loan.metalCollateral.releaseDate = now;
    }
    if (loan.vehicleCollateral) {
      loan.vehicleCollateral.hypothecationStatus = 'NOC_ISSUED';
    }
    if (loan.propertyCollateral) {
      loan.propertyCollateral.status = 'RELEASED';
      loan.propertyCollateral.releaseDate = now;
    }

    loan.rev += 1;
    await loan.save();

    return {
      message: 'Collateral marked as RELEASED / NOC Issued',
      loanCode: loan.loanCode,
      releaseDate: now,
    };
  }

  async update(id: string, dto: UpdateLoanDto, user: any): Promise<Loan> {
    const loan = await this.loanModel.findOne({ _id: id, isDeleted: false });
    if (!loan) {
      throw new NotFoundException(`Loan ${id} not found`);
    }

    if (dto.assignedRouteId) loan.assignedRouteId = dto.assignedRouteId;
    if (dto.assignedTo) loan.assignedTo = new Types.ObjectId(dto.assignedTo);
    if (dto.notes !== undefined) loan.notes = dto.notes;
    if (dto.penaltyType) loan.penaltyType = dto.penaltyType;
    if (dto.penaltyValue !== undefined) loan.penaltyValue = dto.penaltyValue;
    if (dto.gracePeriodDays !== undefined) loan.gracePeriodDays = dto.gracePeriodDays;
    if (dto.noGst !== undefined) loan.noGst = dto.noGst;

    loan.rev += 1;
    return loan.save();
  }

  async remove(id: string, user: any): Promise<{ success: boolean; message: string }> {
    const loan = await this.loanModel.findOne({ _id: id, isDeleted: false });
    if (!loan) {
      throw new NotFoundException(`Loan ${id} not found`);
    }

    if (loan.status === LoanStatus.DISBURSED || loan.status === LoanStatus.ACTIVE) {
      throw new BadRequestException('Cannot delete an active or disbursed loan. Please close or payoff the loan first.');
    }

    loan.isDeleted = true;
    loan.rev += 1;
    await loan.save();

    return { success: true, message: `Loan ${loan.loanCode} deleted successfully` };
  }
}
