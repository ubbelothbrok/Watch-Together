import type { Request, Response } from 'express';
import { userRepository } from '../repositories/userRepository.js';
import { AppError } from '../middleware/errorHandler.js';
import { ErrorCode } from '@watch-together/shared';
import type { UpdateProfileInput } from '@watch-together/shared';

export class UserController {
  async getProfile(req: Request, res: Response): Promise<void> {
    const user = await userRepository.findById(req.user!.id);
    if (!user) {
      throw new AppError(404, ErrorCode.NOT_FOUND, 'User not found');
    }

    res.status(200).json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      },
    });
  }

  async updateProfile(req: Request, res: Response): Promise<void> {
    const input = req.body as UpdateProfileInput;
    const currentUserId = req.user!.id;

    if (input.username) {
      const existing = await userRepository.findByUsername(input.username);
      if (existing && existing.id !== currentUserId) {
        throw new AppError(409, ErrorCode.USERNAME_TAKEN, 'Username is already in use');
      }
    }

    const updated = await userRepository.update(currentUserId, {
      ...(input.username && { username: input.username }),
      ...(input.avatarUrl !== undefined && { avatarUrl: input.avatarUrl }),
    });

    res.status(200).json({
      success: true,
      data: {
        id: updated.id,
        username: updated.username,
        email: updated.email,
        avatarUrl: updated.avatarUrl,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  }
}

export const userController = new UserController();
