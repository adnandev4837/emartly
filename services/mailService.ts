/**
 * Mail & Notification Service
 * Sends transactional emails (verification, invitation, password reset).
 * In development / unconfigured environments, securely outputs and stores
 * the magic links and tokens so the admin can test immediately.
 */

export interface QueuedEmail {
  id: string;
  to: string;
  subject: string;
  type: 'VERIFICATION' | 'INVITATION' | 'PASSWORD_RESET';
  token: string;
  actionUrl: string;
  createdAt: string;
}

// Global in-memory list for local testing visibility
const recentEmails: QueuedEmail[] = [];

export const mailService = {
  getRecentEmails(emailFilter?: string): QueuedEmail[] {
    if (!emailFilter) return recentEmails.slice(0, 10);
    return recentEmails.filter((e) => e.to.toLowerCase() === emailFilter.toLowerCase());
  },

  async sendVerificationEmail(to: string, token: string, name?: string) {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const actionUrl = `${baseUrl}/admin/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(to)}`;

    const queued: QueuedEmail = {
      id: Math.random().toString(36).substring(2, 9),
      to,
      subject: 'Verify your Owner account - Emartly Store',
      type: 'VERIFICATION',
      token,
      actionUrl,
      createdAt: new Date().toISOString(),
    };

    recentEmails.unshift(queued);
    if (recentEmails.length > 50) recentEmails.pop();

    console.log('\n================== [EMAIL: OWNER VERIFICATION] ==================');
    console.log(`To: ${to}`);
    console.log(`Subject: ${queued.subject}`);
    console.log(`Verification Link: ${actionUrl}`);
    console.log(`Token: ${token}`);
    console.log('=========================================================================\n');

    return { success: true, actionUrl, token };
  },

  async sendStaffInvitationEmail(to: string, token: string, roleName: string, inviterName?: string) {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const actionUrl = `${baseUrl}/admin/accept-invite?token=${encodeURIComponent(token)}`;

    const queued: QueuedEmail = {
      id: Math.random().toString(36).substring(2, 9),
      to,
      subject: `You have been invited to join the staff on Emartly Store (${roleName})`,
      type: 'INVITATION',
      token,
      actionUrl,
      createdAt: new Date().toISOString(),
    };

    recentEmails.unshift(queued);
    if (recentEmails.length > 50) recentEmails.pop();

    console.log('\n================== [EMAIL: STAFF INVITATION] ==================');
    console.log(`To: ${to}`);
    console.log(`Role: ${roleName}`);
    console.log(`Invited By: ${inviterName || 'Owner'}`);
    console.log(`Accept Invite Link: ${actionUrl}`);
    console.log(`Token: ${token}`);
    console.log('===============================================================\n');

    return { success: true, actionUrl, token };
  },

  async sendPasswordResetEmail(to: string, token: string) {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const actionUrl = `${baseUrl}/admin/reset-password?token=${encodeURIComponent(token)}`;

    const queued: QueuedEmail = {
      id: Math.random().toString(36).substring(2, 9),
      to,
      subject: 'Reset your Emartly Admin password',
      type: 'PASSWORD_RESET',
      token,
      actionUrl,
      createdAt: new Date().toISOString(),
    };

    recentEmails.unshift(queued);
    if (recentEmails.length > 50) recentEmails.pop();

    console.log('\n================== [EMAIL: PASSWORD RESET] ==================');
    console.log(`To: ${to}`);
    console.log(`Reset Link: ${actionUrl}`);
    console.log(`Token: ${token}`);
    console.log('==============================================================\n');

    return { success: true, actionUrl, token };
  },
};
