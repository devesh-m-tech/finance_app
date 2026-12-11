import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { CashfreePgAdapter } from '../../integrations/cashfree-pg/cashfree-pg.adapter';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsController {
  private readonly logger = new Logger(PaymentsController.name);

  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly cashfreePg: CashfreePgAdapter
  ) {}

  @Post()
  @RequirePermission('collections:collect')
  @ApiOperation({ summary: 'Record field cash/UPI payment collection (ACID Transaction)' })
  @ApiResponse({ status: 201, description: 'Payment collected and receipt issued' })
  collectPayment(@Body() dto: CreatePaymentDto, @CurrentUser() user: any) {
    return this.paymentsService.collectPayment(dto, user);
  }

  @Post('cashfree/qr-link')
  @RequirePermission('collections:collect')
  @ApiOperation({ summary: 'Generate Cashfree Live UPI QR & Payment Link for EMI collection' })
  createCashfreeLink(
    @Body()
    body: {
      linkId?: string;
      amountRupees: number;
      customerName: string;
      customerPhone: string;
      purpose?: string;
    }
  ) {
    return this.cashfreePg.createPaymentLink(body);
  }

  @Get('cashfree/link-status/:linkId')
  @RequirePermission('collections:collect')
  @ApiOperation({ summary: 'Check Cashfree Payment Link / QR settlement status' })
  getCashfreeLinkStatus(@Param('linkId') linkId: string) {
    return this.cashfreePg.getPaymentLinkStatus(linkId);
  }

  @Post('cashfree/enach')
  @RequirePermission('loans:read')
  @ApiOperation({ summary: 'Create Cashfree eNACH / UPI AutoPay subscription mandate' })
  createCashfreeEnach(@Body() body: any) {
    return this.cashfreePg.createEnachSubscription(body);
  }

  @Get('cashfree/enach-status/:subscriptionId')
  @RequirePermission('loans:read')
  @ApiOperation({ summary: 'Check Cashfree eNACH / UPI AutoPay mandate status' })
  getCashfreeEnachStatus(@Param('subscriptionId') subscriptionId: string) {
    return this.cashfreePg.getEnachSubscriptionStatus(subscriptionId);
  }

  @Public()
  @Post('cashfree/webhook')
  @ApiOperation({ summary: 'Receive Cashfree Payment Link & eNACH webhook events' })
  handleCashfreeWebhook(@Body() payload: any) {
    const evt = payload?.type || 'UNKNOWN';
    const data = payload?.data || {};
    if (evt === 'PAYMENT_LINK_EVENT' || evt === 'PAYMENT_SUCCESS_WEBHOOK') {
      this.logger.log(
        `[Cashfree PG Paid] link=${data?.link_id || data?.order?.order_id} amount=${data?.link_amount_paid || data?.order?.order_amount || 0}`
      );
    } else if (evt.startsWith('SUBSCRIPTION')) {
      this.logger.log(
        `[Cashfree eNACH Webhook] event=${evt} sub=${data?.subscription_id || data?.cf_subscription_id} status=${data?.subscription_status || data?.payment?.payment_status || '-'}`
      );
    } else {
      this.logger.log(`[Cashfree PG Webhook] event=${evt}`);
    }
    return { received: true, event: evt };
  }

  @Get()
  @RequirePermission('payments:read')
  @ApiOperation({ summary: 'List payments collection history' })
  findAll(
    @CurrentUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('loanId') loanId?: string,
    @Query('date') date?: string
  ) {
    return this.paymentsService.findAll(user, { page, limit, loanId, date });
  }

  @Get(':id')
  @RequirePermission('payments:read')
  @ApiOperation({ summary: 'Get single payment transaction details' })
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.paymentsService.findOne(id, user);
  }
}
