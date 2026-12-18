import { Request, Response } from 'express';
import { CategoryService } from '../services/category.service';
import { idParams, categoryCreate, categoryUpdate } from '../dto/schemas';

export class CategoryController {
  constructor(private readonly service: CategoryService) {}

  list = async (_req: Request, res: Response) => {
    res.json(await this.service.findAll());
  };
  get = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    res.json(await this.service.findById(id));
  };
  create = async (req: Request, res: Response) => {
    const data = categoryCreate.parse(req.body);
    res.status(201).json(await this.service.create(data));
  };
  update = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    const data = categoryUpdate.parse(req.body);
    res.json(await this.service.update(id, data));
  };
  delete = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    await this.service.delete(id);
    res.status(204).end();
  };
}
