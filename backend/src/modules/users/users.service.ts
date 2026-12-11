import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { User } from './user.schema';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { SettingsService } from '../settings/settings.service';
import { EmailAdapter } from '../../integrations/email/email.adapter';
import { SmsAdapter } from '../../integrations/sms/sms.adapter';

export interface CreateUserDto {
  username: string;
  email?: string;
  password: string;
  fullName: string;
  mobile: string;
  role: 'SUPER_ADMIN' | 'MANAGER' | 'SALESPERSON';
  branchId?: string;
  pin?: string;
}

export interface UpdateUserDto {
  fullName?: string;
  mobile?: string;
  email?: string;
  branchId?: string;
  isActive?: boolean;
  password?: string;
  pin?: string;
}

export interface CreateSalespersonDto {
  fullName: string;
  email?: string;
  mobile: string;
  branchId?: string;
  customPermissions?: string[];
  sendInviteEmail?: boolean;
  sendSms?: boolean;
  initialPassword?: string;
  initialPin?: string;
}

export interface UpdateSalespersonDto {
  fullName?: string;
  mobile?: string;
  branchId?: string;
  customPermissions?: string[];
  isActive?: boolean;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
    private readonly settingsService: SettingsService,
    private readonly emailAdapter: EmailAdapter,
    private readonly smsAdapter: SmsAdapter,
  ) {}

  /**
   * Only the Super Admin can create accounts.
   */
  async createUser(dto: CreateUserDto, currentUser: AuthenticatedUser) {
    if (currentUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException(
        'Only the Super Admin is authorized to create user accounts.'
      );
    }

    const usernameLower = dto.username.toLowerCase().trim();
    const existingUsername = await this.userModel.findOne({ username: usernameLower }).exec();
    if (existingUsername) {
      throw new BadRequestException(`Username '${dto.username}' already exists`);
    }

    if (dto.email) {
      const emailLower = dto.email.toLowerCase().trim();
      const existingEmail = await this.userModel.findOne({ email: emailLower, deletedAt: null }).exec();
      if (existingEmail) {
        throw new BadRequestException(`Email '${dto.email}' is already registered`);
      }
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(dto.password, salt);
    let pinHash: string | undefined = undefined;

    if (dto.pin) {
      pinHash = await bcrypt.hash(dto.pin, salt);
    }

    const user = new this.userModel({
      username: usernameLower,
      email: dto.email ? dto.email.toLowerCase().trim() : undefined,
      passwordHash,
      pinHash,
      fullName: dto.fullName,
      mobile: dto.mobile,
      role: dto.role,
      branchId: dto.branchId || currentUser.branchId || null,
      isActive: true,
      isEmailVerified: true,
      permissionsVersion: 1,
      createdBy: new Types.ObjectId(currentUser.userId),
    });

    return user.save();
  }

  /**
   * Salesperson Configuration Module:
   * Super Admin creates a Salesperson account, validates limits, saves credentials,
   * and automatically sends email invitation with Google Play Store download link.
   */
  async createSalesperson(dto: CreateSalespersonDto, currentUser: AuthenticatedUser) {
    if (currentUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException(
        'Only the Super Admin is authorized to create salesperson accounts.'
      );
    }

    if (!dto.fullName?.trim() || !dto.mobile?.trim()) {
      throw new BadRequestException('Full name and mobile number are required.');
    }

    const cleanMobile = dto.mobile.replace(/[^0-9]/g, '');
    if (cleanMobile.length < 10) {
      throw new BadRequestException('Please enter a valid 10-digit mobile number for SMS.');
    }

    let emailLower: string | undefined = dto.email?.trim() ? dto.email.toLowerCase().trim() : undefined;
    if (emailLower) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailLower)) {
        throw new BadRequestException('Invalid email address format.');
      }

      const existingEmail = await this.userModel.findOne({ email: emailLower, deletedAt: null }).exec();
      if (existingEmail) {
        throw new BadRequestException(`A user with email '${dto.email}' already exists.`);
      }
    }

    // Check configurable salesperson limits
    const config = await this.settingsService.getSetting('salesperson_config', {
      maxAllowedSalespersons: null,
      allowUnlimited: true,
    });

    if (!config.allowUnlimited && config.maxAllowedSalespersons !== null && config.maxAllowedSalespersons !== undefined) {
      const currentCount = await this.userModel.countDocuments({
        role: 'SALESPERSON',
        deletedAt: null,
      });

      if (currentCount >= config.maxAllowedSalespersons) {
        throw new BadRequestException(
          `Salesperson creation limit of ${config.maxAllowedSalespersons} reached. Please update the allowed salesperson limit in Super Admin Configuration.`
        );
      }
    }

    // Generate clean unique username (Login ID)
    const nameSlug = dto.fullName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'agent';
    const baseUsername = emailLower
      ? emailLower.split('@')[0].replace(/[^a-z0-9]/g, '')
      : `${nameSlug}${cleanMobile.slice(-4)}`;
    let finalUsername = baseUsername || `agent${cleanMobile.slice(-4)}`;
    let counter = 1;
    while (await this.userModel.findOne({ username: finalUsername }).exec()) {
      finalUsername = `${baseUsername}${counter++}`;
    }

    if (!emailLower) {
      emailLower = `${finalUsername}@shriamudha.com`;
    }

    // Generate readable SMS-friendly temporary password & 4-digit PIN
    const activationToken = crypto.randomBytes(24).toString('hex');
    const activationExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const plainPassword = dto.initialPassword?.trim() || `Shri@${1000 + crypto.randomInt(9000)}`;
    const plainPin = dto.initialPin?.trim() || `${1000 + crypto.randomInt(9000)}`;

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(plainPassword, salt);
    const pinHash = await bcrypt.hash(plainPin, salt);

    const salesperson = new this.userModel({
      username: finalUsername,
      email: emailLower,
      fullName: dto.fullName.trim(),
      mobile: dto.mobile.trim(),
      role: 'SALESPERSON',
      branchId: dto.branchId || currentUser.branchId || null,
      passwordHash,
      pinHash,
      isActive: true,
      isEmailVerified: true,
      activationToken,
      activationExpiresAt,
      customPermissions: dto.customPermissions || [],
      permissionsVersion: 1,
      createdBy: new Types.ObjectId(currentUser.userId),
    });

    const saved = await salesperson.save();

    // Automatically dispatch normal SMS with Login ID and Password
    let smsStatus = 'SKIPPED';
    let smsMessage = '';
    if (dto.sendSms !== false) {
      const smsRes = await this.smsAdapter.sendSalespersonCredentialsSms({
        mobile: saved.mobile,
        fullName: saved.fullName,
        username: saved.username,
        password: plainPassword,
        pin: plainPin,
      });
      smsStatus = smsRes.status;
      smsMessage = smsRes.text;
    }

    // Optionally also dispatch email invitation if email was provided
    let emailStatus = 'SKIPPED';
    if (dto.sendInviteEmail && dto.email?.trim()) {
      try {
        const mailRes = await this.emailAdapter.sendSalespersonInvitation({
          fullName: saved.fullName,
          email: saved.email!,
          mobile: saved.mobile,
          activationToken,
        });
        emailStatus = mailRes.status;
      } catch (err: any) {
        emailStatus = `FAILED: ${err.message}`;
      }
    }

    return {
      salesperson: {
        id: saved._id.toString(),
        username: saved.username,
        email: saved.email,
        fullName: saved.fullName,
        mobile: saved.mobile,
        role: saved.role,
        branchId: saved.branchId,
        isActive: saved.isActive,
        createdAt: (saved as any).createdAt,
      },
      credentials: {
        username: saved.username,
        password: plainPassword,
        pin: plainPin,
      },
      smsStatus,
      smsMessage,
      activationToken,
      emailInvitationStatus: emailStatus,
      message: `Salesperson '${saved.fullName}' created. Login ID (${saved.username}) and Password dispatched via SMS to ${saved.mobile}.`,
    };
  }

  /**
   * Lists all salespersons with active/inactive counts and creation history.
   */
  async listSalespersons(currentUser: AuthenticatedUser, search?: string, statusFilter?: string) {
    const filter: any = { role: 'SALESPERSON', deletedAt: null };

    if (currentUser.role === 'MANAGER' && currentUser.branchId) {
      filter.branchId = currentUser.branchId;
    }

    if (statusFilter === 'ACTIVE') filter.isActive = true;
    if (statusFilter === 'INACTIVE') filter.isActive = false;

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ fullName: regex }, { email: regex }, { mobile: regex }, { username: regex }];
    }

    const [salespersons, totalCount, activeCount, inactiveCount, config] = await Promise.all([
      this.userModel
        .find(filter)
        .select('-passwordHash -pinHash')
        .populate('branchId', 'name code city')
        .sort({ createdAt: -1 })
        .exec(),
      this.userModel.countDocuments({ role: 'SALESPERSON', deletedAt: null }),
      this.userModel.countDocuments({ role: 'SALESPERSON', isActive: true, deletedAt: null }),
      this.userModel.countDocuments({ role: 'SALESPERSON', isActive: false, deletedAt: null }),
      this.settingsService.getSetting('salesperson_config', {
        maxAllowedSalespersons: null,
        allowUnlimited: true,
      }),
    ]);

    return {
      summary: {
        totalSalespersons: totalCount,
        activeSalespersons: activeCount,
        inactiveSalespersons: inactiveCount,
        maxAllowedSalespersons: config.maxAllowedSalespersons,
        allowUnlimited: config.allowUnlimited,
      },
      salespersons,
    };
  }

  /**
   * Toggles activation status of a salesperson account.
   * If deactivated, immediately invalidates any active session.
   */
  async toggleSalespersonStatus(id: string, isActive: boolean, currentUser: AuthenticatedUser) {
    if (currentUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException(
        'Only the Super Admin is authorized to activate or deactivate salesperson accounts.'
      );
    }

    const user = await this.userModel.findById(id).exec();
    if (!user || user.deletedAt) {
      throw new NotFoundException(`Salesperson with ID ${id} not found.`);
    }

    if (user.role !== 'SALESPERSON') {
      throw new BadRequestException('This endpoint is dedicated to Salesperson accounts.');
    }

    user.isActive = isActive;
    user.permissionsVersion += 1; // Invalidate all active JWT tokens immediately

    await user.save();

    return {
      success: true,
      message: `Salesperson ${user.fullName} (${user.email}) has been ${
        isActive ? 'activated' : 'deactivated'
      }.`,
      user: {
        id: user._id.toString(),
        fullName: user.fullName,
        email: user.email,
        isActive: user.isActive,
      },
    };
  }

  /**
   * Triggers a secure password reset email for a salesperson.
   */
  async resetSalespersonPassword(id: string, currentUser: AuthenticatedUser) {
    if (currentUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException(
        'Only the Super Admin is authorized to reset salesperson passwords.'
      );
    }

    const user = await this.userModel.findById(id).exec();
    if (!user || user.deletedAt) {
      throw new NotFoundException(`Salesperson with ID ${id} not found.`);
    }

    const plainPassword = `Shri@${1000 + crypto.randomInt(9000)}`;
    const plainPin = `${1000 + crypto.randomInt(9000)}`;
    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(plainPassword, salt);
    user.pinHash = await bcrypt.hash(plainPin, salt);
    user.permissionsVersion += 1;
    await user.save();

    const smsRes = await this.smsAdapter.sendSalespersonCredentialsSms({
      mobile: user.mobile,
      fullName: user.fullName,
      username: user.username,
      password: plainPassword,
      pin: plainPin,
      isReset: true,
    });

    return {
      success: true,
      credentials: {
        username: user.username,
        password: plainPassword,
        pin: plainPin,
      },
      smsMessage: smsRes.text,
      smsStatus: smsRes.status,
      message: `New credentials dispatched via SMS to ${user.mobile}.`,
    };
  }

  /**
   * Super Admin configuration: gets salesperson capacity limits.
   */
  async getSalespersonConfig(currentUser: AuthenticatedUser) {
    if (currentUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admin can access salesperson configuration.');
    }

    const config = await this.settingsService.getSetting('salesperson_config', {
      maxAllowedSalespersons: null,
      allowUnlimited: true,
    });

    const currentCount = await this.userModel.countDocuments({
      role: 'SALESPERSON',
      deletedAt: null,
    });

    return {
      config,
      currentCount,
    };
  }

  /**
   * Super Admin configuration: updates salesperson capacity limits.
   */
  async updateSalespersonConfig(
    dto: { maxAllowedSalespersons?: number | null; allowUnlimited?: boolean },
    currentUser: AuthenticatedUser
  ) {
    if (currentUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admin can configure salesperson limits.');
    }

    const updated = await this.settingsService.setSetting('salesperson_config', {
      maxAllowedSalespersons: dto.allowUnlimited ? null : dto.maxAllowedSalespersons ?? null,
      allowUnlimited: dto.allowUnlimited !== undefined ? dto.allowUnlimited : dto.maxAllowedSalespersons === null,
    }, 'Salesperson account capacity limit configured by Super Admin');

    return {
      success: true,
      config: updated.value,
      message: 'Salesperson limit configuration saved successfully.',
    };
  }

  async listUsers(currentUser: AuthenticatedUser, roleFilter?: string) {
    const query: any = { deletedAt: null };

    if (currentUser.role === 'MANAGER') {
      // Manager can view Salespersons to monitor operational team
      query.role = 'SALESPERSON';
      if (currentUser.branchId) {
        query.branchId = currentUser.branchId;
      }
    } else if (roleFilter) {
      query.role = roleFilter;
    }

    return this.userModel
      .find(query)
      .select('-passwordHash -pinHash')
      .populate('branchId', 'name code city')
      .exec();
  }

  async getUserById(id: string) {
    const user = await this.userModel
      .findById(id)
      .select('-passwordHash -pinHash')
      .populate('branchId', 'name code city')
      .exec();

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  async updateUser(
    id: string,
    dto: UpdateUserDto,
    currentUser: AuthenticatedUser
  ) {
    if (currentUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only the Super Admin is authorized to edit user records.');
    }

    const targetUser = await this.userModel.findById(id).exec();
    if (!targetUser) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    // Protect last active Super Admin
    if (
      targetUser.role === 'SUPER_ADMIN' &&
      dto.isActive === false &&
      targetUser.isActive === true
    ) {
      const activeSuperAdmins = await this.userModel.countDocuments({
        role: 'SUPER_ADMIN',
        isActive: true,
        deletedAt: null,
      });

      if (activeSuperAdmins <= 1) {
        throw new BadRequestException(
          'Cannot deactivate the only remaining active Super Admin in the system'
        );
      }
    }

    if (dto.fullName) targetUser.fullName = dto.fullName;
    if (dto.mobile) targetUser.mobile = dto.mobile;
    if (dto.email) targetUser.email = dto.email.toLowerCase().trim();
    if (dto.branchId) (targetUser as any).branchId = dto.branchId;
    if (dto.isActive !== undefined) {
      targetUser.isActive = dto.isActive;
      targetUser.permissionsVersion += 1;
    }

    if (dto.password) {
      const salt = await bcrypt.genSalt(10);
      targetUser.passwordHash = await bcrypt.hash(dto.password, salt);
      targetUser.permissionsVersion += 1; // Invalidate active JWT sessions
    }

    if (dto.pin) {
      const salt = await bcrypt.genSalt(10);
      targetUser.pinHash = await bcrypt.hash(dto.pin, salt);
    }

    await targetUser.save();
    return this.getUserById(id);
  }

  async softDeleteUser(id: string, currentUser: AuthenticatedUser, reason: string) {
    if (currentUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admin can delete users');
    }

    const targetUser = await this.userModel.findById(id).exec();
    if (!targetUser) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (targetUser.role === 'SUPER_ADMIN') {
      throw new BadRequestException('Super Admin accounts cannot be deleted');
    }

    await (targetUser as any).softDelete(currentUser.userId, reason);
    return { success: true, message: `User ${targetUser.username} deleted successfully` };
  }
}
