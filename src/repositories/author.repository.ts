import { PrismaClient } from '@prisma/client';
import { AuthorCreate, AuthorUpdate } from '../dto/schemas';

export class AuthorRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll() { return this.db.author.findMany({ orderBy: { id: 'asc' } }); }
  findById(id: number) { return this.db.author.findUnique({ where: { id } }); }
  create(data: AuthorCreate) { return this.db.author.create({ data }); }
  update(id: number, data: AuthorUpdate) { return this.db.author.update({ where: { id }, data }); }
  delete(id: number) { return this.db.author.delete({ where: { id } }); }
}
