// Type declarations for Express session augmentation
import 'express-session';

declare module 'express-session' {
  interface SessionData {
    userId: string;
    username: string;
    createdAt: number;
  }
}
