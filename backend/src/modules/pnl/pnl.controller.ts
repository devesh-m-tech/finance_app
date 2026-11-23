import { Controller, Get, Query, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PnlService } from './pnl.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

@ApiTags('Profit & Loss')
@ApiBearerAuth()
@Controller('pnl')
export class PnlController {
  constructor(private readonly pnlService: PnlService) {}

  private assertSuperAdminOnly(user: any) {
    if (user.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException(
        'Profit & Loss reports and financial margin analytics are strictly restricted to Super Admin.'
      );
    }
  }

  @Get()
  @RequirePermission('pnl:read')
  @ApiOperation({ summary: 'Get monthly or custom period Profit & Loss statement (Super Admin Only)' })
  getPnl(
    @CurrentUser() user: any,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    this.assertSuperAdminOnly(user);
    const branchId = user.roles?.includes('SUPER_ADMIN') ? undefined : user.branchId;
    return this.pnlService.calculatePnl(startDate, endDate, branchId);
  }

  @Get('monthly-trend')
  @RequirePermission('pnl:read')
  @ApiOperation({ summary: 'Get monthly historical P&L trend (Super Admin Only)' })
  getMonthlyPnlTrend(
    @CurrentUser() user: any,
    @Query('months') months?: string
  ) {
    this.assertSuperAdminOnly(user);
    const branchId = user.roles?.includes('SUPER_ADMIN') ? undefined : user.branchId;
    const count = months ? parseInt(months, 10) : 12;
    return this.pnlService.getMonthlyPnlTrend(count, branchId);
  }

  @Get('by-loan-type')
  @RequirePermission('pnl:read')
  @ApiOperation({ summary: 'Get overall cumulative P&L across all loan types (Super Admin Only)' })
  getOverallPnlByLoanType(@CurrentUser() user: any) {
    this.assertSuperAdminOnly(user);
    const branchId = user.roles?.includes('SUPER_ADMIN') ? undefined : user.branchId;
    return this.pnlService.getOverallPnlByLoanType(branchId);
  }
}
