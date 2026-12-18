import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { userCreate } from '../src/dto/schemas';

const db = new PrismaClient();

async function seed() {
  const data = userCreate.parse({
    name: 'Учебный администратор',
    email: process.env.SEED_EMAIL,
    password: process.env.SEED_PASSWORD,
  });
  await db.user.upsert({
    where: { email: data.email },
    update: {},
    create: { name: data.name, email: data.email, passwordHash: await bcrypt.hash(data.password, 10) },
  });
  const author = await db.author.findFirst({ where: { name: 'Учебный автор' } })
    ?? await db.author.create({ data: { name: 'Учебный автор' } });
  const category = await db.category.findFirst({ where: { name: 'Программирование' } })
    ?? await db.category.create({ data: { name: 'Программирование' } });
  const book = await db.book.findFirst({ where: { title: 'Основы программирования', authorId: author.id, categoryId: category.id } });
  if (!book) {
    await db.book.create({ data: { title: 'Основы программирования', authorId: author.id, categoryId: category.id } });
  }
  console.log('Начальные данные готовы. Существующие записи и пароли не изменены.');
}

seed().catch(() => {
  console.error('Seed не выполнен: проверьте БД, миграции, SEED_EMAIL и SEED_PASSWORD (8–72 байта).');
  process.exitCode = 1;
}).finally(() => db.$disconnect());
