import { AuthorRepository } from '../repositories/author.repository';
import { AuthorCreate, AuthorUpdate } from '../dto/schemas';
import { AppError } from '../errors';

export class AuthorService {
  constructor(private readonly repository: AuthorRepository) {}

  findAll() { return this.repository.findAll(); }
  async findById(id: number) {
    const record = await this.repository.findById(id);
    if (!record) throw new AppError(404, 'Автор: запись не найдена');
    return record;
  }
  create(data: AuthorCreate) { return this.repository.create(data); }
  async update(id: number, data: AuthorUpdate) {
    await this.findById(id);
    return this.repository.update(id, data);
  }
  async delete(id: number) {
    await this.findById(id);
    await this.repository.delete(id);
  }
}
