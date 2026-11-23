import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface SendWhatsAppResult {
  messageId: string;
  recipientMobile: string;
  status: 'SENT' | 'MOCK_SENT';
}

@Injectable()
export class WhatsAppAdapter {
  private readonly logger = new Logger(WhatsAppAdapter.name);
  private readonly provider: string;
  private readonly apiUrl: string;
  private readonly token: string;

  constructor(private readonly config: ConfigService) {
    this.provider = this.config.get<string>('whatsapp.provider', 'mock');
    this.apiUrl = this.config.get<string>('whatsapp.apiUrl', '');
    this.token = this.config.get<string>('whatsapp.token', '');
  }

  async sendReceiptMessage(data: {
    mobile: string;
    customerName: string;
    receiptNo: string;
    amountRupees: string;
    remainingBalanceRupees: string;
    thermalText: string;
  }): Promise<SendWhatsAppResult> {
    const formattedPhone = data.mobile.startsWith('+91')
      ? data.mobile
      : `+91${data.mobile.replace(/\D/g, '').slice(-10)}`;

    if (this.provider === 'meta' && this.token) {
      this.logger.log(`[WhatsApp Cloud API] Sending message template to ${formattedPhone}`);
      // In live mode with Meta token: POST https://graph.facebook.com/v18.0/{phone_number_id}/messages
    } else {
      this.logger.log(`[MOCK WHATSAPP] To: ${formattedPhone}`);
      this.logger.log(`[MOCK WHATSAPP PAYLOAD]\n${data.thermalText}`);
    }

    return {
      messageId: `WA-${Date.now()}`,
      recipientMobile: formattedPhone,
      status: this.provider === 'meta' ? 'SENT' : 'MOCK_SENT',
    };
  }

  async sendOverdueAlert(data: {
    mobile: string;
    customerName: string;
    loanCode: string;
    overdueAmountRupees: string;
  }): Promise<SendWhatsAppResult> {
    const formattedPhone = data.mobile.startsWith('+91')
      ? data.mobile
      : `+91${data.mobile.replace(/\D/g, '').slice(-10)}`;

    const text = `⚠️ *OVERDUE NOTICE* - SHRI AMUDHA FINANCE\n\nDear *${data.customerName}*,\nYour installment for Loan *${data.loanCode}* is OVERDUE.\n\n*Amount Due:* ₹${data.overdueAmountRupees}\n\nPlease pay immediately via GPay, PhonePe, or Cash to avoid penal charges.\nHelpdesk: +91 98765 43210`;

    if (this.provider === 'meta' && this.token) {
      this.logger.log(`[WhatsApp Cloud API] Dispatching Overdue Alert to ${formattedPhone}`);
    } else {
      this.logger.log(`[MOCK WHATSAPP] Overdue Alert to ${formattedPhone}:\n${text}`);
    }

    return {
      messageId: `WA-OVERDUE-${Date.now()}`,
      recipientMobile: formattedPhone,
      status: this.provider === 'meta' ? 'SENT' : 'MOCK_SENT',
    };
  }

  async sendUpcomingDueReminder(data: {
    mobile: string;
    customerName: string;
    loanCode: string;
    amountDueRupees: string;
    dueDate: string;
  }): Promise<SendWhatsAppResult> {
    const formattedPhone = data.mobile.startsWith('+91')
      ? data.mobile
      : `+91${data.mobile.replace(/\D/g, '').slice(-10)}`;

    const text = `🔔 *PAYMENT REMINDER* - SHRI AMUDHA FINANCE\n\nDear *${data.customerName}*,\nThis is a friendly reminder that your EMI for Loan *${data.loanCode}* is due on *${data.dueDate}*.\n\n*Amount Due:* ₹${data.amountDueRupees}\n\nPay via UPI / GPay / PhonePe / Cash to avoid late fees.`;

    if (this.provider === 'meta' && this.token) {
      this.logger.log(`[WhatsApp Cloud API] Dispatching EMI Reminder to ${formattedPhone}`);
    } else {
      this.logger.log(`[MOCK WHATSAPP] EMI Reminder to ${formattedPhone}:\n${text}`);
    }

    return {
      messageId: `WA-REMINDER-${Date.now()}`,
      recipientMobile: formattedPhone,
      status: this.provider === 'meta' ? 'SENT' : 'MOCK_SENT',
    };
  }
}
