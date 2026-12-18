import { z } from 'zod';
import { User } from '@prisma/client';

const name = z.string().trim().min(1).max(200);
const id = z.number().int().positive().max(2147483647);
const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
// bcrypt использует не более 72 байт пароля, а не 72 символов.
const password = z.string().min(8).refine(
  (value) => Buffer.byteLength(value, 'utf8') <= 72,
  'Пароль должен занимать не более 72 байт UTF-8',
);
const nonEmpty = (value: object) => Object.keys(value).length > 0;

export const idParams = z.object({ id: z.coerce.number().int().positive().max(2147483647) });
export const authorCreate = z.strictObject({ name });
export const authorUpdate = authorCreate.partial().refine(nonEmpty, 'Передайте хотя бы одно поле');
export const categoryCreate = z.strictObject({ name });
export const categoryUpdate = categoryCreate.partial().refine(nonEmpty, 'Передайте хотя бы одно поле');
export const bookCreate = z.strictObject({ title: name, authorId: id, categoryId: id });
export const bookUpdate = bookCreate.partial().refine(nonEmpty, 'Передайте хотя бы одно поле');
export const userCreate = z.strictObject({ name, email, password });
export const userUpdate = userCreate.partial().refine(nonEmpty, 'Передайте хотя бы одно поле');
export const loanCreate = z.strictObject({ bookId: id, userId: id });
// Возврат закрывает выдачу. Повторное открытие через null намеренно не поддерживается.
export const loanUpdate = z.strictObject({ returnedAt: z.iso.datetime({ offset: true }).transform((s) => new Date(s)) });
export const loginSchema = z.strictObject({ email, password: z.string().min(1).refine((s) => Buffer.byteLength(s) <= 72) });

export type AuthorCreate = z.infer<typeof authorCreate>;
export type AuthorUpdate = z.infer<typeof authorUpdate>;
export type CategoryCreate = z.infer<typeof categoryCreate>;
export type CategoryUpdate = z.infer<typeof categoryUpdate>;
export type BookCreate = z.infer<typeof bookCreate>;
export type BookUpdate = z.infer<typeof bookUpdate>;
export type UserCreate = z.infer<typeof userCreate>;
export type UserUpdate = z.infer<typeof userUpdate>;
export type LoanCreate = z.infer<typeof loanCreate>;
export type LoanUpdate = z.infer<typeof loanUpdate>;
export type LoginInput = z.infer<typeof loginSchema>;

export function publicUser(user: User) {
  return { id: user.id, name: user.name, email: user.email };
}
