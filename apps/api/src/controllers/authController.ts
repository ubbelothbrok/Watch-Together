import type { Request, Response } from 'express';
import { authService } from '../services/authService.js';
import { env } from '../config/env.js';
import { SESSION_CONFIG } from '@watch-together/shared';
import type { RegisterInput, LoginInput } from '@watch-together/shared';

export class AuthController {
  private setSessionCookie(res: Response, token: string): void {
    res.cookie(SESSION_CONFIG.cookieName, token, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: SESSION_CONFIG.maxAge,
      path: '/',
    });
  }

  private clearSessionCookie(res: Response): void {
    res.clearCookie(SESSION_CONFIG.cookieName, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
  }

  async register(req: Request, res: Response): Promise<void> {
    const input = req.body as RegisterInput;
    const { user, sessionToken } = await authService.register(input);

    this.setSessionCookie(res, sessionToken);

    res.status(201).json({
      success: true,
      data: user,
    });
  }

  async login(req: Request, res: Response): Promise<void> {
    const input = req.body as LoginInput;
    const { user, sessionToken } = await authService.login(input);

    this.setSessionCookie(res, sessionToken);

    res.status(200).json({
      success: true,
      data: user,
    });
  }

  async logout(req: Request, res: Response): Promise<void> {
    const token = req.cookies[SESSION_CONFIG.cookieName] as string | undefined;
    if (token) {
      await authService.logout(token);
    }
    this.clearSessionCookie(res);

    res.status(200).json({
      success: true,
      data: { message: 'Logged out successfully' },
    });
  }

  async me(req: Request, res: Response): Promise<void> {
    // req.user is guaranteed by requireAuth
    res.status(200).json({
      success: true,
      data: req.user,
    });
  }
}

export const authController = new AuthController();
