import type { Filters, Spot, SpotInput } from '../shared/model.ts';
import { initialSpots } from './seeds.ts';

type SqlValue = string | number | null;

export interface SqlDriver {
  all(sql: string, args: SqlValue[]): Spot[] | Promise<Spot[]>;
  run(sql: string, args: SqlValue[]): number | Promise<number>;
}

const columns = 'id, title, side, ward, phase, x, y, note';
const insert = `INSERT INTO spots (${columns}, search_text)`;
const normalize = (text: string) => text.trim().toLowerCase().replaceAll('ё', 'е');

function values(spot: SpotInput): SqlValue[] {
  return [spot.title, spot.side, spot.ward, spot.phase, spot.x, spot.y, spot.note, normalize(spot.title + ' ' + spot.note)];
}

type Statement = { sql: string; args: SqlValue[] };

export const seedStatements: Statement[] = [
  ...initialSpots.slice().reverse().map((spot) => ({
    sql: `${insert} SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM atlas_meta WHERE version = 1)`,
    args: [spot.id, ...values(spot)],
  })),
  { sql: 'INSERT OR IGNORE INTO atlas_meta(version) VALUES (1)', args: [] },
];

export function createStore(db: SqlDriver) {
  return {
    list({ side, ward, phase, q = '' }: Filters) {
      return db.all(
        `SELECT ${columns} FROM spots
         WHERE side = COALESCE(?, side)
           AND ward = COALESCE(?, ward)
           AND phase = COALESCE(?, phase)
           AND instr(search_text, ?) > 0
         ORDER BY rowid DESC`,
        [side ?? null, ward ?? null, phase ?? null, normalize(q)],
      );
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
