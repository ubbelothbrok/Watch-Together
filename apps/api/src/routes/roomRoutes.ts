import { Router } from 'express';
import { roomController } from '../controllers/roomController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate, asyncHandler } from '../middleware/errorHandler.js';
import { createRoomSchema, joinRoomSchema, updateRoomSchema } from '@watch-together/shared';

const router: Router = Router();

// All room routes require authentication
router.use(requireAuth);

router.post(
  '/',
  validate(createRoomSchema),
  asyncHandler((req, res) => roomController.createRoom(req, res)),
);

router.get(
  '/',
  asyncHandler((req, res) => roomController.getUserRooms(req, res)),
);

router.get(
  '/public',
  asyncHandler((req, res) => roomController.getPublicRooms(req, res)),
);

router.post(
  '/join',
  validate(joinRoomSchema),
  asyncHandler((req, res) => roomController.joinRoom(req, res)),
);

router.get(
  '/:roomId',
  asyncHandler((req, res) => roomController.getRoom(req, res)),
);

router.patch(
  '/:roomId',
  validate(updateRoomSchema),
  asyncHandler((req, res) => roomController.updateRoom(req, res)),
);

router.delete(
  '/:roomId',
  asyncHandler((req, res) => roomController.deleteRoom(req, res)),
);

router.delete(
  '/:roomId/members/me',
  asyncHandler((req, res) => roomController.leaveRoom(req, res)),
);

router.delete(
  '/:roomId/members/:userId',
  asyncHandler((req, res) => roomController.kickMember(req, res)),
);

router.post(
  '/:roomId/transfer-owner',
  asyncHandler((req, res) => roomController.transferOwnership(req, res)),
);

export { router as roomRoutes };
