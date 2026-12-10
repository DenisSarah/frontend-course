import type { Phase, Side, Spot, SpotInput, Ward } from '../shared/model.ts';
import { initialSpots } from './seeds.ts';

export type SqlValue = string | number;

export interface SqlDriver {
  all(sql: string, args: SqlValue[]): Spot[] | Promise<Spot[]>;
  run(sql: string, args: SqlValue[]): number | Promise<number>;
}

interface Filters {
  q?: string;
  side?: Side;
  ward?: Ward;
  phase?: Phase;
}

const columns = 'id, title, side, ward, phase, x, y, note';
const insert = `INSERT INTO spots (${columns}, search_text)`;
const normalize = (text: string) => text.trim().toLowerCase().replaceAll('ё', 'е');

function values(spot: SpotInput): SqlValue[] {
  return [spot.title, spot.side, spot.ward, spot.phase, spot.x, spot.y, spot.note, normalize(spot.title + ' ' + spot.note)];
}

type Statement = { sql: string; args: SqlValue[] };

export const schemaStatements: Statement[] = [
  { sql: 'CREATE TABLE IF NOT EXISTS atlas_meta (version INTEGER PRIMARY KEY)', args: [] },
  {
    sql: `CREATE TABLE IF NOT EXISTS spots (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, side TEXT NOT NULL, ward TEXT NOT NULL,
      phase TEXT NOT NULL, x REAL NOT NULL, y REAL NOT NULL, note TEXT NOT NULL, search_text TEXT NOT NULL
    )`,
    args: [],
  },
];

export const seedStatements: Statement[] = [
  ...initialSpots.slice().reverse().map((spot) => ({
    sql: `${insert} SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM atlas_meta WHERE version = 1)`,
    args: [spot.id, ...values(spot)],
  })),
  { sql: 'INSERT OR IGNORE INTO atlas_meta(version) VALUES (1)', args: [] },
];

export const setupStatements = [...schemaStatements, ...seedStatements];

export function createStore(db: SqlDriver) {
  return {
    list({ q, side, ward, phase }: Filters) {
      const conditions: string[] = [];
      const args: SqlValue[] = [];
      for (const [column, value] of Object.entries({ side, ward, phase })) {
        if (value) {
          conditions.push(column + ' = ?');
          args.push(value);
        }
      }
      if (q?.trim()) {
        conditions.push('instr(search_text, ?) > 0');
        args.push(normalize(q));
      }
      const where = conditions.length ? ' WHERE ' + conditions.join(' AND ') : '';
      return db.all(`SELECT ${columns} FROM spots${where} ORDER BY rowid DESC`, args);
    },

    async get(id: string) {
      const rows = await db.all(`SELECT ${columns} FROM spots WHERE id = ?`, [id]);
      return rows[0];
    },

    async create(input: SpotInput) {
      const id = crypto.randomUUID();
      await db.run(`${insert} VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [id, ...values(input)]);
      return { id, ...input };
    },

    async update(id: string, input: SpotInput) {
      const count = await db.run(
        'UPDATE spots SET title=?, side=?, ward=?, phase=?, x=?, y=?, note=?, search_text=? WHERE id=?',
        [...values(input), id],
      );
      return count ? { id, ...input } : undefined;
    },

    async remove(id: string) {
      return (await db.run('DELETE FROM spots WHERE id = ?', [id])) > 0;
    },
  };
}

export type SpotStore = ReturnType<typeof createStore>;
