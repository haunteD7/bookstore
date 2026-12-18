import { BookRepository } from '../repositories/book.repository';
import { AuthorRepository } from '../repositories/author.repository';
import { CategoryRepository } from '../repositories/category.repository';
import { BookCreate, BookUpdate } from '../dto/schemas';
import { AppError } from '../errors';

export class BookService {
  constructor(
    private readonly repository: BookRepository,
    private readonly authors: AuthorRepository,
    private readonly categories: CategoryRepository,
  ) {}

  findAll() { return this.repository.findAll(); }
  async findById(id: number) {
    const record = await this.repository.findById(id);
    if (!record) throw new AppError(404, 'Книга не найдена');
    return record;
  }
  private async checkRelations(data: BookUpdate) {
    if (data.authorId !== undefined && !await this.authors.findById(data.authorId)) {
      throw new AppError(400, 'Указанный автор не существует');
    }
    if (data.categoryId !== undefined && !await this.categories.findById(data.categoryId)) {
      throw new AppError(400, 'Указанная категория не существует');
    }
  }
  async create(data: BookCreate) {
    await this.checkRelations(data);
    return this.repository.create(data);
  }
  async update(id: number, data: BookUpdate) {
    await this.findById(id);
    await this.checkRelations(data);
    return this.repository.update(id, data);
  }
  async delete(id: number) {
    await this.findById(id);
    await this.repository.delete(id);
  }
}
