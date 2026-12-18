import { ErrorRequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../errors';

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.status).json({ message: error.message });
    return;
  }
  if (error instanceof ZodError) {
    const message = error.issues.map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`).join('; ');
    res.status(400).json({ message });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const messages: Record<string, [number, string]> = {
      P2002: [409, 'Запись с таким уникальным значением уже существует'],
      P2003: [409, 'Операция нарушает связь между записями'],
      P2025: [404, 'Запись не найдена'],
      P2034: [409, 'Конфликт параллельных изменений. Повторите запрос'],
    };
    const known = messages[error.code];
    if (known) {
      res.status(known[0]).json({ message: known[1] });
      return;
    }
  }
  // Ошибки JSON-парсера Express не должны превращаться в 500.
  if (typeof error === 'object' && error !== null && 'type' in error) {
    if (error.type === 'entity.parse.failed') {
      res.status(400).json({ message: 'Некорректный JSON' });
      return;
    }
    if (error.type === 'entity.too.large') {
      res.status(413).json({ message: 'Слишком большое тело запроса' });
      return;
    }
  }
  // Подробности остаются на сервере; содержимое запроса и пароли не журналируются.
  console.error('Необработанная ошибка:', error);
  res.status(500).json({ message: 'Внутренняя ошибка сервера' });
};
