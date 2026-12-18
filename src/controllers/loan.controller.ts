import { Request, Response } from 'express';
import { LoanService } from '../services/loan.service';
import { idParams, loanCreate, loanUpdate } from '../dto/schemas';

export class LoanController {
  constructor(private readonly service: LoanService) {}

  list = async (_req: Request, res: Response) => {
    res.json(await this.service.findAll());
  };
  get = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    res.json(await this.service.findById(id));
  };
  create = async (req: Request, res: Response) => {
    const data = loanCreate.parse(req.body);
    res.status(201).json(await this.service.create(data));
  };
  update = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    const data = loanUpdate.parse(req.body);
    res.json(await this.service.update(id, data));
  };
  delete = async (req: Request, res: Response) => {
    const { id } = idParams.parse(req.params);
    await this.service.delete(id);
    res.status(204).end();
  };
}
