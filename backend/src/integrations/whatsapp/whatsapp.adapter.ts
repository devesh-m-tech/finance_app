import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface SendWhatsAppResult {
  messageId: string;
  recipientMobile: string;
  status: 'SENT' | 'MOCK_SENT' | 'FAILED';
  providerResponse?: string;
}

@Injectable()
export class WhatsAppAdapter {
  private readonly logger = new Logger(WhatsAppAdapter.name);
  private readonly provider: string;
  private readonly token: string;
  private readonly phoneNumberId: string;
  private readonly apiVersion: string;
  private readonly templateName: string;

  constructor(private readonly config: ConfigService) {
    this.provider = this.config.get<string>('whatsapp.provider', 'mock');
    this.token = this.config.get<string>('whatsapp.token', '');
    this.phoneNumberId = this.config.get<string>('whatsapp.phoneNumberId', '');
    this.apiVersion = this.config.get<string>('whatsapp.apiVersion', 'v20.0');
    this.templateName = this.config.get<string>('whatsapp.templateName', '');
  }

  private normalizeWhatsAppPhone(mobile: string): { display: string; graphTo: string } {
    const digits = (mobile || '').replace(/\D/g, '').slice(-10);
    return {
      display: `+91${digits}`,
      graphTo: `91${digits}`,
    };
  }

  private async dispatchMetaMessage(
    mobile: string,
    textBody: string
  ): Promise<SendWhatsAppResult> {
    const { display, graphTo } = this.normalizeWhatsAppPhone(mobile);

    if (this.provider !== 'meta' || !this.token || !this.phoneNumberId) {
      this.logger.log(`[MOCK WHATSAPP] To: ${display}\n${textBody}`);
      return {
        messageId: `WA-MOCK-${Date.now()}`,
        recipientMobile: display,
        status: 'MOCK_SENT',
      };
    }

    const endpoint = `https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}/messages`;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: graphTo,
          type: 'text',
          text: {
            preview_url: false,
            body: textBody,
          },
        }),
      });

      const data: any = await res.json().catch(() => ({}));

      if (res.ok && data?.messages?.[0]?.id) {
        this.logger.log(`[Meta WhatsApp Sent] To: ${display} | id=${data.messages[0].id}`);
        return {
          messageId: data.messages[0].id,
          recipientMobile: display,
          status: 'SENT',
        };
      }

      // If Meta rejects outside 24h customer window & an approved template is configured, fallback to template
      const errCode = data?.error?.code;
      if (this.templateName && (errCode === 131047 || !res.ok)) {
        const tplRes = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: graphTo,
            type: 'template',
            template: {
              name: this.templateName,
              language: { code: 'en' },
            },
          }),
        });
        const tplData: any = await tplRes.json().catch(() => ({}));
        if (tplRes.ok && tplData?.messages?.[0]?.id) {
          return {
            messageId: tplData.messages[0].id,
            recipientMobile: display,
            status: 'SENT',
          };
        }
      }

      const errMsg = data?.error?.message || `Meta HTTP ${res.status}`;
      this.logger.warn(`[Meta WhatsApp Error] ${errMsg}`);
      return {
        messageId: `WA-ERR-${Date.now()}`,
        recipientMobile: display,
        status: 'FAILED',
        providerResponse: errMsg,
      };
    } catch (err: any) {
      this.logger.warn(`[Meta WhatsApp Exception] ${err?.message}`);
      return {
        messageId: `WA-ERR-${Date.now()}`,
        recipientMobile: display,
        status: 'FAILED',
        providerResponse: err?.message,
      };
    }
  }

  async sendReceiptMessage(data: {
    mobile: string;
    customerName: string;
    receiptNo: string;
    amountRupees: string;
    remainingBalanceRupees: string;
    thermalText: string;
  }): Promise<SendWhatsAppResult> {
    const messageBody =
      data.thermalText ||
      `*SHRI AMUDHA SMALL FINANCE*\nOfficial Receipt: *${data.receiptNo}*\nCustomer: ${data.customerName}\nPaid: *₹${data.amountRupees}*\nRemaining Balance: *₹${data.remainingBalanceRupees}*\nThank you for your payment!`;
    return this.dispatchMetaMessage(data.mobile, messageBody);
  }

  async sendOverdueAlert(data: {
    mobile: string;
    customerName: string;
    loanCode: string;
    overdueAmountRupees: string;
  }): Promise<SendWhatsAppResult> {
    const text = `⚠️ *OVERDUE NOTICE* - SHRI AMUDHA FINANCE\n\nDear *${data.customerName}*,\nYour installment for Loan *${data.loanCode}* is OVERDUE.\n\n*Amount Due:* ₹${data.overdueAmountRupees}\n\nPlease pay immediately via GPay, PhonePe, or Cash to avoid penal charges.`;
    return this.dispatchMetaMessage(data.mobile, text);
  }

  async sendUpcomingDueReminder(data: {
    mobile: string;
    customerName: string;
    loanCode: string;
    amountDueRupees: string;
    dueDate: string;
  }): Promise<SendWhatsAppResult> {
    const text = `🔔 *PAYMENT REMINDER* - SHRI AMUDHA FINANCE\n\nDear *${data.customerName}*,\nYour EMI for Loan *${data.loanCode}* is due on *${data.dueDate}*.\n\n*Amount Due:* ₹${data.amountDueRupees}\n\nPay via UPI / GPay / PhonePe / Cash to avoid late fees.`;
    return this.dispatchMetaMessage(data.mobile, text);
  }
}
