import { Router } from 'express';
import { videoController } from '../controllers/videoController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate, asyncHandler } from '../middleware/errorHandler.js';
import { addVideoSchema } from '@watch-together/shared';

const router: Router = Router({ mergeParams: true });

router.use(requireAuth);

router.post(
  '/',
  validate(addVideoSchema),
  asyncHandler((req, res) => videoController.addVideo(req, res)),
);

router.get(
  '/',
  asyncHandler((req, res) => videoController.getVideos(req, res)),
);

router.post(
  '/:videoId/select',
  asyncHandler((req, res) => videoController.selectVideo(req, res)),
);

router.delete(
  '/:videoId',
  asyncHandler((req, res) => videoController.removeVideo(req, res)),
);

export { router as videoRoutes };
