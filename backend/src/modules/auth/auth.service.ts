import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User } from '../users/user.schema';
import { PermissionsService } from '../permissions/permissions.service';

export interface LoginDto {
  username?: string;
  email?: string;
  password?: string;
  pin?: string;
  deviceId?: string;
}

export interface ActivateAccountDto {
  token: string;
  newPassword: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
    private jwtService: JwtService,
    private configService: ConfigService,
    private permissionsService: PermissionsService
  ) {}

  async login(dto: LoginDto) {
    const identifier = (dto.username || dto.email || '').toLowerCase().trim();
    const digitsOnly = identifier.replace(/[^0-9]/g, '');
    if (!identifier) {
      throw new BadRequestException('Username, email, or mobile is required for login');
    }

    const orClauses: any[] = [{ username: identifier }, { email: identifier }];
    if (digitsOnly.length >= 10) {
      orClauses.push({ mobile: { $regex: `${digitsOnly.slice(-10)}$` } });
    }

    const user = await this.userModel
      .findOne({
        $or: orClauses,
        deletedAt: null,
      })
      .populate('branchId', 'name code city')
      .exec();

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException(
        'Your account has been deactivated. Please contact the Super Admin.'
      );
    }

    if (dto.password) {
      const match = await bcrypt.compare(dto.password, user.passwordHash);
      if (!match) {
        throw new UnauthorizedException('Invalid username or password');
      }
    } else if (dto.pin) {
      if (!user.pinHash) {
        throw new BadRequestException('PIN authentication not configured for this user');
      }
      const match = await bcrypt.compare(dto.pin, user.pinHash);
      if (!match) {
        throw new UnauthorizedException('Invalid 4-digit PIN');
      }
    } else {
      throw new BadRequestException('Password or PIN is required for login');
    }

    // Update login timestamp & device
    user.lastLoginAt = new Date();
    if (dto.deviceId) user.deviceId = dto.deviceId;
    await user.save();

    const { permissions, restrictions } =
      await this.permissionsService.getEffectivePermissions(
        user.role,
        user._id.toString()
      );

    const payload = {
      sub: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
      branchId: (user.branchId as any)?._id?.toString() || user.branchId?.toString() || null,
      permissionsVersion: user.permissionsVersion,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('jwt.accessSecret'),
      expiresIn: this.configService.get<string>('jwt.accessExpiration'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('jwt.refreshSecret'),
      expiresIn: this.configService.get<string>('jwt.refreshExpiration'),
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user._id.toString(),
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        mobile: user.mobile,
        role: user.role,
        branch: user.branchId,
        permissionsVersion: user.permissionsVersion,
      },
      permissions,
      restrictions,
    };
  }

  /**
   * Secure account activation:
   * Salesperson sets their password using the activation token received in the invitation email.
   */
  async activateAccount(dto: ActivateAccountDto) {
    if (!dto.token || !dto.newPassword) {
      throw new BadRequestException('Activation token and new password are required.');
    }

    if (dto.newPassword.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters.');
    }

    const user = await this.userModel.findOne({
      activationToken: dto.token,
      deletedAt: null,
    }).exec();

    if (!user) {
      throw new NotFoundException('Invalid or expired activation link.');
    }

    if (user.activationExpiresAt && user.activationExpiresAt < new Date()) {
      throw new BadRequestException('This activation link has expired. Please ask Super Admin to resend an invite.');
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(dto.newPassword, salt);
    user.isEmailVerified = true;
    user.isActive = true;
    user.activationToken = undefined;
    user.activationExpiresAt = undefined;
    user.permissionsVersion += 1;

    await user.save();

    return {
      success: true,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      message: 'Account activated successfully! You can now log into the application with your registered email and password.',
    };
  }

  /**
   * Logs out user and invalidates active JWT sessions.
   */
  async logout(userId: string) {
    const user = await this.userModel.findById(userId).exec();
    if (user) {
      user.permissionsVersion += 1; // Invalidates active access tokens
      await user.save();
    }
    return {
      success: true,
      message: 'Successfully logged out.',
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
      });

      const user = await this.userModel.findById(payload.sub).exec();
      if (!user || !user.isActive || user.deletedAt) {
        throw new UnauthorizedException('User account no longer valid or deactivated');
      }

      const newPayload = {
        sub: user._id.toString(),
        username: user.username,
        email: user.email,
        role: user.role,
        branchId: user.branchId?.toString() || null,
        permissionsVersion: user.permissionsVersion,
      };

      const accessToken = this.jwtService.sign(newPayload, {
        secret: this.configService.get<string>('jwt.accessSecret'),
        expiresIn: this.configService.get<string>('jwt.accessExpiration'),
      });

      const newRefreshToken = this.jwtService.sign(newPayload, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
        expiresIn: this.configService.get<string>('jwt.refreshExpiration'),
      });

      const { permissions, restrictions } =
        await this.permissionsService.getEffectivePermissions(
          user.role,
          user._id.toString()
        );

      return {
        accessToken,
        refreshToken: newRefreshToken,
        permissionsVersion: user.permissionsVersion,
        permissions,
        restrictions,
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }
}
