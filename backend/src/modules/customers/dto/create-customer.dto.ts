import { IsString, IsNotEmpty, IsEnum, IsOptional, ValidateNested, IsObject, Matches } from 'class-validator';
import { Type } from 'class-transformer';

export class AddressDto {
  @IsString()
  @IsNotEmpty()
  line1: string;

  @IsString()
  @IsOptional()
  line2?: string;

  @IsString()
  @IsNotEmpty()
  city: string;

  @IsString()
  @IsNotEmpty()
  state: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{6}$/, { message: 'Pincode must be 6 digits' })
  pincode: string;

  @IsString()
  @IsOptional()
  landmark?: string;
}

export class BankAccountDto {
  @IsString()
  @IsOptional()
  accountNumber?: string;

  @IsString()
  @IsOptional()
  ifsc?: string;

  @IsString()
  @IsOptional()
  bankName?: string;

  @IsString()
  @IsOptional()
  branch?: string;
}

export class GuarantorDto {
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{10}$/, { message: 'Guarantor mobile must be 10 digits' })
  mobile: string;

  @IsString()
  @IsNotEmpty()
  relationship: string;

  @ValidateNested()
  @Type(() => AddressDto)
  @IsNotEmpty()
  address: AddressDto;

  @IsString()
  @IsOptional()
  aadhaarNumber?: string;

  @IsString()
  @IsOptional()
  panNumber?: string;

  @IsString()
  @IsOptional()
  voterId?: string;

  @ValidateNested()
  @Type(() => BankAccountDto)
  @IsOptional()
  bankAccount?: BankAccountDto;

  @IsObject()
  @IsOptional()
  biometrics?: Record<string, any>;
}

export class CreateCustomerDto {
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{10}$/, { message: 'Mobile must be 10 digits' })
  mobile: string;

  @IsString()
  @IsNotEmpty()
  dob: string;

  @IsEnum(['MALE', 'FEMALE', 'OTHER'])
  gender: string;

  @ValidateNested()
  @Type(() => AddressDto)
  @IsNotEmpty()
  address: AddressDto;

  @IsString()
  @IsOptional()
  @Matches(/^\d{12}$/, { message: 'Aadhaar must be 12 digits' })
  aadhaarNumber?: string;

  @IsString()
  @IsOptional()
  @Matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, { message: 'Invalid PAN format' })
  panNumber?: string;

  @IsString()
  @IsOptional()
  voterId?: string;

  @IsOptional()
  chequeNumbers?: string[];

  @ValidateNested()
  @Type(() => BankAccountDto)
  @IsOptional()
  bankAccount?: BankAccountDto;

  @IsString()
  @IsOptional()
  assignedRouteId?: string;

  @IsString()
  @IsOptional()
  assignedTo?: string;

  @ValidateNested()
  @Type(() => GuarantorDto)
  @IsOptional()
  guarantor?: GuarantorDto;

  @IsObject()
  @IsOptional()
  biometrics?: Record<string, any>;

  @IsOptional()
  documents?: Array<Record<string, any>>;

  @IsObject()
  @IsOptional()
  customFields?: Record<string, any>;
}

export class UpdateCustomerDto {
  @IsString()
  @IsOptional()
  fullName?: string;

  @IsString()
  @IsOptional()
  @Matches(/^\d{10}$/, { message: 'Mobile must be 10 digits' })
  mobile?: string;

  @IsString()
  @IsOptional()
  dob?: string;

  @IsEnum(['MALE', 'FEMALE', 'OTHER'])
  @IsOptional()
  gender?: string;

  @ValidateNested()
  @Type(() => AddressDto)
  @IsOptional()
  address?: AddressDto;

  @IsString()
  @IsOptional()
  voterId?: string;

  @IsOptional()
  chequeNumbers?: string[];

  @ValidateNested()
  @Type(() => BankAccountDto)
  @IsOptional()
  bankAccount?: BankAccountDto;

  @IsString()
  @IsOptional()
  assignedRouteId?: string;

  @IsString()
  @IsOptional()
  assignedTo?: string;

  @ValidateNested()
  @Type(() => GuarantorDto)
  @IsOptional()
  guarantor?: GuarantorDto;

  @IsObject()
  @IsOptional()
  biometrics?: Record<string, any>;

  @IsOptional()
  documents?: Array<Record<string, any>>;

  @IsObject()
  @IsOptional()
  customFields?: Record<string, any>;
}

export class VerifyCustomerDto {
  @IsEnum(['VERIFIED', 'REJECTED'])
  action: 'VERIFIED' | 'REJECTED';

  @IsString()
  @IsOptional()
  reason?: string;
}

export class AddDocumentDto {
  @IsString()
  @IsNotEmpty()
  docType: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  fileKey: string;

  @IsString()
  @IsNotEmpty()
  fileUrl: string;

  @IsString()
  @IsNotEmpty()
  mimeType: string;
}
