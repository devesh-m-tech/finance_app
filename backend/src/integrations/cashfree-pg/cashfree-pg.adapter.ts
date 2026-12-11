import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface CashfreePaymentLinkResult {
  success: boolean;
  linkId: string;
  cfLinkId?: string;
  linkUrl: string;
  linkQrcode?: string;
  status: string;
  amount: number;
  provider: string;
  message: string;
}

export interface CashfreeLinkStatusResult {
  linkId: string;
  status: string;
  amountPaid: number;
  utrOrPaymentId?: string;
  provider: string;
}

export interface CashfreeEnachResult {
  success: boolean;
  subscriptionId: string;
  cfSubscriptionId?: string;
  sessionId?: string;
  authUrl?: string;
  status: string;
  provider: string;
  message: string;
}

@Injectable()
export class CashfreePgAdapter {
  private readonly logger = new Logger(CashfreePgAdapter.name);

  constructor(private readonly config: ConfigService) {}

  private getCreds() {
    const provider = this.config.get<string>('cashfreePg.provider', 'mock');
    const clientId = this.config.get<string>('cashfreePg.clientId', '');
    const clientSecret = this.config.get<string>('cashfreePg.clientSecret', '');
    const baseUrl = this.config.get<string>(
      'cashfreePg.baseUrl',
      'https://sandbox.cashfree.com/pg'
    );
    return {
      isCashfree: provider === 'cashfree' && !!clientId && !!clientSecret,
      clientId,
      clientSecret,
      baseUrl,
    };
  }

  async createPaymentLink(params: {
    linkId?: string;
    amountRupees: number;
    customerName: string;
    customerPhone: string;
    purpose?: string;
  }): Promise<CashfreePaymentLinkResult> {
    const { isCashfree, clientId, clientSecret, baseUrl } = this.getCreds();
    const linkId = params.linkId || `SA_PAY_${Date.now()}`;
    const phoneDigits = (params.customerPhone || '9876543210').replace(/\D/g, '').slice(-10) || '9876543210';

    if (!isCashfree) {
      return {
        success: true,
        linkId,
        linkUrl: `https://payments-test.cashfree.com/links/${linkId}`,
        status: 'ACTIVE',
        amount: params.amountRupees,
        provider: 'MOCK',
        message: 'Mock Cashfree link generated',
      };
    }

    try {
      const res = await fetch(`${baseUrl}/links`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-client-id': clientId,
          'x-client-secret': clientSecret,
          'x-api-version': '2023-08-01',
        },
        body: JSON.stringify({
          link_id: linkId,
          link_amount: Number(params.amountRupees) || 100,
          link_currency: 'INR',
          link_purpose: params.purpose || 'Shri Amudha Finance Installment',
          customer_details: {
            customer_name: params.customerName || 'Borrower',
            customer_phone: phoneDigits,
          },
          link_notify: {
            send_sms: false,
            send_email: false,
          },
        }),
      });

      const data: any = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || `Cashfree PG HTTP ${res.status}`);
      }

      return {
        success: true,
        linkId: data.link_id || linkId,
        cfLinkId: data.cf_link_id ? String(data.cf_link_id) : undefined,
        linkUrl: data.link_url || '',
        linkQrcode: data.link_qrcode || undefined,
        status: data.link_status || 'ACTIVE',
        amount: data.link_amount ?? params.amountRupees,
        provider: 'CASHFREE_PG',
        message: 'Cashfree Live UPI QR & Payment Link created',
      };
    } catch (err: any) {
      this.logger.warn(`Cashfree createPaymentLink error: ${err?.message}`);
      throw new Error(err?.message || 'Unable to create Cashfree Payment Link');
    }
  }

  async getPaymentLinkStatus(linkId: string): Promise<CashfreeLinkStatusResult> {
    const { isCashfree, clientId, clientSecret, baseUrl } = this.getCreds();
    if (!isCashfree) {
      return {
        linkId,
        status: 'ACTIVE',
        amountPaid: 0,
        provider: 'MOCK',
      };
    }

    const res = await fetch(`${baseUrl}/links/${encodeURIComponent(linkId)}`, {
      method: 'GET',
      headers: {
        'x-client-id': clientId,
        'x-client-secret': clientSecret,
        'x-api-version': '2023-08-01',
      },
    });
    const data: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || `Cashfree Status HTTP ${res.status}`);
    }

    let utrOrPaymentId: string | undefined;
    if (data.link_status === 'PAID') {
      try {
        const ordRes = await fetch(`${baseUrl}/links/${encodeURIComponent(linkId)}/orders`, {
          method: 'GET',
          headers: {
            'x-client-id': clientId,
            'x-client-secret': clientSecret,
            'x-api-version': '2023-08-01',
          },
        });
        const ordData: any = await ordRes.json().catch(() => []);
        if (Array.isArray(ordData) && ordData[0]?.cf_order_id) {
          utrOrPaymentId = `CF-${ordData[0].cf_order_id}`;
        }
      } catch {
        // Optional order lookup
      }
      utrOrPaymentId = utrOrPaymentId || `CF-${data.cf_link_id || linkId}`;
    }

    return {
      linkId: data.link_id || linkId,
      status: data.link_status || 'ACTIVE',
      amountPaid: data.link_amount_paid || 0,
      utrOrPaymentId,
      provider: 'CASHFREE_PG',
    };
  }

  async createEnachSubscription(params: {
    subscriptionId?: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    amountRupees: number;
    maxAmountRupees?: number;
    cycles?: number;
    intervalType?: 'DAY' | 'WEEK' | 'MONTH';
    firstChargeDate?: string;
    bankAccountNumber?: string;
    bankIfsc?: string;
  }): Promise<CashfreeEnachResult> {
    const { isCashfree, clientId, clientSecret, baseUrl } = this.getCreds();
    const subscriptionId = params.subscriptionId || `SUB_SA_${Date.now()}`;
    const phoneDigits = (params.customerPhone || '9876543210').replace(/\D/g, '').slice(-10) || '9876543210';

    if (!isCashfree) {
      return {
        success: true,
        subscriptionId,
        status: 'INITIALIZED',
        provider: 'MOCK',
        message: 'Mock eNACH subscription created',
      };
    }

    const minTomorrow = new Date();
    minTomorrow.setDate(minTomorrow.getDate() + 1);

    let firstCharge = new Date();
    firstCharge.setDate(firstCharge.getDate() + 2);
    if (params.firstChargeDate && /^\d{4}-\d{2}-\d{2}$/.test(params.firstChargeDate.trim())) {
      const parsed = new Date(`${params.firstChargeDate.trim()}T09:00:00+05:30`);
      if (!isNaN(parsed.getTime()) && parsed.getTime() >= minTomorrow.getTime()) {
        firstCharge = parsed;
      } else {
        firstCharge = minTomorrow;
      }
    }

    const expiry = new Date(firstCharge);
    expiry.setFullYear(expiry.getFullYear() + 3);

    const amount = Math.max(1, Number(params.amountRupees) || 500);
    const maxAmount = Math.max(amount, Number(params.maxAmountRupees) || amount * 2);

    try {
      const res = await fetch(`${baseUrl}/subscriptions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-client-id': clientId,
          'x-client-secret': clientSecret,
          'x-api-version': '2025-01-01',
        },
        body: JSON.stringify({
          subscription_id: subscriptionId,
          customer_details: {
            customer_name: params.customerName || 'Borrower',
            customer_email: params.customerEmail || 'borrower@shriamudha.com',
            customer_phone: phoneDigits,
            ...(params.bankAccountNumber && params.bankIfsc
              ? {
                  customer_bank_account_number: params.bankAccountNumber,
                  customer_bank_ifsc: params.bankIfsc,
                  customer_bank_account_type: 'SAVINGS',
                }
              : {}),
          },
          plan_details: {
            plan_name: `SA_EMI_${subscriptionId.slice(-6)}`,
            plan_type: 'PERIODIC',
            plan_amount: amount,
            plan_max_amount: maxAmount,
            plan_max_cycles: Math.max(1, Number(params.cycles) || 12),
            plan_intervals: 1,
            plan_interval_type: params.intervalType || 'MONTH',
            plan_currency: 'INR',
            plan_note: 'Shri Amudha Auto-Debit EMI Mandate',
          },
          authorization_details: {
            authorization_amount: 100,
            authorization_amount_refund: true,
            payment_methods: ['enach', 'upi'],
          },
          subscription_meta: {
            return_url: 'https://finance.shriamudha.com/enach/return',
            notification_channel: ['SMS', 'EMAIL'],
          },
          subscription_first_charge_time: firstCharge.toISOString().slice(0, 19) + '+05:30',
          subscription_expiry_time: expiry.toISOString().slice(0, 19) + '+05:30',
        }),
      });

      const data: any = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || `Cashfree eNACH HTTP ${res.status}`);
      }

      const sessionId = data.subscription_session_id || undefined;
      const isSandbox = baseUrl.includes('sandbox');
      const authUrl = sessionId
        ? `${isSandbox ? 'https://payments-test.cashfree.com' : 'https://payments.cashfree.com'}/subscription/${sessionId}`
        : undefined;

      return {
        success: true,
        subscriptionId: data.subscription_id || subscriptionId,
        cfSubscriptionId: data.cf_subscription_id ? String(data.cf_subscription_id) : undefined,
        sessionId,
        authUrl,
        status: data.subscription_status || 'INITIALIZED',
        provider: 'CASHFREE_PG',
        message: 'Cashfree eNACH AutoPay mandate initialized',
      };
    } catch (err: any) {
      this.logger.warn(`Cashfree eNACH create error: ${err?.message}`);
      throw new Error(err?.message || 'Unable to initialize Cashfree eNACH Subscription');
    }
  }

  async getEnachSubscriptionStatus(subscriptionId: string) {
    const { isCashfree, clientId, clientSecret, baseUrl } = this.getCreds();
    if (!isCashfree) {
      return { subscriptionId, status: 'INITIALIZED', provider: 'MOCK' };
    }

    const res = await fetch(`${baseUrl}/subscriptions/${encodeURIComponent(subscriptionId)}`, {
      method: 'GET',
      headers: {
        'x-client-id': clientId,
        'x-client-secret': clientSecret,
        'x-api-version': '2025-01-01',
      },
    });
    const data: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || `Cashfree Subscription HTTP ${res.status}`);
    }
    return {
      subscriptionId: data.subscription_id || subscriptionId,
      cfSubscriptionId: data.cf_subscription_id,
      status: data.subscription_status || 'INITIALIZED',
      authorizationStatus: data.authorization_details?.authorization_status || 'PENDING',
      nextScheduleDate: data.next_schedule_date || null,
      provider: 'CASHFREE_PG',
    };
  }
}

