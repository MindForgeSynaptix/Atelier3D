// Stručný přehled jednoho pokusu: node mereni/prepis.mjs <transcript.json> [délka textu]
import { readFile } from 'node:fs/promises';
const [file, len = 160] = process.argv.slice(2), cut = (t, n = Number(len)) => String(t ?? '').replace(/\s+/g, ' ').slice(0, n);
const text = (c) => typeof c === 'string' ? c : (c ?? []).map((p) => p.text ?? `[${p.type}]`).join(' ');
JSON.parse(await readFile(file, 'utf8')).forEach((m, i) => {
  if (m.role === 'system') return console.log(i, 'SYSTÉM', text(m.content).length, 'znaků');
  const calls = m.tool_calls ?? []; console.log(i, m.role, cut(text(m.content)));
  for (const c of calls) { const f = c.function ?? c; const a = typeof f.arguments === 'string' ? f.arguments : JSON.stringify(f.arguments ?? f.args); console.log('   ⇒', f.name ?? f.tool, `(${a?.length} zn.)`, cut(a)); }
});
