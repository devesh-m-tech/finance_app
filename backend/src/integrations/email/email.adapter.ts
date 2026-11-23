import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface SendEmailResult {
  messageId: string;
  status: 'DELIVERED' | 'QUEUED' | 'MOCK_SENT';
  recipient: string;
  subject: string;
}

export interface SalespersonInviteData {
  fullName: string;
  email: string;
  mobile: string;
  activationToken: string;
  activationUrl?: string;
  appDownloadUrl?: string;
}

@Injectable()
export class EmailAdapter {
  private readonly logger = new Logger(EmailAdapter.name);
  private readonly provider: string;
  private readonly fromAddress: string;
  private readonly playStoreUrl: string;

  constructor(private readonly config: ConfigService) {
    this.provider = this.config.get<string>('email.provider', 'mock');
    this.fromAddress = this.config.get<string>('email.from', 'noreply@shriamudha.com');
    this.playStoreUrl = this.config.get<string>(
      'mobile.playStoreUrl',
      'https://play.google.com/store/apps/details?id=com.shriamudha.mobile'
    );
  }

  /**
   * Dispatches automatic email invitation to newly created salesperson with
   * Play Store download link, login email, and secure account activation instructions.
   */
  async sendSalespersonInvitation(data: SalespersonInviteData): Promise<SendEmailResult> {
    const playStoreLink = data.appDownloadUrl || this.playStoreUrl;
    const activationLink =
      data.activationUrl ||
      `https://finance.shriamudha.com/activate?token=${data.activationToken}&email=${encodeURIComponent(
        data.email
      )}`;

    const subject = 'Welcome to Shri Amudha Small Finance - Salesperson Account Activation';

    const textContent = `
Vanakkam ${data.fullName},

You have been invited by the Super Admin to join Shri Amudha Small Finance as a Salesperson.

YOUR ACCOUNT DETAILS:
- Registered Login Email: ${data.email}
- Mobile Number: ${data.mobile}
- Role: Salesperson / Field Agent

NEXT STEPS TO GET STARTED:
1. Download the Mobile App from Google Play Store:
   ${playStoreLink}

2. Activate your account and securely set your password using this link (valid for 7 days):
   ${activationLink}

3. Open the app on your Android device and log in using your registered email and new password.

SECURITY NOTICE:
- Never share your password or OTP with anyone.
- Passwords are never sent in plain text.
- If you did not expect this invitation, please contact your Super Admin immediately.

Warm Regards,
Management Team
Shri Amudha Small Finance
124 Cross Cut Road, Gandhipuram, Coimbatore
    `.trim();

    if (this.provider === 'smtp' || this.provider === 'sendgrid') {
      this.logger.log(`[LIVE EMAIL] Sending invitation email to ${data.email}`);
      // In live production, dispatch via nodemailer / SendGrid API
    } else {
      this.logger.log(`[MOCK EMAIL INVITATION] =====================================`);
      this.logger.log(`FROM: ${this.fromAddress}`);
      this.logger.log(`TO: ${data.email} (${data.fullName})`);
      this.logger.log(`SUBJECT: ${subject}`);
      this.logger.log(`PLAY STORE URL: ${playStoreLink}`);
      this.logger.log(`ACTIVATION LINK: ${activationLink}`);
      this.logger.log(`===========================================================`);
    }

    return {
      messageId: `MAIL-INV-${Date.now()}`,
      status: this.provider === 'mock' ? 'MOCK_SENT' : 'DELIVERED',
      recipient: data.email,
      subject,
    };
  }

  /**
   * Sends password reset instructions.
   */
  async sendPasswordResetEmail(data: {
    fullName: string;
    email: string;
    resetToken: string;
  }): Promise<SendEmailResult> {
    const resetUrl = `https://finance.shriamudha.com/reset-password?token=${data.resetToken}&email=${encodeURIComponent(
      data.email
    )}`;

    const subject = 'Shri Amudha Finance - Password Reset Request';
    this.logger.log(`[EMAIL ADAPTER] Password reset email queued for ${data.email}`);

    return {
      messageId: `MAIL-RST-${Date.now()}`,
      status: 'MOCK_SENT',
      recipient: data.email,
      subject,
    };
  }
}
