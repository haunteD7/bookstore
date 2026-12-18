import { RequestHandler } from 'express';
import { PrismaClient } from '@prisma/client';
import { AppError } from '../errors';

export function requireSession(db: PrismaClient): RequestHandler {
  return async (req, _res, next) => {
    const userId = req.session.userId;
    if (!userId || !await db.user.findUnique({ where: { id: userId }, select: { id: true } })) {
      throw new AppError(401, 'Необходимо войти в систему');
    }
    next();
  };
}
