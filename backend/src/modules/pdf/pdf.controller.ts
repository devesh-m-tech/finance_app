import { Controller, Get, Param, Res, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PdfService } from './pdf.service';
import { Loan, LoanDocument } from '../loans/schemas/loan.schema';
import { Customer, CustomerDocument } from '../customers/schemas/customer.schema';

@ApiTags('PDF & Legal Forms')
@Controller('pdf')
export class PdfController {
  constructor(
    private readonly pdfService: PdfService,
    @InjectModel(Loan.name) private loanModel: Model<LoanDocument>,
    @InjectModel(Customer.name) private customerModel: Model<CustomerDocument>
  ) {}

  @Get('receipt/:receiptNo')
  @ApiOperation({ summary: 'Stream printable HTML / PDF receipt' })
  getReceiptPdf(@Param('receiptNo') receiptNo: string, @Res() res: Response) {
    const html = this.pdfService.generateReceiptHtml({
      receiptNo,
      customerName: 'M. Murugan',
      loanCode: 'LN-202610-00042',
      collectedByName: 'Field Agent',
      penaltyPaidPaise: 0,
      interestPaidPaise: 12000,
      principalPaidPaise: 38000,
      amountPaise: 50000,
      remainingBalancePaise: 1450000,
    });

    res.setHeader('Content-Type', 'text/html');
    return res.send(html);
  }

  @Get('loan/:id/application')
  @ApiOperation({ summary: 'Stream printable Loan Application Form' })
  async getLoanApplicationPdf(@Param('id') id: string, @Res() res: Response) {
    const loan = await this.loanModel.findOne({ _id: id, isDeleted: false }).populate('customerId');
    if (!loan) throw new NotFoundException('Loan account not found');

    const customer = loan.customerId as any;
    const html = this.pdfService.generateLoanApplicationHtml(loan, customer);
    res.setHeader('Content-Type', 'text/html');
    return res.send(html);
  }

  @Get('loan/:id/agreement')
  @ApiOperation({ summary: 'Stream printable Sanction Letter & Legal Borrower Agreement' })
  async getLoanAgreementPdf(@Param('id') id: string, @Res() res: Response) {
    const loan = await this.loanModel.findOne({ _id: id, isDeleted: false }).populate('customerId');
    if (!loan) throw new NotFoundException('Loan account not found');

    const customer = loan.customerId as any;
    const html = this.pdfService.generateLoanAgreementHtml(loan, customer);
    res.setHeader('Content-Type', 'text/html');
    return res.send(html);
  }

  @Get('loan/:id/pawn-ticket')
  @ApiOperation({ summary: 'Stream printable Gold / Silver Pawn Ticket & Vault Form' })
  async getPawnTicketPdf(@Param('id') id: string, @Res() res: Response) {
    const loan = await this.loanModel.findOne({ _id: id, isDeleted: false }).populate('customerId');
    if (!loan) throw new NotFoundException('Loan account not found');

    const customer = loan.customerId as any;
    const html = this.pdfService.generatePawnTicketHtml(loan, customer);
    res.setHeader('Content-Type', 'text/html');
    return res.send(html);
  }

  @Get('loan/:id/release-noc')
  @ApiOperation({ summary: 'Stream printable Collateral Release Form / Vehicle NOC Certificate' })
  async getReleaseNocPdf(@Param('id') id: string, @Res() res: Response) {
    const loan = await this.loanModel.findOne({ _id: id, isDeleted: false }).populate('customerId');
    if (!loan) throw new NotFoundException('Loan account not found');

    const customer = loan.customerId as any;
    const html = this.pdfService.generateCollateralReleaseHtml(loan, customer);
    res.setHeader('Content-Type', 'text/html');
    return res.send(html);
  }

  @Get('loan/:id/overdue-notice')
  @ApiOperation({ summary: 'Stream printable Overdue Demand Notice (Four Wheeler / Collateral / Micro)' })
  async getOverdueNoticePdf(@Param('id') id: string, @Res() res: Response) {
    const loan = await this.loanModel.findOne({ _id: id, isDeleted: false }).populate('customerId');
    if (!loan) throw new NotFoundException('Loan account not found');

    const customer = loan.customerId as any;
    const html = this.pdfService.generateOverdueNoticeHtml(loan, customer);
    res.setHeader('Content-Type', 'text/html');
    return res.send(html);
  }

  @Get('loan/:id/nach-mandate')
  @ApiOperation({ summary: 'Stream printable NACH / ECS Debit Mandate Form' })
  async getNachMandatePdf(@Param('id') id: string, @Res() res: Response) {
    const loan = await this.loanModel.findOne({ _id: id, isDeleted: false }).populate('customerId');
    if (!loan) throw new NotFoundException('Loan account not found');

    const customer = loan.customerId as any;
    const html = this.pdfService.generateNachMandateHtml(loan, customer);
    res.setHeader('Content-Type', 'text/html');
    return res.send(html);
  }
}
