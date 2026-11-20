import { Router } from 'express';
import { chatController } from '../controllers/chatController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router: Router = Router({ mergeParams: true });

router.use(requireAuth);

router.get(
  '/',
  asyncHandler((req, res) => chatController.getMessages(req, res)),
);

export { router as chatRoutes };
