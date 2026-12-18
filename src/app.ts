import express from 'express';
import session from 'express-session';
import { PrismaClient } from '@prisma/client';
import { Config } from './config';
import { AuthorRepository } from './repositories/author.repository';
import { CategoryRepository } from './repositories/category.repository';
import { BookRepository } from './repositories/book.repository';
import { UserRepository } from './repositories/user.repository';
import { LoanRepository } from './repositories/loan.repository';
import { AuthorService } from './services/author.service';
import { CategoryService } from './services/category.service';
import { BookService } from './services/book.service';
import { UserService } from './services/user.service';
import { LoanService } from './services/loan.service';
import { AuthService } from './services/auth.service';
import { AuthorController } from './controllers/author.controller';
import { CategoryController } from './controllers/category.controller';
import { BookController } from './controllers/book.controller';
import { UserController } from './controllers/user.controller';
import { LoanController } from './controllers/loan.controller';
import { AuthController } from './controllers/auth.controller';
import { requireSession } from './middleware/require-session';
import { errorHandler } from './middleware/error-handler';

export function createApp(db: PrismaClient, config: Config) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));
  app.use(session({
    name: 'library.sid',
    secret: config.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'strict',
      secure: config.NODE_ENV === 'production',
      maxAge: 60 * 60 * 1000,
    },
  }));

  // Явная сборка зависимостей вместо DI-контейнера.
  const authors = new AuthorRepository(db);
  const categories = new CategoryRepository(db);
  const books = new BookRepository(db);
  const users = new UserRepository(db);
  const loans = new LoanRepository(db);
  const author = new AuthorController(new AuthorService(authors));
  const category = new CategoryController(new CategoryService(categories));
  const book = new BookController(new BookService(books, authors, categories));
  const user = new UserController(new UserService(users));
  const loan = new LoanController(new LoanService(loans, books, users));
  const auth = new AuthController(new AuthService(users));

  app.post('/api/auth/login', auth.login);
  app.post('/api/auth/logout', auth.logout);
  app.use('/api', requireSession(db));

  app.get('/api/authors', author.list);
  app.get('/api/authors/:id', author.get);
  app.post('/api/authors', author.create);
  app.patch('/api/authors/:id', author.update);
  app.delete('/api/authors/:id', author.delete);

  app.get('/api/categories', category.list);
  app.get('/api/categories/:id', category.get);
  app.post('/api/categories', category.create);
  app.patch('/api/categories/:id', category.update);
  app.delete('/api/categories/:id', category.delete);

  app.get('/api/books', book.list);
  app.get('/api/books/:id', book.get);
  app.post('/api/books', book.create);
  app.patch('/api/books/:id', book.update);
  app.delete('/api/books/:id', book.delete);

  app.get('/api/users', user.list);
  app.get('/api/users/:id', user.get);
  app.post('/api/users', user.create);
  app.patch('/api/users/:id', user.update);
  app.delete('/api/users/:id', user.delete);

  app.get('/api/loans', loan.list);
  app.get('/api/loans/:id', loan.get);
  app.post('/api/loans', loan.create);
  app.patch('/api/loans/:id', loan.update);
  app.delete('/api/loans/:id', loan.delete);

  app.use((_req, res) => { res.status(404).json({ message: 'Маршрут не найден' }); });
  app.use(errorHandler);
  return app;
}
