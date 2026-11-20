import argon2 from 'argon2';
import crypto from 'crypto';
import { userRepository, type UserRepository } from '../repositories/userRepository.js';
import { sessionRepository, type SessionRepository } from '../repositories/sessionRepository.js';
import { AppError } from '../middleware/errorHandler.js';
import { ErrorCode, SESSION_CONFIG } from '@watch-together/shared';
import type { RegisterInput, LoginInput, UserPublic } from '@watch-together/shared';
import type { User } from '@prisma/client';

export class AuthService {
  constructor(
    private users: UserRepository = userRepository,
    private sessions: SessionRepository = sessionRepository,
  ) {}

  /**
   * Hashes a password using Argon2id with memory-hard parameters.
   */
  async hashPassword(password: string): Promise<string> {
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536, // 64 MB
      timeCost: 3,
      parallelism: 1,
    });
  }

  /**
   * Verifies a password against an Argon2id hash.
   */
  async verifyPassword(hash: string, plain: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plain);
    } catch {
      return false;
    }
  }

  /**
   * Registers a new user account.
   */
  async register(input: RegisterInput): Promise<{ user: UserPublic; sessionToken: string }> {
    // 1. Check if email is already taken
    const existingEmail = await this.users.findByEmail(input.email);
    if (existingEmail) {
      throw new AppError(409, ErrorCode.EMAIL_TAKEN, 'An account with this email already exists');
    }

    // 2. Check if username is already taken
    const existingUsername = await this.users.findByUsername(input.username);
    if (existingUsername) {
      throw new AppError(409, ErrorCode.USERNAME_TAKEN, 'Username is already taken');
    }

    // 3. Hash password with Argon2id
    const passwordHash = await this.hashPassword(input.password);

    // 4. Create user record
    const user = await this.users.create({
      username: input.username,
      email: input.email,
      passwordHash,
    });

    // 5. Generate secure session token
    const sessionToken = await this.createSession(user.id);

    return {
      user: this.toPublicUser(user),
      sessionToken,
    };
  }

  /**
   * Authenticates user credentials and issues a session.
   */
  async login(input: LoginInput): Promise<{ user: UserPublic; sessionToken: string }> {
    const user = await this.users.findByEmail(input.email);
    if (!user) {
      throw new AppError(401, ErrorCode.INVALID_CREDENTIALS, 'Invalid email or password');
    }

    const isValid = await this.verifyPassword(user.passwordHash, input.password);
    if (!isValid) {
      throw new AppError(401, ErrorCode.INVALID_CREDENTIALS, 'Invalid email or password');
    }

    const sessionToken = await this.createSession(user.id);

    return {
      user: this.toPublicUser(user),
      sessionToken,
    };
  }

  /**
   * Creates a persistent session in the database.
   */
  async createSession(
    userId: string,
    meta?: { userAgent?: string; ipAddress?: string },
  ): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_CONFIG.maxAge);

    await this.sessions.create({
      userId,
      token,
      expiresAt,
      userAgent: meta?.userAgent ?? null,
      ipAddress: meta?.ipAddress ?? null,
    });

    return token;
  }

  /**
   * Validates a session token and returns the authenticated user.
   */
  async validateSession(token: string): Promise<UserPublic> {
    const session = await this.sessions.findByToken(token);
    if (!session) {
      throw new AppError(401, ErrorCode.AUTH_REQUIRED, 'Authentication required');
    }

    if (session.expiresAt.getTime() < Date.now()) {
      await this.sessions.deleteByToken(token);
      throw new AppError(401, ErrorCode.SESSION_EXPIRED, 'Session expired. Please log in again');
    }

    return this.toPublicUser(session.user);
  }

  /**
   * Logs out user by destroying the session.
   */
  async logout(token: string): Promise<void> {
    await this.sessions.deleteByToken(token);
  }

  toPublicUser(user: User): UserPublic {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt.toISOString(),
    };
  }
}

export const authService = new AuthService();
