import { Prisma, PrismaClient } from '@prisma/client';
import { LoanCreate, LoanUpdate } from '../dto/schemas';
import { AppError } from '../errors';

export class LoanRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll() { return this.db.loan.findMany({ orderBy: { id: 'asc' } }); }
  findById(id: number) { return this.db.loan.findUnique({ where: { id } }); }
  findOpenByBook(bookId: number) {
    return this.db.loan.findFirst({ where: { bookId, returnedAt: null } });
  }

  // Проверка и запись используют одну транзакцию. Обычная проверка в сервисе
  // даёт понятную ошибку, а повторная здесь защищает от параллельных запросов.
  create(data: LoanCreate) {
    return this.db.$transaction(async (tx) => {
      const open = await tx.loan.findFirst({ where: { bookId: data.bookId, returnedAt: null } });
      if (open) throw new AppError(409, 'Книга уже выдана');
      return tx.loan.create({ data });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  update(id: number, data: LoanUpdate) {
    return this.db.loan.update({ where: { id }, data });
  }
  delete(id: number) { return this.db.loan.delete({ where: { id } }); }
}
