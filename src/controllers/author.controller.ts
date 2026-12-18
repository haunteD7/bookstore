import { Request, Response } from 'express';
import { AuthorService } from '../services/author.service';
import { idParams, authorCreate, authorUpdate } from '../dto/schemas';

export class AuthorController {
  constructor(private readonly service: AuthorService) {}

  list = async (_req: Request, res: Response) => {
    res.json(await this.service.findAll());
  };
  get = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    res.json(await this.service.findById(id));
  };
  create = async (req: Request, res: Response) => {
    const data = authorCreate.parse(req.body);
    res.status(201).json(await this.service.create(data));
  };
  update = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    const data = authorUpdate.parse(req.body);
    res.json(await this.service.update(id, data));
  };
  delete = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    await this.service.delete(id);
    res.status(204).end();
  };
}
