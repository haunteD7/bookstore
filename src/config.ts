import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  SESSION_SECRET: z.string().min(32),
});

export function readConfig() {
  const result = schema.safeParse(process.env);
  if (!result.success) {
    // Не выводим значения переменных окружения: в них могут быть секреты.
    const fields = result.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Проверьте настройки окружения: ${fields}`);
  }
  return result.data;
}

export type Config = ReturnType<typeof readConfig>;
