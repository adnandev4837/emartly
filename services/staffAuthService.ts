import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/database/prisma';
import { mailService } from './mailService';
import { auditLogService } from './auditLogService';
import { storeService, StoreError } from './storeService';
import { calculateTrialEndsAt, getDefaultTrialDays, validateStoreSlug } from '@/lib/stores/storeHelpers';
import { calculateFreePlanEndsAt } from '@/lib/billingHelpers';
import { billingService } from '@/lib/billing';

export interface RegisterSuperAdminInput {
  email: string;
  password: string;
  name: string;
  storeName: string;
  storeSlug?: string;
  trialDays?: number;
}

export interface InviteStaffInput {
  name: string;
  email: string;
  roleId: string;
  storeId?: string | null;
  inviterId?: string;
  inviterName?: string;
}

export const staffAuthService = {
  /**
   * Check if a Store Owner is already registered and verified.
   */
  async getSuperAdminStatus() {
    const owner = await prisma.user.findFirst({
      where: {
        OR: [
          { role: { name: { in: ['Owner', 'Super Admin'] } } },
          { storeMembers: { some: { role: 'OWNER' } } },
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
   * Register a Store Owner and create their Store + StoreMember (OWNER) record.
   * Enforces one-store-per-user and validates/normalizes the store slug.
   */
  async registerSuperAdmin(input: RegisterSuperAdminInput) {
    const normalizedEmail = input.email.toLowerCase().trim();

    if (!input.name || !input.name.trim()) {
      throw new StoreError('Full Name is required.', 400, 'NAME_REQUIRED');
    }

    // Password validation
    if (!input.password || input.password.length < 8) {
      throw new StoreError('Password must be at least 8 characters long.', 400, 'WEAK_PASSWORD');
    }

    // Store Name validation
    if (!input.storeName || !input.storeName.trim()) {
      throw new StoreError('Store Name is required.', 400, 'STORE_NAME_REQUIRED');
    }

    const trimmedStoreName = input.storeName.trim();
    const rawSlugSource = input.storeSlug?.trim() ? input.storeSlug : trimmedStoreName;
    const slugValidation = validateStoreSlug(rawSlugSource);
    if (!slugValidation.valid) {
      throw new StoreError(slugValidation.error || 'Invalid store slug.', 400, 'INVALID_SLUG');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const trialDays = input.trialDays ?? getDefaultTrialDays();
    const trialEndsAt = calculateTrialEndsAt(trialDays);

    const { user, store, membership } = await prisma.$transaction(async (tx) => {
      // Check if an account with this email already exists
      const existingUser = await tx.user.findUnique({
        where: { email: normalizedEmail },
        include: {
          storeMembers: {
            include: { store: { select: { name: true, slug: true } } },
            take: 1,
          },
        },
      });

      if (existingUser) {
        const existingStore = existingUser.storeMembers?.[0]?.store;
        if (existingStore) {
          throw new StoreError(
            `This email address is already registered and belongs to store "${existingStore.name}" (${existingStore.slug}). Each account is currently limited to one store.`,
            409,
            'USER_ALREADY_HAS_STORE'
          );
        }
        throw new StoreError(
          'This email address is already registered. Please log in instead.',
          409,
          'EMAIL_EXISTS'
        );
      }

      // Check slug availability inside transaction
      const existingSlug = await tx.store.findUnique({
        where: { slug: slugValidation.slug },
        select: { id: true },
      });

      if (existingSlug) {
        throw new StoreError(
          `Store URL slug "${slugValidation.slug}" is already taken. Please choose another.`,
          409,
          'SLUG_TAKEN'
        );
      }

      // Ensure Owner role exists
      let ownerRole = await tx.role.findFirst({
        where: { name: { in: ['Owner', 'Super Admin'] } },
      });

      if (!ownerRole) {
        ownerRole = await tx.role.create({
          data: {
            name: 'Owner',
            description: 'Permanent unrestricted access to all store operations, finances, settings, staff, and roles (Store Owner).',
            isSystem: true,
          },
        });
      }

      const createdUser = await tx.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          name: input.name.trim(),
          roleId: ownerRole.id,
          isSuperAdmin: false,
          emailVerified: true,
          isActive: true,
          invitationStatus: 'ACCEPTED',
        },
        include: { role: true },
      });

      const defaultPlan = await billingService.getDefaultSignupPlan(tx);
      const isDefaultFree = defaultPlan?.billingType === 'FREE';
      const initialTrialEndsAt = defaultPlan
        ? isDefaultFree
          ? calculateFreePlanEndsAt(
              defaultPlan.freeDurationValue,
              defaultPlan.freeDurationUnit
            )
          : calculateTrialEndsAt(defaultPlan.trialDays || trialDays)
        : trialEndsAt;

      const createdStore = await tx.store.create({
        data: {
          name: trimmedStoreName,
          slug: slugValidation.slug,
          planId: defaultPlan?.id || null,
          planTier: isDefaultFree ? 'FREE' : 'TRIAL',
          subscriptionStatus: 'TRIALING',
          trialEndsAt: initialTrialEndsAt,
          hasUsedFreePlan: isDefaultFree,
          isSuspended: false,
        },
      });

      const createdMembership = await tx.storeMember.create({
        data: {
          userId: createdUser.id,
          storeId: createdStore.id,
          role: 'OWNER',
        },
      });

      await tx.storeSettings.create({
        data: {
          storeId: createdStore.id,
          storeName: trimmedStoreName,
          storeEmail: normalizedEmail,
        },
      });

      return {
        user: createdUser,
        store: createdStore,
        membership: createdMembership,
      };
    });

    // Send confirmation email asynchronously
    mailService.sendVerificationEmail(
      normalizedEmail,
      verificationToken,
      input.name
    ).catch(() => {});

    // Audit log
    await auditLogService.log({
      storeId: store.id,
      userId: user.id,
      userName: user.name,
      action: 'OWNER_REGISTERED',
      entityType: 'Store',
      entityId: store.id,
      details: {
        email: normalizedEmail,
        storeId: store.id,
        storeName: store.name,
        storeSlug: store.slug,
        subscriptionStatus: store.subscriptionStatus,
        trialEndsAt: store.trialEndsAt,
        verified: true,
      },
    });

    return {
      success: true,
      message: 'Store Owner account and store created successfully.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.name,
        isSuperAdmin: Boolean(user.isSuperAdmin),
        storeId: store.id,
        storeSlug: store.slug,
        memberRole: membership.role,
      },
      store: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        planTier: store.planTier,
        subscriptionStatus: store.subscriptionStatus,
        trialEndsAt: store.trialEndsAt,
      },
      membership: {
        id: membership.id,
        role: membership.role,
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
      details: { email: user.email, role: user.role.name },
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
      include: {
        storeMembers: {
          include: { store: { select: { name: true, slug: true } } },
          take: 1,
        },
      },
    });

    if (existing) {
      const existingStore = existing.storeMembers?.[0]?.store;
      if (existingStore) {
        throw new StoreError(
          `A user account with email "${normalizedEmail}" already belongs to store "${existingStore.name}". Each user is currently limited to one store.`,
          409,
          'USER_ALREADY_HAS_STORE'
        );
      }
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

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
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

      if (input.storeId) {
        await storeService.addMemberToStore(
          {
            userId: createdUser.id,
            storeId: input.storeId,
            role: 'STAFF',
          },
          tx
        );
      }

      return createdUser;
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
      details: { staffEmail: normalizedEmail, role: role.name, storeId: input.storeId ?? null },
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
  async resendInvitation(userId: string, inviterName?: string, storeId?: string) {
    const user = await prisma.user.findFirst({
      where: {
        id: userId,
        ...(storeId ? { storeMembers: { some: { storeId } } } : {}),
      },
      include: {
        role: true,
        storeMembers: {
          where: storeId ? { storeId } : undefined,
          select: { role: true },
          take: 1,
        },
      },
    });

    if (!user) throw new Error('Staff member not found.');
    const memberRole = user.storeMembers?.[0]?.role;
    if (memberRole === 'OWNER' || user.role.name === 'Owner' || user.role.name === 'Super Admin') {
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
  async revokeInvitation(userId: string, storeId?: string) {
    const user = await prisma.user.findFirst({
      where: {
        id: userId,
        ...(storeId ? { storeMembers: { some: { storeId } } } : {}),
      },
      include: {
        storeMembers: {
          where: storeId ? { storeId } : undefined,
          select: { role: true },
          take: 1,
        },
      },
    });
    if (!user) throw new Error('Staff member not found.');
    const userRole = user.roleId ? await prisma.role.findUnique({ where: { id: user.roleId } }) : null;
    const memberRole = user.storeMembers?.[0]?.role;
    if (memberRole === 'OWNER' || userRole?.name === 'Owner' || userRole?.name === 'Super Admin') {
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
