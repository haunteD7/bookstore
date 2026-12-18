import { Request, Response } from 'express';
import { UserService } from '../services/user.service';
import { idParams, userCreate, userUpdate } from '../dto/schemas';

export class UserController {
  constructor(private readonly service: UserService) {}

  list = async (_req: Request, res: Response) => {
    res.json(await this.service.findAll());
  };
  get = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    res.json(await this.service.findById(id));
  };
  create = async (req: Request, res: Response) => {
    const data = userCreate.parse(req.body);
    res.status(201).json(await this.service.create(data));
  };
  update = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    const data = userUpdate.parse(req.body);
    res.json(await this.service.update(id, data));
  };
  delete = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    await this.service.delete(id);
    res.status(204).end();
  };
}
