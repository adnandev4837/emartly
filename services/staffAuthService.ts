import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/database/prisma';
import { mailService } from './mailService';
import { auditLogService } from './auditLogService';

export interface RegisterSuperAdminInput {
  email: string;
  password: string;
  name: string;
  storeName: string;
}

export interface InviteStaffInput {
  name: string;
  email: string;
  roleId: string;
  inviterId?: string;
  inviterName?: string;
}

export const staffAuthService = {
  /**
   * Check if an Owner is already registered and verified.
   */
  async getSuperAdminStatus() {
    const owner = await prisma.user.findFirst({
      where: {
        OR: [
          { isSuperAdmin: true },
          { role: { name: { in: ['Owner', 'Super Admin'] } } },
        ],
      },
      include: { role: true },
    });

    if (!owner) {
      return { exists: false, isVerified: false, email: null };
    }

    return {
      exists: true,
      isVerified: Boolean(owner.emailVerified),
      email: owner.email,
      name: owner.name,
      createdAt: owner.createdAt,
    };
  },

  /**
   * Register the initial Owner (One-Time Setup).
   * Once an Owner exists and is verified, this is permanently locked.
   */
  async registerSuperAdmin(input: RegisterSuperAdminInput) {
    const normalizedEmail = input.email.toLowerCase().trim();

    // Check if an account with this email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      throw new Error('This email address is already registered. Please use a unique email address.');
    }

    // Ensure Owner role exists
    let ownerRole = await prisma.role.findFirst({
      where: { name: { in: ['Owner', 'Super Admin'] } },
    });

    if (!ownerRole) {
      ownerRole = await prisma.role.create({
        data: {
          name: 'Owner',
          description: 'Permanent unrestricted access to all store operations, finances, settings, staff, and roles (Store Owner).',
          isSystem: true,
        },
      });
    }

    // Password validation
    if (!input.password || input.password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    // Store Name validation
    if (!input.storeName || !input.storeName.trim()) {
      throw new Error('Store Name is required.');
    }

    const trimmedStoreName = input.storeName.trim();

    // Update or create StoreSettings with the configured store name
    const existingSettings = await prisma.storeSettings.findFirst();
    if (existingSettings) {
      await prisma.storeSettings.update({
        where: { id: existingSettings.id },
        data: {
          storeName: trimmedStoreName,
          storeEmail: normalizedEmail,
        },
      });
    } else {
      await prisma.storeSettings.create({
        data: {
          id: 'default-store-settings',
          storeName: trimmedStoreName,
          storeEmail: normalizedEmail,
        },
      });
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        name: input.name.trim(),
        roleId: ownerRole.id,
        isSuperAdmin: true,
        emailVerified: true,
        isActive: true,
        invitationStatus: 'ACCEPTED',
      },
      include: { role: true },
    });

    // Send confirmation email asynchronously
    mailService.sendVerificationEmail(
      normalizedEmail,
      verificationToken,
      input.name
    ).catch(() => {});

    // Audit log
    await auditLogService.log({
      userId: user.id,
      userName: user.name,
      action: 'OWNER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      details: { email: normalizedEmail, storeName: trimmedStoreName, verified: true },
    });

    return {
      success: true,
      message: 'Store Owner account created successfully.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.name,
        isSuperAdmin: true,
      },
      verificationToken,
    };
  },

  /**
   * Verify the Owner's email address using token.
   */
  async verifyEmail(token: string, email?: string) {
    if (!token) throw new Error('Verification token is required.');

    const whereClause: any = {
      emailVerificationToken: token,
      emailVerificationExpires: { gt: new Date() },
    };

    if (email) {
      whereClause.email = email.toLowerCase().trim();
    }

    const user = await prisma.user.findFirst({
      where: whereClause,
      include: { role: true },
    });

    if (!user) {
      throw new Error('Invalid or expired verification link. Please request a new verification link.');
    }

    // Activate the user
    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        isActive: true,
        emailVerificationToken: null,
        emailVerificationExpires: null,
      },
    });

    await auditLogService.log({
      userId: user.id,
      userName: user.name,
      action: 'EMAIL_VERIFIED',
      entityType: 'User',
      entityId: user.id,
      details: { email: user.email, isSuperAdmin: user.isSuperAdmin },
    });

    return { success: true, email: user.email, name: user.name };
  },

  /**
   * Invite a new Staff Member.
   */
  async inviteStaff(input: InviteStaffInput) {
    const normalizedEmail = input.email.toLowerCase().trim();

    // Check if email already in use
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new Error(`A user account with email "${normalizedEmail}" already exists.`);
    }

    // Role check
    const role = await prisma.role.findUnique({
      where: { id: input.roleId },
    });

    if (!role) {
      throw new Error('Selected role does not exist.');
    }

    if (role.name === 'Owner' || role.name === 'Super Admin') {
      throw new Error('Staff members cannot be assigned the Owner role.');
    }

    const invitationToken = crypto.randomBytes(32).toString('hex');
    const invitationExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Temporary unusable password until invitation is accepted
    const dummyHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        name: input.name.trim(),
        passwordHash: dummyHash,
        roleId: role.id,
        isSuperAdmin: false,
        isActive: true,
        emailVerified: false,
        invitationStatus: 'PENDING',
        invitationToken,
        invitationExpires,
      },
      include: { role: true },
    });

    const emailResult = await mailService.sendStaffInvitationEmail(
      normalizedEmail,
      invitationToken,
      role.name,
      input.inviterName
    );

    await auditLogService.log({
      userId: input.inviterId,
      userName: input.inviterName,
      action: 'STAFF_INVITED',
      entityType: 'User',
      entityId: user.id,
      details: { staffEmail: normalizedEmail, role: role.name },
    });

    return {
      success: true,
      user,
      invitationToken,
      actionUrl: emailResult.actionUrl,
    };
  },

  /**
   * Resend an invitation email.
   */
  async resendInvitation(userId: string, inviterName?: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!user) throw new Error('Staff member not found.');
    if (user.isSuperAdmin || user.role.name === 'Owner' || user.role.name === 'Super Admin') {
      throw new Error('Cannot invite Store Owner.');
    }
    if (user.invitationStatus === 'ACCEPTED') {
      throw new Error('This staff member has already accepted their invitation.');
    }

    const invitationToken = crypto.randomBytes(32).toString('hex');
    const invitationExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        invitationStatus: 'PENDING',
        invitationToken,
        invitationExpires,
      },
    });

    const emailResult = await mailService.sendStaffInvitationEmail(
      user.email,
      invitationToken,
      user.role.name,
      inviterName
    );

    return { success: true, invitationToken, actionUrl: emailResult.actionUrl };
  },

  /**
   * Revoke an invitation.
   */
  async revokeInvitation(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('Staff member not found.');
    const userRole = user.roleId ? await prisma.role.findUnique({ where: { id: user.roleId } }) : null;
    if (user.isSuperAdmin || userRole?.name === 'Owner' || userRole?.name === 'Super Admin') {
      throw new Error('Cannot revoke Store Owner.');
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        invitationStatus: 'REVOKED',
        invitationToken: null,
        invitationExpires: null,
      },
    });

    return { success: true };
  },

  /**
   * Accept an invitation and set password.
   */
  async acceptInvitation(token: string, password: string) {
    if (!token) throw new Error('Invitation token is required.');
    if (!password || password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    const user = await prisma.user.findFirst({
      where: {
        invitationToken: token,
        invitationStatus: 'PENDING',
        invitationExpires: { gt: new Date() },
      },
      include: { role: true },
    });

    if (!user) {
      throw new Error('Invalid or expired invitation link. Please ask your administrator to resend the invitation.');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        invitationStatus: 'ACCEPTED',
        emailVerified: true,
        isActive: true,
        invitationToken: null,
        invitationExpires: null,
      },
    });

    await auditLogService.log({
      userId: user.id,
      userName: user.name,
      action: 'STAFF_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      details: { email: user.email, role: user.role.name },
    });

    return { success: true, email: user.email, name: user.name };
  },

  /**
   * Request password reset token.
   */
  async requestPasswordReset(email: string) {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      // Return success anyway for security
      return { success: true, message: 'If an account exists, a reset link has been dispatched.' };
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: resetToken,
        resetPasswordExpires: resetExpires,
      },
    });

    const emailResult = await mailService.sendPasswordResetEmail(normalizedEmail, resetToken);

    return {
      success: true,
      message: 'Password reset link dispatched.',
      token: resetToken,
      actionUrl: emailResult.actionUrl,
    };
  },

  /**
   * Reset password with valid token.
   */
  async resetPassword(token: string, newPassword: string) {
    if (!token) throw new Error('Reset token is required.');
    if (!newPassword || newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpires: { gt: new Date() },
      },
    });

    if (!user) {
      throw new Error('Invalid or expired password reset link.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    await auditLogService.log({
      userId: user.id,
      userName: user.name,
      action: 'PASSWORD_RESET',
      entityType: 'User',
      entityId: user.id,
      details: { email: user.email },
    });

    return { success: true };
  },
};
