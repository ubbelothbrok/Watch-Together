import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate, asyncHandler } from '../middleware/errorHandler.js';
import { registerSchema, loginSchema } from '@watch-together/shared';

const router: Router = Router();

router.post(
  '/register',
  validate(registerSchema),
  asyncHandler((req, res) => authController.register(req, res)),
);

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler((req, res) => authController.login(req, res)),
);

router.post(
  '/logout',
  asyncHandler((req, res) => authController.logout(req, res)),
);

router.get(
  '/me',
  requireAuth,
  asyncHandler((req, res) => authController.me(req, res)),
);

export { router as authRoutes };
