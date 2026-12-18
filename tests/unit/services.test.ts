import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { UserRepository } from '../../src/repositories/user.repository';
import { BookRepository } from '../../src/repositories/book.repository';
import { LoanRepository } from '../../src/repositories/loan.repository';
import { AuthorRepository } from '../../src/repositories/author.repository';
import { CategoryRepository } from '../../src/repositories/category.repository';
import { UserService } from '../../src/services/user.service';
import { AuthService } from '../../src/services/auth.service';
import { LoanService } from '../../src/services/loan.service';
import { AuthorService } from '../../src/services/author.service';
import { BookService } from '../../src/services/book.service';

// Ни один метод Prisma в этих тестах не вызывается: репозитории подменены Jest.
const db = new PrismaClient({ datasourceUrl: 'postgresql://unused:unused@localhost:1/unused_test' });
const users = new UserRepository(db);
const books = new BookRepository(db);
const loans = new LoanRepository(db);
const authors = new AuthorRepository(db);
const categories = new CategoryRepository(db);
const userService = new UserService(users);
const loanService = new LoanService(loans, books, users);
const fixtureUser = { id: 1, name: 'Читатель', email: 'reader@example.test', passwordHash: 'not-plain' };
const fixtureBook = { id: 1, title: 'Книга', authorId: 1, categoryId: 1 };
const fixtureLoan = { id: 1, bookId: 1, userId: 1, loanedAt: new Date('2026-01-02T10:00:00Z'), returnedAt: null };

beforeEach(() => jest.restoreAllMocks());
afterAll(() => db.$disconnect());

test('создание пользователя хеширует пароль и скрывает хеш в DTO', async () => {
  const create = jest.spyOn(users, 'create').mockResolvedValue(fixtureUser);
  const result = await userService.create({ name: fixtureUser.name, email: fixtureUser.email, password: 'password123' });
  const saved = create.mock.calls[0][0];
  expect(saved).not.toHaveProperty('password');
  expect(saved.passwordHash).not.toBe('password123');
  expect(await bcrypt.compare('password123', saved.passwordHash)).toBe(true);
  expect(result).toEqual({ id: 1, name: fixtureUser.name, email: fixtureUser.email });
});

test('изменение пароля также сохраняет только хеш', async () => {
  jest.spyOn(users, 'findById').mockResolvedValue(fixtureUser);
  const update = jest.spyOn(users, 'update').mockResolvedValue(fixtureUser);
  const result = await userService.update(1, { password: 'new-password123' });
  const data = update.mock.calls[0][1];
  expect(data).not.toHaveProperty('password');
  expect(await bcrypt.compare('new-password123', data.passwordHash as string)).toBe(true);
  expect(result).not.toHaveProperty('passwordHash');
});

test('список пользователей не содержит хешей', async () => {
  jest.spyOn(users, 'findAll').mockResolvedValue([fixtureUser]);
  expect((await userService.findAll())[0]).not.toHaveProperty('passwordHash');
});

test('отсутствующий пользователь возвращает 404', async () => {
  jest.spyOn(users, 'findById').mockResolvedValue(null);
  await expect(userService.findById(9)).rejects.toMatchObject({ status: 404 });
});

test('отсутствующий автор возвращает 404', async () => {
  jest.spyOn(authors, 'findById').mockResolvedValue(null);
  await expect(new AuthorService(authors).update(9, { name: 'Имя' })).rejects.toMatchObject({ status: 404 });
});

test('создание книги проверяет автора', async () => {
  jest.spyOn(authors, 'findById').mockResolvedValue(null);
  await expect(new BookService(books, authors, categories).create({ title: 'Книга', authorId: 1, categoryId: 1 }))
    .rejects.toMatchObject({ status: 400 });
});

test('создание книги проверяет категорию', async () => {
  jest.spyOn(authors, 'findById').mockResolvedValue({ id: 1, name: 'Автор' });
  jest.spyOn(categories, 'findById').mockResolvedValue(null);
  await expect(new BookService(books, authors, categories).create({ title: 'Книга', authorId: 1, categoryId: 1 }))
    .rejects.toMatchObject({ status: 400 });
});

test('занятую книгу нельзя выдать повторно', async () => {
  jest.spyOn(books, 'findById').mockResolvedValue(fixtureBook);
  jest.spyOn(users, 'findById').mockResolvedValue(fixtureUser);
  jest.spyOn(loans, 'findOpenByBook').mockResolvedValue(fixtureLoan);
  const create = jest.spyOn(loans, 'create');
  await expect(loanService.create({ bookId: 1, userId: 1 })).rejects.toMatchObject({ status: 409 });
  expect(create).not.toHaveBeenCalled();
});

test('свободную книгу можно выдать', async () => {
  jest.spyOn(books, 'findById').mockResolvedValue(fixtureBook);
  jest.spyOn(users, 'findById').mockResolvedValue(fixtureUser);
  jest.spyOn(loans, 'findOpenByBook').mockResolvedValue(null);
  jest.spyOn(loans, 'create').mockResolvedValue(fixtureLoan);
  expect(await loanService.create({ bookId: 1, userId: 1 })).toEqual(fixtureLoan);
});

test('нельзя выдать несуществующую книгу', async () => {
  jest.spyOn(books, 'findById').mockResolvedValue(null);
  await expect(loanService.create({ bookId: 1, userId: 1 })).rejects.toMatchObject({ status: 400 });
});

test('нельзя выдать книгу несуществующему пользователю', async () => {
  jest.spyOn(books, 'findById').mockResolvedValue(fixtureBook);
  jest.spyOn(users, 'findById').mockResolvedValue(null);
  await expect(loanService.create({ bookId: 1, userId: 1 })).rejects.toMatchObject({ status: 400 });
});

test('возврат раньше выдачи запрещён', async () => {
  jest.spyOn(loans, 'findById').mockResolvedValue(fixtureLoan);
  await expect(loanService.update(1, { returnedAt: new Date('2026-01-01T00:00:00Z') }))
    .rejects.toMatchObject({ status: 400 });
});

test('корректный возврат передаётся в репозиторий', async () => {
  const returnedAt = new Date('2026-01-03T00:00:00Z');
  jest.spyOn(loans, 'findById').mockResolvedValue(fixtureLoan);
  jest.spyOn(loans, 'update').mockResolvedValue({ ...fixtureLoan, returnedAt });
  expect((await loanService.update(1, { returnedAt })).returnedAt).toEqual(returnedAt);
});

describe('проверка пароля', () => {
  const auth = new AuthService(users);
  test('правильный пароль принимается', async () => {
    jest.spyOn(users, 'findByEmail').mockResolvedValue({ ...fixtureUser, passwordHash: await bcrypt.hash('password123', 4) });
    const result = await auth.login({ email: fixtureUser.email, password: 'password123' });
    expect(result.id).toBe(1);
    expect(result).not.toHaveProperty('passwordHash');
  });
  test('неправильный пароль отклоняется', async () => {
    jest.spyOn(users, 'findByEmail').mockResolvedValue({ ...fixtureUser, passwordHash: await bcrypt.hash('password123', 4) });
    await expect(auth.login({ email: fixtureUser.email, password: 'wrong' })).rejects.toMatchObject({ status: 401 });
  });
  test('неизвестный email отклоняется', async () => {
    jest.spyOn(users, 'findByEmail').mockResolvedValue(null);
    await expect(auth.login({ email: fixtureUser.email, password: 'password123' })).rejects.toMatchObject({ status: 401 });
  });
});
