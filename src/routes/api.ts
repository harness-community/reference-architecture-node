import { Router, Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { dataService } from '../services/dataService';
import { CreateItemDto, UpdateItemDto } from '../types';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const createItemSchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  description: Joi.string().min(1).max(500).required(),
});

const updateItemSchema = Joi.object({
  name: Joi.string().min(1).max(100),
  description: Joi.string().min(1).max(500),
}).min(1);

const validateBody = (schema: Joi.ObjectSchema) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const validationResult = schema.validate(req.body, { abortEarly: false });

    if (validationResult.error) {
      const details = validationResult.error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      throw new AppError(400, 'Validation failed', 'VALIDATION_ERROR', details);
    }

    // Joi validates and transforms the value, safe to assign
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    req.body = validationResult.value;
    next();
  };
};

router.get('/items', (_req: Request, res: Response) => {
  const items = dataService.getAllItems();
  res.json({
    data: items,
    count: items.length,
  });
});

router.get('/items/:id', (req: Request, res: Response) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const item = dataService.getItemById(id);
  res.json({ data: item });
});

router.post('/items', validateBody(createItemSchema), (req: Request, res: Response) => {
  const dto = req.body as CreateItemDto;
  const item = dataService.createItem(dto);
  res.status(201).json({ data: item });
});

router.put('/items/:id', validateBody(updateItemSchema), (req: Request, res: Response) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const dto = req.body as UpdateItemDto;
  const item = dataService.updateItem(id, dto);
  res.json({ data: item });
});

router.delete('/items/:id', (req: Request, res: Response) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  dataService.deleteItem(id);
  res.status(204).send();
});

export default router;
