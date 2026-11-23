import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Loan, LoanDocument, LoanStatus } from '../loans/schemas/loan.schema';
import { SmsAdapter } from '../../integrations/sms/sms.adapter';
import { WhatsAppAdapter } from '../../integrations/whatsapp/whatsapp.adapter';

@Injectable()
export class CronService {
  private readonly logger = new Logger(CronService.name);

  constructor(
    @InjectModel(Loan.name) private loanModel: Model<LoanDocument>,
    private readonly smsAdapter: SmsAdapter,
    private readonly whatsappAdapter: WhatsAppAdapter,
  ) {}

  /**
   * Evaluates active loans and marks overdue schedules & overdue loans with per-loan configurable penalty.
   * Dispatches automated Overdue notices via SMS and WhatsApp.
   */
  async processDailyOverdueAndPenalties() {
    this.logger.log('Starting daily overdue scan, penalty accrual, and auto-dispatching notices...');
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const activeLoans = await this.loanModel
      .find({
        status: { $in: [LoanStatus.ACTIVE, LoanStatus.DISBURSED, LoanStatus.OVERDUE] },
        isDeleted: false,
      })
      .populate('customerId');

    let overdueCount = 0;
    let penaltyAddedPaise = 0;
    let notificationsDispatched = 0;

    for (const loan of activeLoans) {
      let isOverdue = false;
      const gracePeriodMs = (loan.gracePeriodDays || 0) * 86400000;

      for (const item of loan.schedule) {
        const itemDueTime = new Date(item.dueDate).getTime() + gracePeriodMs;
        if (itemDueTime < today.getTime() && item.status !== 'PAID') {
          item.status = 'OVERDUE';
          isOverdue = true;

          // Apply per-loan configured penalty
          if (item.penaltyDuePaise === 0) {
            let assessedPenaltyPaise = 0;
            if (loan.penaltyType === 'PERCENTAGE_MONTHLY') {
              const monthlyRate = (loan.penaltyValue || 2) / 100;
              assessedPenaltyPaise = Math.round(item.totalDuePaise * monthlyRate);
            } else {
              assessedPenaltyPaise = loan.penaltyValue !== undefined ? loan.penaltyValue : 1000;
            }

            item.penaltyDuePaise = assessedPenaltyPaise;
            loan.outstandingPenaltyPaise += assessedPenaltyPaise;
            penaltyAddedPaise += assessedPenaltyPaise;
          }
        }
      }

      if (isOverdue && loan.status !== LoanStatus.OVERDUE) {
        loan.status = LoanStatus.OVERDUE;
        loan.rev += 1;
        await loan.save();
        overdueCount++;

        // Auto send SMS & WhatsApp overdue notice
        const customer = loan.customerId as any;
        if (customer?.mobile) {
          const overdueRupees = (
            (loan.outstandingPrincipalPaise +
              loan.outstandingInterestPaise +
              loan.outstandingPenaltyPaise) /
            100
          ).toFixed(2);

          this.smsAdapter
            .sendOverdueAlert({
              mobile: customer.mobile,
              customerName: customer.fullName || 'Valued Customer',
              loanCode: loan.loanCode,
              overdueAmountRupees: overdueRupees,
            })
            .catch((err) =>
              this.logger.warn(`Failed to dispatch SMS overdue alert: ${err.message}`)
            );

          this.whatsappAdapter
            .sendOverdueAlert({
              mobile: customer.mobile,
              customerName: customer.fullName || 'Valued Customer',
              loanCode: loan.loanCode,
              overdueAmountRupees: overdueRupees,
            })
            .catch((err) =>
              this.logger.warn(`Failed to dispatch WhatsApp overdue alert: ${err.message}`)
            );

          notificationsDispatched++;
        }
      } else if (isOverdue) {
        loan.rev += 1;
        await loan.save();
      }
    }

    this.logger.log(
      `Overdue check complete: ${overdueCount} loans flagged, ₹${penaltyAddedPaise / 100} penalty applied, ${notificationsDispatched} notices sent.`
    );

    return {
      processedDate: today.toISOString().slice(0, 10),
      totalScanned: activeLoans.length,
      overdueLoansUpdated: overdueCount,
      penaltyAddedPaise,
      notificationsDispatched,
    };
  }

  /**
   * Scans loans due in 2 days and auto-dispatches automated payment reminders via SMS & WhatsApp.
   */
  async processUpcomingDueReminders() {
    this.logger.log('Scanning upcoming loan installments due in 48 hours and auto-dispatching reminders...');
    const now = new Date();
    const targetDate = new Date();
    targetDate.setDate(now.getDate() + 2);
    targetDate.setHours(23, 59, 59, 999);

    const activeLoans = await this.loanModel
      .find({
        status: { $in: [LoanStatus.ACTIVE, LoanStatus.DISBURSED] },
        isDeleted: false,
      })
      .populate('customerId');

    const reminderQueue: any[] = [];

    for (const loan of activeLoans) {
      for (const item of loan.schedule) {
        const itemDue = new Date(item.dueDate);
        if (itemDue >= now && itemDue <= targetDate && item.status !== 'PAID') {
          const customer = loan.customerId as any;
          const dueRupees = ((item.totalDuePaise - item.paidPaise) / 100).toFixed(2);
          const dueDateStr = itemDue.toISOString().slice(0, 10);

          reminderQueue.push({
            loanCode: loan.loanCode,
            customerName: customer?.fullName,
            mobile: customer?.mobile,
            dueDate: item.dueDate,
            amountDuePaise: item.totalDuePaise - item.paidPaise,
            channel: 'SMS_AND_WHATSAPP',
          });

          if (customer?.mobile) {
            this.smsAdapter
              .sendUpcomingDueReminder({
                mobile: customer.mobile,
                customerName: customer.fullName || 'Valued Customer',
                loanCode: loan.loanCode,
                amountDueRupees: dueRupees,
                dueDate: dueDateStr,
              })
              .catch((err) =>
                this.logger.warn(`Failed to dispatch reminder SMS: ${err.message}`)
              );

            this.whatsappAdapter
              .sendUpcomingDueReminder({
                mobile: customer.mobile,
                customerName: customer.fullName || 'Valued Customer',
                loanCode: loan.loanCode,
                amountDueRupees: dueRupees,
                dueDate: dueDateStr,
              })
              .catch((err) =>
                this.logger.warn(`Failed to dispatch reminder WhatsApp: ${err.message}`)
              );
          }
        }
      }
    }

    this.logger.log(`Upcoming reminder sweep dispatched ${reminderQueue.length} notices via SMS & WhatsApp.`);
    return {
      remindersQueued: reminderQueue.length,
      queue: reminderQueue,
    };
  }
}
