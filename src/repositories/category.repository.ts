import { PrismaClient } from '@prisma/client';
import { CategoryCreate, CategoryUpdate } from '../dto/schemas';

export class CategoryRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll() { return this.db.category.findMany({ orderBy: { id: 'asc' } }); }
  findById(id: number) { return this.db.category.findUnique({ where: { id } }); }
  create(data: CategoryCreate) { return this.db.category.create({ data }); }
  update(id: number, data: CategoryUpdate) { return this.db.category.update({ where: { id }, data }); }
  delete(id: number) { return this.db.category.delete({ where: { id } }); }
}
