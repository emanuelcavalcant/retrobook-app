// Banco D1 de mentira para os testes: o mesmo schema.sql do Cloudflare, num SQLite em memória do próprio Node.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

export function fakeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../../db/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, args = []) => {
    const s = db.prepare(sql);
    const exec = {
      bind: (...a) => stmt(sql, a),
      first: async col => { const r = s.get(...args); return r ? (col ? r[col] : { ...r }) : null; },
      all: async () => ({ results: s.all(...args).map(r => ({ ...r })) }),
      run: async () => ({ meta: { changes: Number(s.run(...args).changes) } }),
      raw: () => (s.columns().length ? exec.all() : exec.run()),
    };
    return exec;
  };
  return {
    sqlite: db,
    prepare: sql => stmt(sql),
    batch: async list => { const out = []; for (const s of list) out.push(await s.raw()); return out; },
  };
}
