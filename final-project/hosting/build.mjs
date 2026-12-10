import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const folder = 'dist/server';
await rm(folder, { recursive: true, force: true });
await mkdir(folder, { recursive: true });
await cp('.wrangler/bundle/index.js', folder + '/index.js');
const config = JSON.parse(await readFile('wrangler.jsonc', 'utf8'));
config.main = 'index.js';
config.assets.directory = '../client';
await writeFile(folder + '/wrangler.json', JSON.stringify(config, null, 2));
