import { Router } from 'express';
import {
  register,
  login,
  verifyEmail,
  refreshToken,
  logout,
  getDevices,
  logoutFromOtherDevices,
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/verify', verifyEmail);
router.post('/refresh', refreshToken);
router.post('/logout', authenticate, logout);
router.get('/devices', authenticate, getDevices);
router.post('/devices/logout-others', authenticate, logoutFromOtherDevices);

export default router;
