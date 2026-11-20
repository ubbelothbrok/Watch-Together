import { prisma } from '../infrastructure/database.js';
import type { Session, User } from '@prisma/client';

export class SessionRepository {
  async create(data: {
    userId: string;
    token: string;
    expiresAt: Date;
    userAgent?: string | null;
    ipAddress?: string | null;
  }): Promise<Session> {
    return prisma.session.create({
      data,
    });
  }

  async findByToken(token: string): Promise<(Session & { user: User }) | null> {
    return prisma.session.findUnique({
      where: { token },
      include: { user: true },
    });
  }

  async deleteByToken(token: string): Promise<void> {
    await prisma.session.deleteMany({
      where: { token },
    });
  }

  async deleteExpiredSessions(): Promise<number> {
    const result = await prisma.session.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });
    return result.count;
  }
}

export const sessionRepository = new SessionRepository();
