// Otisky všeho, co se během měření nesmí změnit: pomoc, dovednosti, nastavení obou stran, zadání a kopie Golema.
import { createHash } from 'node:crypto';
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const PRESET = /^preset = "[^"]*"/m; // kolo s etapami střídá model, jeho jméno do otisku nepatří
async function hash(path, stages) {
  const h = createHash('sha256'), walk = async (p) => { if ((await stat(p)).isDirectory()) { for (const f of (await readdir(p)).sort()) if (f !== '__pycache__') await walk(join(p, f)); } else h.update(relative(path, p).replaceAll('\\', '/')).update(stages && p.endsWith('local.toml') ? (await readFile(p, 'utf8')).replace(PRESET, 'preset') : await readFile(p)); };
  await walk(path); return h.digest('hex').slice(0, 16);
}
export async function freeze(root) {
  const kolo = JSON.parse(await readFile(join(root, 'kolo.json'), 'utf8').catch(() => '{"zadani":"zadani"}')), parts = { modul: join(root, 'modul'), atelier: join(root, 's/atelier'), dovednosti: join(root, 'dovednost'), 'nastavení bez': join(root, 'bez/config'), 'nastavení s': join(root, 's/config'), 'zadání': join(HERE, kolo.zadani), golem: join(root, 'bin/golem.exe') }, out = {};
  for (const [k, p] of Object.entries(parts)) if (existsSync(p)) out[k] = await hash(p, !!kolo.etapy); return out;
}
