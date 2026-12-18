import { Prisma, PrismaClient } from '@prisma/client';

export class UserRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll() { return this.db.user.findMany({ orderBy: { id: 'asc' } }); }
  findById(id: number) { return this.db.user.findUnique({ where: { id } }); }
  findByEmail(email: string) { return this.db.user.findUnique({ where: { email } }); }
  create(data: Prisma.UserCreateInput) { return this.db.user.create({ data }); }
  update(id: number, data: Prisma.UserUpdateInput) { return this.db.user.update({ where: { id }, data }); }
  delete(id: number) { return this.db.user.delete({ where: { id } }); }
}
