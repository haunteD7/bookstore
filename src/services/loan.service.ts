import { LoanRepository } from '../repositories/loan.repository';
import { BookRepository } from '../repositories/book.repository';
import { UserRepository } from '../repositories/user.repository';
import { LoanCreate, LoanUpdate } from '../dto/schemas';
import { AppError } from '../errors';

export class LoanService {
  constructor(
    private readonly repository: LoanRepository,
    private readonly books: BookRepository,
    private readonly users: UserRepository,
  ) {}

  findAll() { return this.repository.findAll(); }
  async findById(id: number) {
    const record = await this.repository.findById(id);
    if (!record) throw new AppError(404, 'Выдача не найдена');
    return record;
  }
  async create(data: LoanCreate) {
    if (!await this.books.findById(data.bookId)) throw new AppError(400, 'Указанная книга не существует');
    if (!await this.users.findById(data.userId)) throw new AppError(400, 'Указанный пользователь не существует');
    if (await this.repository.findOpenByBook(data.bookId)) throw new AppError(409, 'Книга уже выдана');
    return this.repository.create(data);
  }
  async update(id: number, data: LoanUpdate) {
    const loan = await this.findById(id);
    if (data.returnedAt < loan.loanedAt) throw new AppError(400, 'Возврат не может быть раньше выдачи');
    return this.repository.update(id, data);
  }
  async delete(id: number) {
    await this.findById(id);
    await this.repository.delete(id);
  }
}
