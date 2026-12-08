import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  confirmGuardianConsent,
  forgotPassword,
  getAuthConfig,
  getMe,
  login,
  logout,
  refreshToken,
  register,
  resendVerification,
  resetPassword,
  verifyEmail,
  withdrawGuardianConsent,
} from '../controllers/authController';
import { authenticate } from '../middleware/auth';

const router = Router();

const authFlowLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many authentication requests, please wait a few minutes.' },
});

router.get('/config', getAuthConfig);
router.post('/register', authFlowLimiter, register);
router.post('/login', authFlowLimiter, login);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.post('/refresh', refreshToken);

router.get('/verify-email', verifyEmail);
router.post('/verify-email', verifyEmail);
router.post('/resend-verification', authFlowLimiter, resendVerification);
router.post('/forgot-password', authFlowLimiter, forgotPassword);
router.post('/reset-password', authFlowLimiter, resetPassword);

router.get('/guardian/confirm', confirmGuardianConsent);
router.post('/guardian/confirm', confirmGuardianConsent);
router.get('/guardian/withdraw', withdrawGuardianConsent);
router.post('/guardian/withdraw', withdrawGuardianConsent);

export default router;
