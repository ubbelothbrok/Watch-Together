import { Router } from 'express';
import { userController } from '../controllers/userController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate, asyncHandler } from '../middleware/errorHandler.js';
import { updateProfileSchema } from '@watch-together/shared';

const router: Router = Router();

router.get(
  '/me',
  requireAuth,
  asyncHandler((req, res) => userController.getProfile(req, res)),
);

router.patch(
  '/me',
  requireAuth,
  validate(updateProfileSchema),
  asyncHandler((req, res) => userController.updateProfile(req, res)),
);

export { router as userRoutes };
