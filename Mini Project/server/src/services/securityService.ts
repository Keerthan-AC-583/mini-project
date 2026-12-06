import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '../prisma';

interface FailedAttemptRecord {
  count: number;
  lockedUntil: number | null;
  lastAttemptAt: number;
}

// In-memory failed attempts tracker (keyed by email / IP)
const failedAttemptsMap = new Map<string, FailedAttemptRecord>();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

export const securityService = {
  /**
   * Check if an account/IP is locked out.
   */
  checkLockout(identifier: string): { isLocked: boolean; remainingMinutes: number } {
    const record = failedAttemptsMap.get(identifier.toLowerCase());
    if (!record || !record.lockedUntil) {
      return { isLocked: false, remainingMinutes: 0 };
    }

    const now = Date.now();
    if (now < record.lockedUntil) {
      const remainingMinutes = Math.ceil((record.lockedUntil - now) / 60000);
      return { isLocked: true, remainingMinutes };
    }

    // Lockout expired, reset
    failedAttemptsMap.delete(identifier.toLowerCase());
    return { isLocked: false, remainingMinutes: 0 };
  },

  /**
   * Record a failed login attempt and trigger lockout if limit reached.
   */
  recordFailedAttempt(identifier: string): { locked: boolean; attemptsLeft: number } {
    const key = identifier.toLowerCase();
    const now = Date.now();
    const existing = failedAttemptsMap.get(key);

    if (!existing || now - existing.lastAttemptAt > ATTEMPT_WINDOW_MS) {
      failedAttemptsMap.set(key, { count: 1, lockedUntil: null, lastAttemptAt: now });
      return { locked: false, attemptsLeft: MAX_FAILED_ATTEMPTS - 1 };
    }

    const newCount = existing.count + 1;
    if (newCount >= MAX_FAILED_ATTEMPTS) {
      existing.count = newCount;
      existing.lockedUntil = now + LOCKOUT_DURATION_MS;
      existing.lastAttemptAt = now;
      return { locked: true, attemptsLeft: 0 };
    }

    existing.count = newCount;
    existing.lastAttemptAt = now;
    return { locked: false, attemptsLeft: MAX_FAILED_ATTEMPTS - newCount };
  },

  /**
   * Clear failed attempts on successful login.
   */
  recordSuccessfulLogin(identifier: string): void {
    failedAttemptsMap.delete(identifier.toLowerCase());
  },

  /**
   * Generate a 6-digit OTP for email verification.
   */
  async generateSignupOtp(email: string, purpose = 'SIGNUP'): Promise<{ otp: string; expiresAt: Date }> {
    const cleanEmail = email.toLowerCase().trim();
    // Invalidate prior unused OTPs for this email & purpose
    await prisma.otpVerification.updateMany({
      where: { email: cleanEmail, purpose, isUsed: false },
      data: { isUsed: true },
    });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.otpVerification.create({
      data: {
        email: cleanEmail,
        otp,
        purpose,
        expiresAt,
        isUsed: false,
      },
    });

    return { otp, expiresAt };
  },

  /**
   * Verify an OTP.
   */
  async verifyOtp(email: string, otp: string, purpose = 'SIGNUP'): Promise<boolean> {
    const cleanEmail = email.toLowerCase().trim();
    const cleanOtp = otp.trim();

    const record = await prisma.otpVerification.findFirst({
      where: {
        email: cleanEmail,
        otp: cleanOtp,
        purpose,
        isUsed: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      return false;
    }

    await prisma.otpVerification.update({
      where: { id: record.id },
      data: { isUsed: true },
    });

    return true;
  },

  /**
   * Generate an expiring password reset token.
   */
  async generatePasswordResetToken(email: string): Promise<{ token: string; userFullName: string } | null> {
    const cleanEmail = email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      include: { profile: true },
    });

    if (!user || !user.isActive) {
      return null;
    }

    // Invalidate existing reset tokens
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, isUsed: false },
      data: { isUsed: true },
    });

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
        isUsed: false,
      },
    });

    return { token, userFullName: user.profile?.fullName || 'BMSCE Student' };
  },

  /**
   * Reset password using token.
   */
  async resetPasswordWithToken(token: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!resetRecord || resetRecord.isUsed || resetRecord.expiresAt < new Date()) {
      return { success: false, error: 'Password reset token is invalid or has expired. Please request a new one.' };
    }

    if (newPassword.length < 6) {
      return { success: false, error: 'New password must be at least 6 characters long.' };
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { isUsed: true },
      }),
      prisma.auditLog.create({
        data: {
          userId: resetRecord.userId,
          action: 'PASSWORD_RESET',
          entityType: 'User',
          entityId: resetRecord.userId,
          details: JSON.stringify({ reason: 'Self-service password reset with verified token' }),
        },
      }),
    ]);

    return { success: true };
  },
};
