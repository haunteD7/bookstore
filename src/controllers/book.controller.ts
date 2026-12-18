import { Request, Response } from 'express';
import { BookService } from '../services/book.service';
import { idParams, bookCreate, bookUpdate } from '../dto/schemas';

export class BookController {
  constructor(private readonly service: BookService) {}

  list = async (_req: Request, res: Response) => {
    res.json(await this.service.findAll());
  };
  get = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    res.json(await this.service.findById(id));
  };
  create = async (req: Request, res: Response) => {
    const data = bookCreate.parse(req.body);
    res.status(201).json(await this.service.create(data));
  };
  update = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    const data = bookUpdate.parse(req.body);
    res.json(await this.service.update(id, data));
  };
  delete = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    await this.service.delete(id);
    res.status(204).end();
  };
}
