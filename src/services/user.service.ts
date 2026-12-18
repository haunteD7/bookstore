import bcrypt from 'bcrypt';
import { UserRepository } from '../repositories/user.repository';
import { publicUser, UserCreate, UserUpdate } from '../dto/schemas';
import { AppError } from '../errors';

export class UserService {
  constructor(private readonly repository: UserRepository) {}

  async findAll() { return (await this.repository.findAll()).map(publicUser); }
  async findById(id: number) {
    const record = await this.repository.findById(id);
    if (!record) throw new AppError(404, 'Пользователь не найден');
    return publicUser(record);
  }
  async create(data: UserCreate) {
    const { password, ...fields } = data;
    const passwordHash = await bcrypt.hash(password, 10);
    return publicUser(await this.repository.create({ ...fields, passwordHash }));
  }
  async update(id: number, data: UserUpdate) {
    await this.findById(id);
    const { password, ...fields } = data;
    const update = password === undefined ? fields : { ...fields, passwordHash: await bcrypt.hash(password, 10) };
    return publicUser(await this.repository.update(id, update));
  }
  async delete(id: number) {
    await this.findById(id);
    await this.repository.delete(id);
  }
}
