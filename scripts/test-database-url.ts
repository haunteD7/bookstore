import 'dotenv/config';

// Защита от случайного запуска очистки тестов на рабочей БД.
export function testDatabaseUrl() {
  const value = process.env.TEST_DATABASE_URL;
  if (!value) throw new Error('Задайте TEST_DATABASE_URL в .env');
  const url = new URL(value);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !decodeURIComponent(url.pathname).endsWith('_test')) {
    throw new Error('Имя тестовой PostgreSQL должно оканчиваться на _test');
  }
  if (process.env.DATABASE_URL) {
    const main = new URL(process.env.DATABASE_URL);
    if (url.hostname === main.hostname && url.port === main.port && url.pathname === main.pathname) {
      throw new Error('Рабочая и тестовая БД должны различаться');
    }
  }
  return value;
}
