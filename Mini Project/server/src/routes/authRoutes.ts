import { Router } from 'express';
import {
  register,
  login,
  logout,
  getMe,
  switchTestAccount,
  sendSignupOtp,
  verifySignupOtp,
  forgotPassword,
  resetPassword,
} from '../controllers/authController';
import { authenticateToken } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', authenticateToken, getMe);
router.post('/switch-account', switchTestAccount);

// Email OTP Verification
router.post('/send-otp', authLimiter, sendSignupOtp);
router.post('/verify-otp', authLimiter, verifySignupOtp);

// Password Reset Flow
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);

export default router;
