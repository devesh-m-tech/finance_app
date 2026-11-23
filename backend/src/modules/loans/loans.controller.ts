import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { LoansService } from './loans.service';
import { CreateLoanDto, UpdateLoanDto, PreviewLoanDto, ApproveLoanDto } from './dto/create-loan.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

@ApiTags('Loans')
@ApiBearerAuth()
@Controller('loans')
export class LoansController {
  constructor(private readonly loansService: LoansService) {}

  @Post('preview')
  @ApiOperation({ summary: 'Calculate loan schedule and repayment preview' })
  preview(@Body() dto: PreviewLoanDto) {
    return this.loansService.preview(dto);
  }

  @Get('categories/summary')
  @RequirePermission('loans.daily:read')
  @ApiOperation({ summary: 'Get category-wise loan metrics and portfolio overview' })
  getCategoriesSummary(@CurrentUser() user: any) {
    return this.loansService.getCategoriesSummary(user);
  }

  @Post()
  @RequirePermission('loans.daily:create')
  @ApiOperation({ summary: 'Create a new loan application' })
  @ApiResponse({ status: 201, description: 'Loan application created' })
  create(@Body() dto: CreateLoanDto, @CurrentUser() user: any) {
    return this.loansService.create(dto, user);
  }

  @Get()
  @RequirePermission('loans.daily:read')
  @ApiOperation({ summary: 'List loans directory with category filter and search' })
  findAll(
    @CurrentUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('routeId') routeId?: string,
    @Query('search') search?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc'
  ) {
    return this.loansService.findAll(user, { page, limit, category, status, routeId, search, sortBy, sortOrder });
  }

  @Get(':id')
  @RequirePermission('loans.daily:read')
  @ApiOperation({ summary: 'Get full loan details, financial summary, and repayment ledger' })
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.loansService.findOne(id, user);
  }

  @Put(':id')
  @RequirePermission('loans.daily:create')
  @ApiOperation({ summary: 'Update loan metadata and configuration' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateLoanDto,
    @CurrentUser() user: any
  ) {
    return this.loansService.update(id, dto, user);
  }

  @Delete(':id')
  @RequirePermission('loans.daily:create')
  @ApiOperation({ summary: 'Soft-delete loan application if not yet disbursed' })
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.loansService.remove(id, user);
  }

  @Get(':id/schedule')
  @RequirePermission('loans.daily:read')
  @ApiOperation({ summary: 'Get real-time derived amortization schedule' })
  getSchedule(@Param('id') id: string, @CurrentUser() user: any) {
    return this.loansService.getSchedule(id, user);
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('loans.daily:approve')
  @ApiOperation({ summary: 'Approve a loan application (Maker-Checker enforced)' })
  approve(
    @Param('id') id: string,
    @Body() dto: ApproveLoanDto,
    @CurrentUser() user: any
  ) {
    return this.loansService.approve(id, dto, user);
  }

  @Post(':id/disburse')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('loans.daily:disburse')
  @ApiOperation({ summary: 'Disburse an approved loan and activate repayment schedule' })
  disburse(@Param('id') id: string, @CurrentUser() user: any) {
    return this.loansService.disburse(id, user);
  }

  @Post(':id/settle-collateral')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('loans.daily:approve')
  @ApiOperation({ summary: 'Release collateral (Gold/Vehicle/Property) after loan payoff' })
  settleCollateral(@Param('id') id: string, @CurrentUser() user: any) {
    return this.loansService.settleCollateral(id, user);
  }
}
