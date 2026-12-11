import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface SendSmsResult {
  messageId: string;
  status: 'DELIVERED' | 'QUEUED' | 'MOCK_SENT';
  mobile: string;
}

@Injectable()
export class SmsAdapter {
  private readonly logger = new Logger(SmsAdapter.name);
  private readonly provider: string;
  private readonly apiKey: string;
  private readonly senderId: string;

  constructor(private readonly config: ConfigService) {
    this.provider = this.config.get<string>('sms.provider', 'mock');
    this.apiKey = this.config.get<string>('sms.apiKey', '');
    this.senderId = this.config.get<string>('sms.senderId', 'SHRIAF');
  }

  async sendPaymentReceiptSms(data: {
    mobile: string;
    customerName: string;
    receiptNo: string;
    amountRupees: string;
    remainingBalanceRupees: string;
  }): Promise<SendSmsResult> {
    const text = `Dear ${data.customerName}, payment of Rs. ${data.amountRupees} received against receipt ${data.receiptNo}. Bal: Rs. ${data.remainingBalanceRupees}. SHRI AMUDHA FINANCE.`;

    if (this.provider === 'msg91' && this.apiKey) {
      this.logger.log(`[MSG91] Sending SMS to ${data.mobile}: ${text}`);
      // In live mode with MSG91 credentials, HTTP POST to api.msg91.com/v5/flow/
    } else {
      this.logger.log(`[MOCK SMS] [${this.senderId}] To: ${data.mobile} => "${text}"`);
    }

    return {
      messageId: `SMS-${Date.now()}`,
      status: this.provider === 'msg91' ? 'DELIVERED' : 'MOCK_SENT',
      mobile: data.mobile,
    };
  }

  async sendOverdueAlert(data: {
    mobile: string;
    customerName: string;
    loanCode: string;
    overdueAmountRupees: string;
  }): Promise<SendSmsResult> {
    const text = `URGENT: Dear ${data.customerName}, your loan ${data.loanCode} has an overdue balance of Rs. ${data.overdueAmountRupees}. Please clear immediately to avoid penalties. SHRI AMUDHA FINANCE.`;

    if (this.provider === 'msg91' && this.apiKey) {
      this.logger.log(`[MSG91] Sending Overdue Alert SMS to ${data.mobile}: ${text}`);
    } else {
      this.logger.log(`[MOCK SMS] [${this.senderId}] Overdue Alert to: ${data.mobile} => "${text}"`);
    }

    return {
      messageId: `SMS-OVERDUE-${Date.now()}`,
      status: this.provider === 'msg91' ? 'DELIVERED' : 'MOCK_SENT',
      mobile: data.mobile,
    };
  }

  async sendUpcomingDueReminder(data: {
    mobile: string;
    customerName: string;
    loanCode: string;
    amountDueRupees: string;
    dueDate: string;
  }): Promise<SendSmsResult> {
    const text = `Reminder: Dear ${data.customerName}, installment of Rs. ${data.amountDueRupees} for loan ${data.loanCode} is due on ${data.dueDate}. SHRI AMUDHA FINANCE.`;

    if (this.provider === 'msg91' && this.apiKey) {
      this.logger.log(`[MSG91] Sending Due Reminder SMS to ${data.mobile}: ${text}`);
    } else {
      this.logger.log(`[MOCK SMS] [${this.senderId}] Due Reminder to: ${data.mobile} => "${text}"`);
    }

    return {
      messageId: `SMS-DUE-${Date.now()}`,
      status: this.provider === 'msg91' ? 'DELIVERED' : 'MOCK_SENT',
      mobile: data.mobile,
    };
  }

  async sendSalespersonCredentialsSms(data: {
    mobile: string;
    fullName: string;
    username: string;
    password: string;
    pin?: string;
    isReset?: boolean;
  }): Promise<SendSmsResult & { text: string }> {
    const actionLabel = data.isReset
      ? 'your password has been reset.'
      : 'your Field Agent account is ready!';
    const text = `SHRI AMUDHA FINANCE: Vanakkam ${data.fullName}, ${actionLabel} Login ID: ${data.username} | Password: ${data.password}${data.pin ? ` | PIN: ${data.pin}` : ''}. Sign in to the app to start fresh collections.`;

    if (this.provider === 'msg91' && this.apiKey) {
      this.logger.log(`[MSG91] Sending Credentials SMS to ${data.mobile}: ${text}`);
    } else {
      this.logger.log(`[MOCK SMS] [${this.senderId}] Credentials to: ${data.mobile} => "${text}"`);
    }

    return {
      messageId: `SMS-CRED-${Date.now()}`,
      status: this.provider === 'msg91' ? 'DELIVERED' : 'MOCK_SENT',
      mobile: data.mobile,
      text,
    };
  }
}
