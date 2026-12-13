import express from 'express';
import type { ErrorRequestHandler, Request, Response } from 'express';
import type { ZodError } from 'zod';
import { fieldErrors, filtersSchema, spotSchema } from '../shared/model.ts';
import type { SpotStore } from './store.ts';

function invalid(res: Response, error: ZodError) {
  res.status(400).json({ message: 'Проверьте переданные данные.', fields: fieldErrors(error) });
}

function missing(res: Response) {
  res.status(404).json({ message: 'Позиция не найдена.' });
}

function readSpot(req: Request, res: Response) {
  if (!req.is('application/json')) {
    res.status(415).json({ message: 'Отправьте данные в формате application/json.' });
    return;
  }
  const result = spotSchema.safeParse(req.body);
  if (result.success) return result.data;
  invalid(res, result.error);
}

export const apiError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  const code = error.status;
  if (code === 400) res.status(400).json({ message: 'Некорректный запрос или JSON.' });
  else if (code === 413) res.status(413).json({ message: 'Слишком большой запрос.' });
  else if (code === 415) res.status(415).json({ message: 'Неподдерживаемая кодировка запроса.' });
  else {
    console.error(error);
    res.status(500).json({ message: 'Не удалось обработать запрос. Попробуйте ещё раз.' });
  }
};

export function createApi(store: SpotStore) {
  const router = express.Router();
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  router.use(express.json({ limit: '16kb' }));

  router.get('/spots', async (req, res) => {
    const result = filtersSchema.safeParse(req.query);
    if (!result.success) return invalid(res, result.error);
    res.json(await store.list(result.data));
  });

  router.get('/spots/:id', async (req, res) => {
    const spot = await store.get(req.params.id);
    if (!spot) return missing(res);
    res.json(spot);
  });

  router.post('/spots', async (req, res) => {
    const input = readSpot(req, res);
    if (!input) return;
    const spot = await store.create(input);
    res.location(`${req.baseUrl}/spots/${spot.id}`).status(201).json(spot);
  });

  router.put('/spots/:id', async (req, res) => {
    const input = readSpot(req, res);
    if (!input) return;
    const spot = await store.update(req.params.id, input);
    if (!spot) return missing(res);
    res.json(spot);
  });

  router.delete('/spots/:id', async (req, res) => {
    if (!await store.remove(req.params.id)) return missing(res);
    res.sendStatus(204);
  });

  router.use((_req, res) => { res.status(404).json({ message: 'Маршрут API не найден.' }); });
  router.use(apiError);
  return router;
}
