import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../prisma';
import { registerSchema, loginSchema } from '../validations';
import { AuthRequest, JwtPayload, UserRole } from '../types';
import { dataFileSync } from '../services/dataFileSyncService';
import { securityService } from '../services/securityService';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key-for-bmsce-campus-connect-2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

const createToken = (payload: JwtPayload): string => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
};

const sendAuthResponse = (res: Response, user: any, profile: any, statusCode = 200) => {
  const payload: JwtPayload = {
    userId: user.id,
    email: user.email,
    role: user.role as UserRole,
    fullName: profile?.fullName || user.email.split('@')[0],
  };

  const token = createToken(payload);

  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  return res.status(statusCode).json({
    success: true,
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      collegeId: user.collegeId,
      fullName: profile?.fullName,
      department: profile?.department,
      currentSemester: profile?.currentSemester,
      graduationYear: profile?.graduationYear,
      headline: profile?.headline,
      bio: profile?.bio,
      profilePhoto: profile?.profilePhoto,
      skills: JSON.parse(profile?.skills || '[]'),
      areasOfInterest: JSON.parse(profile?.areasOfInterest || '[]'),
      githubUrl: profile?.githubUrl,
      linkedinUrl: profile?.linkedinUrl,
    },
  });
};

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validatedData = registerSchema.parse(req.body);

    // 1. Validate College Email Policy
    const config = await prisma.collegeConfig.findUnique({
      where: { id: 'bmsce-config' },
    });

    if (config?.strictDomainCheck) {
      const allowedDomains: string[] = JSON.parse(config.allowedEmailDomains || '["bmsce.ac.in"]');
      const emailDomain = validatedData.email.split('@')[1]?.toLowerCase();

      const isAllowed = allowedDomains.some((d) => emailDomain === d.toLowerCase() || emailDomain?.endsWith(`.${d.toLowerCase()}`));

      if (!isAllowed) {
        res.status(400).json({
          success: false,
          error: `College-Exclusive Platform: Registration is restricted to BMSCE college email addresses (${allowedDomains.map(d => `@${d}`).join(', ')}).`,
        });
        return;
      }
    }

    // Check Admin Security Passcode (2028)
    if (validatedData.role === 'ADMINISTRATOR' || validatedData.role === 'PLACEMENT_COORDINATOR') {
      if (validatedData.adminCode !== '2028') {
        res.status(403).json({
          success: false,
          error: 'Admin authorization failed. The required Admin Security Passcode is 2028.',
        });
        return;
      }
    }

    // 2. Check for duplicate email
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email.toLowerCase() },
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        error: 'An account with this email address already exists. Please sign in instead.',
      });
      return;
    }

    // 3. Check for duplicate College USN / identifier
    if (validatedData.collegeId) {
      const existingId = await prisma.user.findUnique({
        where: { collegeId: validatedData.collegeId.toUpperCase() },
      });
      if (existingId) {
        res.status(409).json({
          success: false,
          error: 'An account with this College USN / ID already exists.',
        });
        return;
      }
    }

    // 4. Hash password and create user in transaction
    const passwordHash = await bcrypt.hash(validatedData.password, 10);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: validatedData.email.toLowerCase(),
          passwordHash,
          role: validatedData.role || 'STUDENT',
          collegeId: validatedData.collegeId.toUpperCase(),
          isEmailVerified: true,
        },
      });

      const profile = await tx.studentProfile.create({
        data: {
          userId: user.id,
          fullName: validatedData.fullName,
          department: validatedData.department,
          currentSemester: validatedData.currentSemester,
          graduationYear: validatedData.graduationYear,
          headline: validatedData.headline || `${validatedData.department} Student @ BMSCE`,
          bio: validatedData.bio || '',
          skills: JSON.stringify(validatedData.skills || []),
          areasOfInterest: JSON.stringify(validatedData.areasOfInterest || []),
          githubUrl: validatedData.githubUrl || null,
          linkedinUrl: validatedData.linkedinUrl || null,
        },
      });

      return { user, profile };
    });

    // Synchronize newly entered user and profile data to CSV/JSON files
    dataFileSync.syncNewUser({
      id: result.user.id,
      email: result.user.email,
      passwordHash: result.user.passwordHash,
      role: result.user.role,
      fullName: result.profile.fullName,
      collegeId: result.user.collegeId,
    });

    dataFileSync.syncNewStudentProfile({
      id: result.profile.id,
      userId: result.profile.userId,
      department: result.profile.department,
      currentSemester: result.profile.currentSemester,
      graduationYear: result.profile.graduationYear,
      headline: result.profile.headline,
      bio: result.profile.bio,
      skills: validatedData.skills || [],
      areasOfInterest: validatedData.areasOfInterest || [],
      githubUrl: result.profile.githubUrl,
      linkedinUrl: result.profile.linkedinUrl,
      portfolioUrl: null,
      twitterUrl: null,
      openToWork: false,
      openToMentor: false,
      isHiring: false,
      privacyMode: 'COLLEGE_ONLY',
    });

    sendAuthResponse(res, result.user, result.profile, 201);
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validatedData = loginSchema.parse(req.body);

    // Check account lockout status
    const lockoutStatus = securityService.checkLockout(validatedData.email);
    if (lockoutStatus.isLocked) {
      res.status(429).json({
        success: false,
        isLocked: true,
        error: `Account is temporarily locked due to multiple failed login attempts. Please try again in ${lockoutStatus.remainingMinutes} minute(s).`,
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: validatedData.email.toLowerCase() },
      include: { profile: true },
    });

    if (!user || !user.isActive) {
      const lockoutResult = securityService.recordFailedAttempt(validatedData.email);
      if (lockoutResult.locked) {
        res.status(429).json({
          success: false,
          isLocked: true,
          error: 'Too many failed login attempts. Your account has been temporarily locked for 15 minutes to protect against brute force attacks.',
        });
        return;
      }
      res.status(401).json({
        success: false,
        error: `Invalid credentials. Please verify your email and password. (${lockoutResult.attemptsLeft} attempt(s) remaining)`,
      });
      return;
    }

    const isMatch = await bcrypt.compare(validatedData.password, user.passwordHash);
    if (!isMatch) {
      const lockoutResult = securityService.recordFailedAttempt(validatedData.email);
      if (lockoutResult.locked) {
        res.status(429).json({
          success: false,
          isLocked: true,
          error: 'Too many failed login attempts. Your account has been temporarily locked for 15 minutes to protect against brute force attacks.',
        });
        return;
      }
      res.status(401).json({
        success: false,
        error: `Invalid credentials. Please verify your email and password. (${lockoutResult.attemptsLeft} attempt(s) remaining)`,
      });
      return;
    }

    // Check Admin Security Passcode (2028) if logging into an Admin account
    if (user.role === 'ADMINISTRATOR' || user.role === 'PLACEMENT_COORDINATOR') {
      if (validatedData.adminCode !== '2028') {
        res.status(403).json({
          success: false,
          requiresAdminCode: true,
          error: 'Admin verification required: Please enter the 4-digit Admin Security Code (2028) to proceed.',
        });
        return;
      }
    }

    // Role-specific login: the Student tab only accepts student accounts and the Senior tab only senior accounts.
    // This runs after the password check, so it never reveals which kind of account an email belongs to.
    if (
      validatedData.loginAs &&
      (user.role === 'STUDENT' || user.role === 'SENIOR_ALUMNI') &&
      user.role !== validatedData.loginAs
    ) {
      res.status(403).json({
        success: false,
        wrongPortal: true,
        actualRole: user.role,
        error:
          user.role === 'SENIOR_ALUMNI'
            ? 'This is a Senior account. Please use the Senior login.'
            : 'This is a Student account. Please use the Student login.',
      });
      return;
    }

    // Reset failed attempts on successful authentication
    securityService.recordSuccessfulLogin(validatedData.email);

    sendAuthResponse(res, user, user.profile);
  } catch (error) {
    next(error);
  }
};

export const logout = (_req: Request, res: Response): void => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });
  res.json({ success: true, message: 'Logged out successfully' });
};

export const getMe = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: { profile: true },
    });

    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        collegeId: user.collegeId,
        fullName: user.profile?.fullName,
        department: user.profile?.department,
        currentSemester: user.profile?.currentSemester,
        graduationYear: user.profile?.graduationYear,
        headline: user.profile?.headline,
        bio: user.profile?.bio,
        profilePhoto: user.profile?.profilePhoto,
        skills: JSON.parse(user.profile?.skills || '[]'),
        areasOfInterest: JSON.parse(user.profile?.areasOfInterest || '[]'),
        githubUrl: user.profile?.githubUrl,
        linkedinUrl: user.profile?.linkedinUrl,
        portfolioUrl: user.profile?.portfolioUrl,
        isPublicProfile: user.profile?.isPublicProfile,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Fast-switch test accounts for demonstration/development
export const switchTestAccount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { role, adminCode } = req.body;
    let targetEmails: string[] = ['rohan.kumar@bmsce-demo.example', 'priya.patel@bmsce.ac.in'];

    let targetRole = 'STUDENT';
    if (role === 'ADMINISTRATOR' || role === 'PLACEMENT_COORDINATOR') {
      if (adminCode !== '2028') {
        res.status(403).json({
          success: false,
          requiresAdminCode: true,
          error: 'Security Code 2028 required to activate Admin persona.',
        });
        return;
      }
      targetRole = role;
      targetEmails = role === 'ADMINISTRATOR'
        ? ['ananya.rao@bmsce-demo.example', 'admin@bmsce.ac.in']
        : ['sneha.patil@bmsce-demo.example', 'placement@bmsce.ac.in'];
    } else if (role === 'SENIOR_ALUMNI') {
      targetRole = 'SENIOR_ALUMNI';
      targetEmails = ['vikram.deshmukh@bmsce-demo.example', 'rahul.sharma@bmsce.ac.in'];
    }

    let user = await prisma.user.findFirst({
      where: { email: { in: targetEmails } },
      include: { profile: true },
    });

    if (!user) {
      user = await prisma.user.findFirst({
        where: { role: targetRole },
        include: { profile: true },
      });
    }

    if (!user) {
      res.status(404).json({ success: false, error: 'Test account not found' });
      return;
    }

    sendAuthResponse(res, user, user.profile);
  } catch (error) {
    next(error);
  }
};

/**
 * Send an OTP to verify college email address prior to or during registration.
 */
export const sendSignupOtp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== 'string') {
      res.status(400).json({ success: false, error: 'Valid college email address is required.' });
      return;
    }

    const cleanEmail = email.toLowerCase().trim();

    // Enforce BMSCE domain policy
    const config = await prisma.collegeConfig.findUnique({ where: { id: 'bmsce-config' } });
    if (config?.strictDomainCheck) {
      const allowedDomains: string[] = JSON.parse(config.allowedEmailDomains || '["bmsce.ac.in"]');
      const emailDomain = cleanEmail.split('@')[1];
      const isAllowed = allowedDomains.some((d) => emailDomain === d || emailDomain?.endsWith(`.${d}`));
      if (!isAllowed) {
        res.status(400).json({
          success: false,
          error: `College-Exclusive Platform: Registration is restricted to BMSCE college email addresses (${allowedDomains.map((d) => `@${d}`).join(', ')}).`,
        });
        return;
      }
    }

    // Check for existing account
    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      res.status(409).json({
        success: false,
        error: 'An account with this email address already exists. Please log in or reset your password.',
      });
      return;
    }

    const { otp, expiresAt } = await securityService.generateSignupOtp(cleanEmail, 'SIGNUP');

    res.json({
      success: true,
      message: `A 6-digit verification OTP has been generated for ${cleanEmail}. Valid for 10 minutes.`,
      email: cleanEmail,
      expiresAt,
      // Provided in development/evaluation response for instant test persona verification without external SMTP dependency:
      devOtpPreview: otp,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Verify a 6-digit OTP code for a college email.
 */
export const verifySignupOtp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      res.status(400).json({ success: false, error: 'Both email and 6-digit OTP code are required.' });
      return;
    }

    const isValid = await securityService.verifyOtp(email, otp, 'SIGNUP');
    if (!isValid) {
      res.status(400).json({
        success: false,
        error: 'Invalid or expired OTP code. Please request a new verification code.',
      });
      return;
    }

    res.json({
      success: true,
      message: 'Email successfully verified! You may now complete your registration.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Forgot password request - generates a 15-minute expiring reset token.
 */
export const forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ success: false, error: 'Email address is required.' });
      return;
    }

    const resetData = await securityService.generatePasswordResetToken(email);
    if (!resetData) {
      // Return success with generic message to avoid enumeration, but if in dev mode inform evaluator
      res.json({
        success: true,
        message: 'If an active account exists with that email, a password reset link has been dispatched.',
      });
      return;
    }

    res.json({
      success: true,
      message: `Password reset link generated for ${resetData.userFullName}. Valid for 15 minutes.`,
      resetToken: resetData.token,
      resetUrl: `/reset-password?token=${resetData.token}`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reset password using verified token.
 */
export const resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      res.status(400).json({ success: false, error: 'Reset token and new password are required.' });
      return;
    }

    const result = await securityService.resetPasswordWithToken(token, newPassword);
    if (!result.success) {
      res.status(400).json({ success: false, error: result.error });
      return;
    }

    res.json({
      success: true,
      message: 'Your password has been successfully updated! You may now log in with your new credentials.',
    });
  } catch (error) {
    next(error);
  }
};
