import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { KycAdapter } from '../../integrations/kyc/kyc.adapter';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

@ApiTags('KYC')
@ApiBearerAuth()
@Controller('kyc')
export class KycController {
  constructor(private readonly kycAdapter: KycAdapter) {}

  @Post('verify-pan')
  @RequirePermission('kyc:run')
  @ApiOperation({ summary: 'Verify PAN format and Cashfree Secure ID match' })
  async verifyPan(@Body('pan') pan: string, @Body('claimedName') claimedName: string) {
    return this.kycAdapter.verifyPan(pan, claimedName || 'Customer Name');
  }

  @Post('verify-aadhaar')
  @RequirePermission('kyc:run')
  @ApiOperation({ summary: 'Verify Aadhaar Verhoeff checksum and initiate Cashfree OKYC' })
  async verifyAadhaar(@Body('aadhaar') aadhaar: string) {
    return this.kycAdapter.verifyAadhaar(aadhaar);
  }

  @Post('verify-ifsc')
  @RequirePermission('kyc:run')
  @ApiOperation({ summary: 'Lookup Bank & Branch details via IFSC (Cashfree Secure ID)' })
  async verifyIfsc(@Body('ifsc') ifsc: string) {
    return this.kycAdapter.verifyIfsc(ifsc);
  }

  @Post('verify-bank')
  @RequirePermission('kyc:run')
  @ApiOperation({ summary: 'Verify borrower bank account & beneficiary name via Cashfree' })
  async verifyBankAccount(
    @Body('bankAccount') bankAccount: string,
    @Body('ifsc') ifsc: string,
    @Body('name') name?: string,
    @Body('phone') phone?: string
  ) {
    return this.kycAdapter.verifyBankAccount(bankAccount, ifsc, name, phone);
  }

  @Post('verify-rc')
  @RequirePermission('kyc:run')
  @ApiOperation({ summary: 'Verify vehicle RC owner, model & insurance via Cashfree' })
  async verifyVehicleRc(@Body('vehicleNumber') vehicleNumber: string) {
    return this.kycAdapter.verifyVehicleRc(vehicleNumber);
  }
}
