// POST /api/csp: avisos da segunda barreira contra scripts (_headers), enviados pelo navegador. Guarda só a regra e o site barrado, nunca a pessoa ou a página.
// Para ver, no console do D1: SELECT * FROM csp_reports ORDER BY days DESC
// shortcut: até 200 linhas e uma gravação por linha por dia, para avisos falsos não encherem o banco; apagar a tabela depois de ligar a barreira de vez.
const TABLE = 'CREATE TABLE IF NOT EXISTS csp_reports (rule TEXT NOT NULL, blocked TEXT NOT NULL, first TEXT NOT NULL, last TEXT NOT NULL, days INTEGER NOT NULL DEFAULT 1, PRIMARY KEY (rule, blocked))';
const SAVE = `INSERT INTO csp_reports (rule, blocked, first, last) SELECT ?1, ?2, ?3, ?3 WHERE (SELECT COUNT(*) FROM csp_reports) < 200 OR EXISTS (SELECT 1 FROM csp_reports WHERE rule = ?1 AND blocked = ?2)
  ON CONFLICT(rule, blocked) DO UPDATE SET last = excluded.last, days = days + 1 WHERE last <> excluded.last`;

export async function onRequestPost({ request, env }) {
  const done = new Response(null, { status: 204 });
  let r; try { r = JSON.parse((await request.text()).slice(0, 8000))['csp-report']; } catch { return done; }
  const rule = String(r?.['effective-directive'] || r?.['violated-directive'] || '').split(' ')[0], raw = String(r?.['blocked-uri'] || '');
  let blocked = raw; try { const u = new URL(raw); blocked = u.host || u.protocol; } catch {}
  if (!/^[a-z-]{3,30}$/.test(rule) || !/^[a-z0-9.:-]{2,100}$/i.test(blocked)) return done;
  const save = () => env.DB.prepare(SAVE).bind(rule, blocked, new Date().toISOString().slice(0, 10)).run();
  await save().catch(async e => { if (!/no such table/i.test(String(e?.message))) throw e; await env.DB.prepare(TABLE).run(); await save(); });
  return done;
}
