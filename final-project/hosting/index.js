import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import express from 'express';
import { createApi } from '../server/api.ts';
import { createStore, seedStatements } from '../server/store.ts';

const app = express();
app.disable('x-powered-by');

const statement = (sql, args) => env.DB.prepare(sql).bind(...args);
const store = createStore({
  async all(sql, args) {
    return (await statement(sql, args).all()).results;
  },
  async run(sql, args) {
    return (await statement(sql, args).run()).meta.changes;
  },
});

let initialized = false;
app.use('/api', async (_req, res, next) => {
  if (!initialized) {
    try {
      await env.DB.batch(seedStatements.map(({ sql, args }) => statement(sql, args)));
      initialized = true;
    } catch (error) {
      console.error('Atlas seed', error);
      res.status(503).json({ message: 'Хранилище временно недоступно.' });
      return;
    }
  }
  next();
}, createApi(store));

app.listen(3000);
const api = httpServerHandler({ port: 3000 });
export default {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) return api.fetch(request);
    const response = await env.ASSETS.fetch(request);
    const navigation = request.headers.get('Accept')?.includes('text/html') || request.mode === 'navigate';
    if (response.status === 404 && request.method === 'GET' && navigation && !pathname.startsWith('/assets/')) {
      return env.ASSETS.fetch(new URL('/index.html', request.url));
    }
    return response;
  },
};
