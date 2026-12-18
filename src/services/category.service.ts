import { CategoryRepository } from '../repositories/category.repository';
import { CategoryCreate, CategoryUpdate } from '../dto/schemas';
import { AppError } from '../errors';

export class CategoryService {
  constructor(private readonly repository: CategoryRepository) {}

  findAll() { return this.repository.findAll(); }
  async findById(id: number) {
    const record = await this.repository.findById(id);
    if (!record) throw new AppError(404, 'Категория: запись не найдена');
    return record;
  }
  create(data: CategoryCreate) { return this.repository.create(data); }
  async update(id: number, data: CategoryUpdate) {
    await this.findById(id);
    return this.repository.update(id, data);
  }
  async delete(id: number) {
    await this.findById(id);
    await this.repository.delete(id);
  }
}
