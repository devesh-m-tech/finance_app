import { Module, Global } from '@nestjs/common';
import { CibilAdapter } from './cibil/cibil.adapter';
import { KycAdapter } from './kyc/kyc.adapter';
import { SmsAdapter } from './sms/sms.adapter';
import { WhatsAppAdapter } from './whatsapp/whatsapp.adapter';
import { FingerprintAdapter } from './fingerprint/fingerprint.adapter';
import { EmailAdapter } from './email/email.adapter';

@Global()
@Module({
  providers: [
    CibilAdapter,
    KycAdapter,
    SmsAdapter,
    WhatsAppAdapter,
    FingerprintAdapter,
    EmailAdapter,
  ],
  exports: [
    CibilAdapter,
    KycAdapter,
    SmsAdapter,
    WhatsAppAdapter,
    FingerprintAdapter,
    EmailAdapter,
  ],
})
export class IntegrationsModule {}
