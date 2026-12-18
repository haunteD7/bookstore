import { PrismaClient } from '@prisma/client';
import { Config } from './config';

export function createDatabase(config: Pick<Config, 'DATABASE_URL'>) {
  return new PrismaClient({ datasourceUrl: config.DATABASE_URL });
}
