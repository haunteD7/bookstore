import { PrismaClient } from '@prisma/client';
import { BookCreate, BookUpdate } from '../dto/schemas';

export class BookRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll() { return this.db.book.findMany({ orderBy: { id: 'asc' } }); }
  findById(id: number) { return this.db.book.findUnique({ where: { id } }); }
  create(data: BookCreate) { return this.db.book.create({ data }); }
  update(id: number, data: BookUpdate) { return this.db.book.update({ where: { id }, data }); }
  delete(id: number) { return this.db.book.delete({ where: { id } }); }
}
