import { createApp } from './app';
import { readConfig } from './config';
import { createDatabase } from './db';

async function main() {
  const config = readConfig();
  const db = createDatabase(config);
  await db.$connect();
  const server = createApp(db, config).listen(config.PORT, '127.0.0.1', () => {
    console.log(`API запущен: http://localhost:${config.PORT}`);
  });
  const shutdown = () => {
    server.close(() => {
      void db.$disconnect().then(() => process.exit(0));
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  server.on('error', (error) => {
    console.error('Ошибка HTTP-сервера:', error);
    void db.$disconnect().then(() => process.exit(1));
  });
}

main().catch(() => {
  console.error('Не удалось запустить приложение. Проверьте .env, доступность PostgreSQL и миграции.');
  process.exitCode = 1;
});
