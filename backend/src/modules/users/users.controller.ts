import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import {
  UsersService,
  CreateUserDto,
  UpdateUserDto,
  CreateSalespersonDto,
} from './users.service';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Dedicated Salesperson Configuration Endpoints
   */
  @Post('salespersons')
  @ApiOperation({ summary: 'Super Admin creates a new Salesperson and sends email invitation' })
  @RequirePermission('users:salespersons')
  async createSalesperson(
    @Body() dto: CreateSalespersonDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    const data = await this.usersService.createSalesperson(dto, user);
    return { success: true, data };
  }

  @Get('salespersons')
  @ApiOperation({ summary: 'List all salespersons with active/inactive statistics' })
  @RequirePermission('users:salespersons')
  async listSalespersons(
    @CurrentUser() user: AuthenticatedUser,
    @Query('search') search?: string,
    @Query('status') status?: string
  ) {
    const data = await this.usersService.listSalespersons(user, search, status);
    return { success: true, data };
  }

  @Get('salespersons/config')
  @ApiOperation({ summary: 'Get current salesperson capacity limit configuration' })
  @RequirePermission('users:salespersons')
  async getSalespersonConfig(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.usersService.getSalespersonConfig(user);
    return { success: true, data };
  }

  @Put('salespersons/config')
  @ApiOperation({ summary: 'Configure the maximum number of salespersons allowed in the system' })
  @RequirePermission('users:salespersons')
  async updateSalespersonConfig(
    @Body() dto: { maxAllowedSalespersons?: number | null; allowUnlimited?: boolean },
    @CurrentUser() user: AuthenticatedUser
  ) {
    const data = await this.usersService.updateSalespersonConfig(dto, user);
    return { success: true, data };
  }

  @Patch('salespersons/:id/status')
  @ApiOperation({ summary: 'Activate or deactivate a salesperson account' })
  @RequirePermission('users:salespersons')
  async toggleSalespersonStatus(
    @Param('id') id: string,
    @Body('isActive') isActive: boolean,
    @CurrentUser() user: AuthenticatedUser
  ) {
    const data = await this.usersService.toggleSalespersonStatus(id, isActive, user);
    return { success: true, data };
  }

  @Post('salespersons/:id/reset-password')
  @ApiOperation({ summary: 'Trigger password reset instructions to salesperson email' })
  @RequirePermission('users:salespersons')
  async resetSalespersonPassword(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser
  ) {
    const data = await this.usersService.resetSalespersonPassword(id, user);
    return { success: true, data };
  }

  /**
   * General User Management
   */
  @Post()
  @ApiOperation({ summary: 'Create user (Super Admin Only)' })
  @RequirePermission('users:salespersons')
  async createUser(
    @Body() dto: CreateUserDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    const data = await this.usersService.createUser(dto, user);
    return { success: true, data };
  }

  @Get()
  @ApiOperation({ summary: 'List users based on scope' })
  @RequirePermission('users:salespersons')
  async listUsers(
    @CurrentUser() user: AuthenticatedUser,
    @Query('role') role?: string
  ) {
    const data = await this.usersService.listUsers(user, role);
    return { success: true, data };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID' })
  @RequirePermission('users:salespersons')
  async getUser(@Param('id') id: string) {
    const data = await this.usersService.getUserById(id);
    return { success: true, data };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update user demographic or status' })
  @RequirePermission('users:salespersons')
  async updateUser(
    @Param('id') id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser() user: AuthenticatedUser
  ) {
    const data = await this.usersService.updateUser(id, dto, user);
    return { success: true, data };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete user' })
  @RequirePermission('users:salespersons')
  async deleteUser(
    @Param('id') id: string,
    @Body('reason') reason: string,
    @CurrentUser() user: AuthenticatedUser
  ) {
    return this.usersService.softDeleteUser(id, user, reason || 'Administrative action');
  }
}
