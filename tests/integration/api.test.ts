import { Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { PrismaClient, User, Book, Author, Category } from '@prisma/client';
import bcrypt from 'bcrypt';
import { createApp } from '../../src/app';
import { testDatabaseUrl } from '../../scripts/test-database-url';
import { AuthorRepository } from '../../src/repositories/author.repository';
import { CategoryRepository } from '../../src/repositories/category.repository';
import { BookRepository } from '../../src/repositories/book.repository';
import { UserRepository } from '../../src/repositories/user.repository';
import { LoanRepository } from '../../src/repositories/loan.repository';

const db = new PrismaClient({ datasourceUrl: testDatabaseUrl() });
const password = 'test-password123';
let passwordHash: string;
let server: Server;
let baseUrl: string;
let user: User;
let book: Book;
let author: Author;
let category: Category;
let cookie: string;

async function request(path: string, method = 'GET', body?: unknown, sessionCookie = cookie) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(sessionCookie ? { Cookie: sessionCookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
    cookie: response.headers.get('set-cookie'),
  };
}

beforeAll(async () => {
  await db.$connect();
  passwordHash = await bcrypt.hash(password, 4);
  const app = createApp(db, {
    DATABASE_URL: testDatabaseUrl(), PORT: 3000, NODE_ENV: 'test',
    SESSION_SECRET: 'test-only-session-secret-with-32-characters',
  });
  await new Promise<void>((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', (error) => error ? reject(error) : resolve());
    server.on('error', reject);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

beforeEach(async () => {
  // Только отдельная БД с суффиксом _test, URL проверен до создания клиента.
  await db.loan.deleteMany();
  await db.book.deleteMany();
  await db.author.deleteMany();
  await db.category.deleteMany();
  await db.user.deleteMany();
  user = await db.user.create({ data: { name: 'Читатель', email: 'reader@example.test', passwordHash } });
  author = await db.author.create({ data: { name: 'Автор' } });
  category = await db.category.create({ data: { name: 'Категория' } });
  book = await db.book.create({ data: { title: 'Книга', authorId: author.id, categoryId: category.id } });
  const login = await request('/auth/login', 'POST', { email: user.email, password }, '');
  expect(login.status).toBe(200);
  cookie = login.cookie!.split(';')[0];
});

afterAll(async () => {
  if (server) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  await db.$disconnect();
});

describe('полный CRUD через HTTP', () => {
  test.each(['authors', 'categories', 'books', 'users', 'loans'])('%s: создать, прочитать, изменить, удалить', async (resource) => {
    const createData: Record<string, object> = {
      authors: { name: 'Новый автор' },
      categories: { name: 'Новая категория' },
      books: { title: 'Новая книга', authorId: author.id, categoryId: category.id },
      users: { name: 'Новый читатель', email: 'new@example.test', password },
      loans: { bookId: book.id, userId: user.id },
    };
    const created = await request(`/${resource}`, 'POST', createData[resource]);
    expect(created.status).toBe(201);
    expect(created.body).not.toHaveProperty('passwordHash');
    const id = created.body.id;
    const list = await request(`/${resource}`);
    expect(list.status).toBe(200);
    expect(list.body.some((record: { id: number }) => record.id === id)).toBe(true);
    expect(JSON.stringify(list.body)).not.toContain('passwordHash');
    expect((await request(`/${resource}/${id}`)).body).toEqual(created.body);
    const updateData: Record<string, object> = {
      authors: { name: 'Изменённый автор' },
      categories: { name: 'Изменённая категория' },
      books: { title: 'Изменённая книга' },
      users: { name: 'Изменённый читатель' },
      loans: { returnedAt: new Date(Date.now() + 1000).toISOString() },
    };
    const updated = await request(`/${resource}/${id}`, 'PATCH', updateData[resource]);
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject(updateData[resource]);
    expect(updated.body).not.toHaveProperty('passwordHash');
    expect((await request(`/${resource}/${id}`, 'DELETE')).status).toBe(204);
    expect((await request(`/${resource}/${id}`)).status).toBe(404);
  });
});

test.each(['authors', 'categories', 'books', 'users', 'loans'])('%s: без сессии CRUD недоступен', async (resource) => {
  for (const [method, suffix, body] of [
    ['GET', '', undefined], ['GET', '/1', undefined], ['POST', '', {}],
    ['PATCH', '/1', {}], ['DELETE', '/1', undefined],
  ] as const) {
    expect((await request(`/${resource}${suffix}`, method, body, '')).status).toBe(401);
  }
});

test('вход нормализует email и устанавливает защищённую cookie', async () => {
  const result = await request('/auth/login', 'POST', { email: ' READER@EXAMPLE.TEST ', password }, '');
  expect(result.status).toBe(200);
  expect(result.body).toEqual({ id: user.id, name: user.name, email: user.email });
  expect(result.cookie).toContain('HttpOnly');
  expect(result.cookie).toContain('SameSite=Strict');
  expect(result.cookie).toContain('Expires=');
});

test('повторный вход создаёт новый ID сессии', async () => {
  const result = await request('/auth/login', 'POST', { email: user.email, password });
  expect(result.status).toBe(200);
  expect(result.cookie!.split(';')[0]).not.toBe(cookie);
  expect((await request('/books', 'GET', undefined, cookie)).status).toBe(401);
});

test('неверный пароль и неизвестный email отклоняются', async () => {
  for (const credentials of [{ email: user.email, password: 'wrong' }, { email: 'missing@example.test', password }]) {
    expect((await request('/auth/login', 'POST', credentials, '')).status).toBe(401);
  }
});

test('выход уничтожает сессию', async () => {
  const result = await request('/auth/logout', 'POST');
  expect(result.status).toBe(204);
  expect(result.cookie).toContain('library.sid=;');
  expect((await request('/books')).status).toBe(401);
});

test('сессия удалённого пользователя больше не работает', async () => {
  expect((await request(`/users/${user.id}`, 'DELETE')).status).toBe(204);
  expect((await request('/books')).status).toBe(401);
});

test('изменение пароля сохраняет хеш и позволяет войти новым паролем', async () => {
  const changed = await request(`/users/${user.id}`, 'PATCH', { password: 'changed-password123' });
  expect(changed.status).toBe(200);
  expect(changed.body).not.toHaveProperty('passwordHash');
  const stored = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  expect(await bcrypt.compare('changed-password123', stored.passwordHash)).toBe(true);
  expect((await request('/auth/login', 'POST', { email: user.email, password }, '')).status).toBe(401);
  expect((await request('/auth/login', 'POST', { email: user.email, password: 'changed-password123' }, '')).status).toBe(200);
});

test('повторный email отклоняется при создании и изменении', async () => {
  expect((await request('/users', 'POST', { name: 'Дубликат', email: ' READER@EXAMPLE.TEST ', password })).status).toBe(409);
  const another = await request('/users', 'POST', { name: 'Другой', email: 'other@example.test', password });
  expect((await request(`/users/${another.body.id}`, 'PATCH', { email: user.email })).status).toBe(409);
});

test.each(['authors', 'categories', 'books', 'users', 'loans'])('%s: пустой PATCH и несуществующая запись', async (resource) => {
  const id = resource === 'authors' ? author.id : resource === 'categories' ? category.id : resource === 'books' ? book.id : user.id;
  expect((await request(`/${resource}/${id}`, 'PATCH', {})).status).toBe(400);
  expect((await request(`/${resource}/2147483647`)).status).toBe(404);
  expect((await request(`/${resource}/2147483647`, 'DELETE')).status).toBe(404);
  expect((await request(`/${resource}/abc`)).status).toBe(400);
});

test('невалидные данные и неизвестные поля отклоняются', async () => {
  expect((await request('/authors', 'POST', { name: '  ' })).status).toBe(400);
  expect((await request('/categories', 'POST', { name: 'Категория', unexpected: true })).status).toBe(400);
  expect((await request('/books', 'POST', { title: 'Книга', authorId: '1', categoryId: category.id })).status).toBe(400);
  expect((await request('/users', 'POST', { name: 'Имя', email: 'bad', password: 'short' })).status).toBe(400);
  expect((await request(`/users/${user.id}`, 'PATCH', { passwordHash: 'raw' })).status).toBe(400);
});

test('несуществующие внешние ключи дают 400', async () => {
  expect((await request('/books', 'POST', { title: 'Книга', authorId: 2147483647, categoryId: category.id })).status).toBe(400);
  expect((await request(`/books/${book.id}`, 'PATCH', { categoryId: 2147483647 })).status).toBe(400);
  expect((await request('/loans', 'POST', { bookId: 2147483647, userId: user.id })).status).toBe(400);
  expect((await request('/loans', 'POST', { bookId: book.id, userId: 2147483647 })).status).toBe(400);
});

test('удаление связанных записей запрещено', async () => {
  expect((await request(`/authors/${author.id}`, 'DELETE')).status).toBe(409);
  expect((await request(`/categories/${category.id}`, 'DELETE')).status).toBe(409);
  await request('/loans', 'POST', { bookId: book.id, userId: user.id });
  expect((await request(`/books/${book.id}`, 'DELETE')).status).toBe(409);
  expect((await request(`/users/${user.id}`, 'DELETE')).status).toBe(409);
});

test('повторная выдача запрещена, после возврата книга снова доступна', async () => {
  const created = await request('/loans', 'POST', { bookId: book.id, userId: user.id });
  expect(created.status).toBe(201);
  expect(created.body.returnedAt).toBeNull();
  expect((await request('/loans', 'POST', { bookId: book.id, userId: user.id })).status).toBe(409);
  expect((await request(`/loans/${created.body.id}`, 'PATCH', { returnedAt: '2000-01-01T00:00:00Z' })).status).toBe(400);
  expect((await request(`/loans/${created.body.id}`, 'PATCH', { returnedAt: null })).status).toBe(400);
  expect((await request(`/loans/${created.body.id}`, 'PATCH', { returnedAt: new Date(Date.now() + 1000).toISOString() })).status).toBe(200);
  expect((await request('/loans', 'POST', { bookId: book.id, userId: user.id })).status).toBe(201);
});

test('параллельные HTTP-запросы создают только одну активную выдачу', async () => {
  const results = await Promise.all([
    request('/loans', 'POST', { bookId: book.id, userId: user.id }),
    request('/loans', 'POST', { bookId: book.id, userId: user.id }),
  ]);
  expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
  expect(await db.loan.count({ where: { bookId: book.id, returnedAt: null } })).toBe(1);
});

test('транзакция репозитория защищает от гонки без предварительной проверки сервиса', async () => {
  const repository = new LoanRepository(db);
  const results = await Promise.allSettled([
    repository.create({ bookId: book.id, userId: user.id }),
    repository.create({ bookId: book.id, userId: user.id }),
  ]);
  expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
  expect(await db.loan.count({ where: { bookId: book.id, returnedAt: null } })).toBe(1);
});

test('ошибочный JSON, слишком большое тело и неизвестный маршрут обрабатываются', async () => {
  const malformed = await fetch(`${baseUrl}/api/authors`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: '{bad',
  });
  expect(malformed.status).toBe(400);
  expect(await malformed.json()).toHaveProperty('message');
  const oversized = await request('/authors', 'POST', { name: 'a'.repeat(20000) });
  expect(oversized.status).toBe(413);
  expect((await request('/not-found')).status).toBe(404);
});

describe('CRUD репозиториев на настоящей PostgreSQL', () => {
  test.each(['author', 'category'] as const)('%s', async (model) => {
    const repository = model === 'author' ? new AuthorRepository(db) : new CategoryRepository(db);
    const created = await repository.create({ name: 'Новая запись' });
    expect((await repository.findAll()).some((record) => record.id === created.id)).toBe(true);
    expect(await repository.findById(created.id)).toEqual(created);
    expect((await repository.update(created.id, { name: 'Изменено' })).name).toBe('Изменено');
    await repository.delete(created.id);
    expect(await repository.findById(created.id)).toBeNull();
  });
  test('book', async () => {
    const repository = new BookRepository(db);
    const created = await repository.create({ title: 'Новая книга', authorId: author.id, categoryId: category.id });
    expect(await repository.findAll()).toContainEqual(created);
    expect(await repository.findById(created.id)).toEqual(created);
    expect((await repository.update(created.id, { title: 'Изменено' })).title).toBe('Изменено');
    await repository.delete(created.id);
    expect(await repository.findById(created.id)).toBeNull();
  });
  test('user', async () => {
    const repository = new UserRepository(db);
    const created = await repository.create({ name: 'Новый', email: 'repo@example.test', passwordHash });
    expect(await repository.findAll()).toContainEqual(created);
    expect(await repository.findById(created.id)).toEqual(created);
    expect(await repository.findByEmail(created.email)).toEqual(created);
    expect((await repository.update(created.id, { name: 'Изменено' })).name).toBe('Изменено');
    await repository.delete(created.id);
    expect(await repository.findById(created.id)).toBeNull();
  });
  test('loan', async () => {
    const repository = new LoanRepository(db);
    const created = await repository.create({ bookId: book.id, userId: user.id });
    expect(await repository.findAll()).toContainEqual(created);
    expect(await repository.findById(created.id)).toEqual(created);
    expect(await repository.findOpenByBook(book.id)).toEqual(created);
    const returnedAt = new Date(Date.now() + 1000);
    expect((await repository.update(created.id, { returnedAt })).returnedAt).toEqual(returnedAt);
    expect(await repository.findOpenByBook(book.id)).toBeNull();
    await repository.delete(created.id);
    expect(await repository.findById(created.id)).toBeNull();
  });
});
