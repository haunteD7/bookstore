import { spawnSync } from 'node:child_process';
import { testDatabaseUrl } from './test-database-url';

// Передаём URL через окружение, а не через аргументы или журнал.
const result = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
  env: { ...process.env, DATABASE_URL: testDatabaseUrl() },
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
