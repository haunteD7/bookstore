import { authorCreate, authorUpdate, bookCreate, idParams, loanUpdate, userCreate, userUpdate } from '../../src/dto/schemas';

test('email нормализуется, имя очищается от пробелов', () => {
  expect(userCreate.parse({ name: ' Имя ', email: ' READER@EXAMPLE.TEST ', password: 'password123' }))
    .toEqual({ name: 'Имя', email: 'reader@example.test', password: 'password123' });
});

test.each([{}, { name: '' }, { name: '   ' }, { name: 'Автор', extra: true }])('невалидный автор: %j', (value) => {
  expect(authorCreate.safeParse(value).success).toBe(false);
});

test('PATCH должен содержать хотя бы одно поле', () => {
  expect(authorUpdate.safeParse({}).success).toBe(false);
  expect(userUpdate.safeParse({}).success).toBe(false);
});

test.each(['0', '-1', 'abc', '1.5', '2147483648'])('невалидный ID: %s', (id) => {
  expect(idParams.safeParse({ id }).success).toBe(false);
});

test('книга не принимает строковые внешние ключи', () => {
  expect(bookCreate.safeParse({ title: 'Книга', authorId: '1', categoryId: 1 }).success).toBe(false);
});

test('пароль ограничен байтами UTF-8, не числом символов', () => {
  expect(userCreate.safeParse({ name: 'Имя', email: 'a@example.test', password: 'я'.repeat(37) }).success).toBe(false);
  expect(userCreate.safeParse({ name: 'Имя', email: 'a@example.test', password: 'a'.repeat(72) }).success).toBe(true);
});

test('API не принимает passwordHash', () => {
  expect(userUpdate.safeParse({ passwordHash: 'hash' }).success).toBe(false);
});

test('возврат принимает ISO-дату и запрещает изменение других полей', () => {
  expect(loanUpdate.parse({ returnedAt: '2026-01-01T10:00:00Z' }).returnedAt).toBeInstanceOf(Date);
  expect(loanUpdate.safeParse({ returnedAt: null }).success).toBe(false);
  expect(loanUpdate.safeParse({ returnedAt: 'not-date' }).success).toBe(false);
  expect(loanUpdate.safeParse({ returnedAt: '2026-01-01T10:00:00Z', bookId: 2 }).success).toBe(false);
});
