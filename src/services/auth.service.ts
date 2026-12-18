import bcrypt from 'bcrypt';
import { UserRepository } from '../repositories/user.repository';
import { LoginInput, publicUser } from '../dto/schemas';
import { AppError } from '../errors';

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  async login(data: LoginInput) {
    const user = await this.users.findByEmail(data.email);
    if (!user || !await bcrypt.compare(data.password, user.passwordHash)) {
      throw new AppError(401, 'Неверный email или пароль');
    }
    return publicUser(user);
  }
}
