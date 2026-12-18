import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { loginSchema } from '../dto/schemas';

export class AuthController {
  constructor(private readonly service: AuthService) {}

  login = async (req: Request, res: Response) => {
    const user = await this.service.login(loginSchema.parse(req.body));
    // Новый ID сессии после входа предотвращает фиксацию сессии.
    await new Promise<void>((resolve, reject) => {
      req.session.regenerate((error) => error ? reject(error) : resolve());
    });
    req.session.userId = user.id;
    await new Promise<void>((resolve, reject) => {
      req.session.save((error) => error ? reject(error) : resolve());
    });
    res.json(user);
  };

  logout = async (req: Request, res: Response) => {
    await new Promise<void>((resolve, reject) => {
      req.session.destroy((error) => error ? reject(error) : resolve());
    });
    res.clearCookie('library.sid', { path: '/', httpOnly: true, sameSite: 'strict' });
    res.status(204).end();
  };
}
