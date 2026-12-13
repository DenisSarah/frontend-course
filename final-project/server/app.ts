import express from 'express';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import type { Spot } from '../shared/model.ts';
import { createApi } from './api.ts';
import { createStore, seedStatements } from './store.ts';

export const projectRoot = fileURLToPath(new URL('..', import.meta.url));

export function createApp({ dataFile = process.env.DATA_FILE || 'data/atlas.sqlite', clientOrigin = process.env.CLIENT_ORIGIN } = {}) {
  const path = dataFile === ':memory:' ? dataFile : resolve(projectRoot, dataFile);
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; BEGIN IMMEDIATE');
    const existing = db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'atlas_meta'").get();
    if (!existing) db.exec(readFileSync(new URL('../drizzle/0000_atlas.sql', import.meta.url), 'utf8'));
    for (const { sql, args } of seedStatements) db.prepare(sql).run(...args);
    db.exec('COMMIT');
  } catch (error) {
    db.close();
    throw error;
  }

  const store = createStore({
    all: (sql, args) => db.prepare(sql).all(...args) as unknown as Spot[],
    run: (sql, args) => Number(db.prepare(sql).run(...args).changes),
  });
  const app = express();
  app.disable('x-powered-by');
  app.locals.closeDatabase = () => db.close();
  if (clientOrigin) {
    app.use('/api', (req, res, next) => {
      res.vary('Origin');
      if (req.get('Origin') === clientOrigin) {
        res.set({
          'Access-Control-Allow-Origin': clientOrigin,
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        });
        if (req.method === 'OPTIONS') { res.sendStatus(204); return; }
      }
      next();
    });
  }
  app.use('/api', createApi(store));
  return app;
}
