import express from 'express';
import { createServer as createHttpServer } from 'node:http';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp, projectRoot } from './app.ts';

const production = process.argv.includes('--production') || process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 5183);
const host = process.env.HOST || (production ? '0.0.0.0' : '127.0.0.1');
const app = createApp();
const dist = resolve(projectRoot, 'dist/client');
const server = createHttpServer(app);
let closeVite: (() => Promise<void>) | undefined;

if (production) {
  if (!existsSync(resolve(dist, 'index.html'))) throw new Error('Сначала соберите клиент командой pnpm build.');
  app.use('/assets', express.static(resolve(dist, 'assets'), { immutable: true, maxAge: '1y' }));
  app.use(express.static(dist, { index: false }));
  app.get('/{*path}', (req, res) => {
    if (!req.accepts('html') || req.path.startsWith('/assets/')) { res.sendStatus(404); return; }
    res.sendFile(resolve(dist, 'index.html'));
  });
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ root: projectRoot, server: { middlewareMode: true, hmr: { server } } });
  closeVite = () => vite.close();
  app.use(vite.middlewares);
}

server.listen(port, host, () => console.log(`Атлас обзора — http://${host}:${port}`));
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, async () => {
    await closeVite?.();
    server.close(() => { app.locals.closeDatabase(); process.exit(0); });
  });
}
