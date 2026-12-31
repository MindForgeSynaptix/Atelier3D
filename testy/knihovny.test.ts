// Stahování knihoven: podvržený nebo jinak velký soubor se nesmí uložit. Všechno běží proti místnímu serveru.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fetchChecked, install } from '../nastroje/knihovny.mjs';

let server: Server, base = '', dir = ''; const body = 'window.X = 1;', sha = createHash('sha256').update(body).digest('hex');
before(async () => { dir = await mkdtemp(join(tmpdir(), 'atelier-kn-')); server = createServer((q, r) => { if (q.url === '/jinam') { r.writeHead(302, { location: '/a.js' }); r.end(); } else if (q.url === '/dlouhy') r.end(body.repeat(9)); else if (q.url === '/zmeneny') r.end(body.replace('1', '2')); else r.end(body); }).listen(0, '127.0.0.1'); await new Promise((ok) => server.once('listening', ok)); base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`; });
after(async () => { server.close(); await rm(dir, { recursive: true, force: true }); });
const file = (path: string, more = {}) => ({ name: 'x', version: '1.0.0', license: 'MIT', url: base + path, path: 'x/a.js', size: body.length, sha256: sha, ...more });

test('uloží se jen soubor se stejnou velikostí i otiskem', async () => {
  await fetchChecked(file('/a.js'), join(dir, 'ok.js'), true); assert.equal(await readFile(join(dir, 'ok.js'), 'utf8'), body);
  await fetchChecked(file('/a.js', { sha256: undefined, integrity: 'sha512-' + createHash('sha512').update(body).digest('base64') }), join(dir, 'ok2.js'), true);
  await assert.rejects(fetchChecked(file('/zmeneny'), join(dir, 'z.js'), true), /otisk nesedí/); await assert.rejects(fetchChecked(file('/dlouhy'), join(dir, 'd.js'), true), /velikost přesahuje/); await assert.rejects(fetchChecked(file('/jinam'), join(dir, 'j.js'), true));
  await assert.rejects(fetchChecked(file('/a.js'), join(dir, 'h.js')), /Nepovolená adresa/); await assert.rejects(fetchChecked(file('/a.js', { url: 'https://example.com/a.js' }), join(dir, 'h.js')), /Nepovolená adresa/);
  assert.deepEqual((await readdir(dir)).sort(), ['ok.js', 'ok2.js']);
});
test('knihovna enginu jde do vendor/ i s otiskem, při chybě nevznikne nic', async () => {
  const vendor = join(dir, 'vendor'), quiet = { vendor, local: true, log: () => {} };
  await assert.rejects(install('enginy', { files: [file('/a.js'), file('/zmeneny', { path: 'x/b.js' })] }, quiet), /otisk nesedí/); assert.ok(!existsSync(vendor));
  await install('enginy', { files: [file('/a.js')] }, quiet); const o = JSON.parse(await readFile(join(vendor, 'otisky.json'), 'utf8')); assert.equal(o.x.files['a.js'], sha); assert.equal(o.x.version, '1.0.0');
});
test('seznam má u každého souboru povolenou adresu, velikost a otisk', async () => {
  const list = JSON.parse(await readFile(join(import.meta.dirname, '../nastroje/knihovny.json'), 'utf8'));
  for (const g of Object.values<any>(list)) for (const f of g.files) { assert.match(f.url, /^https:\/\/(cdn\.jsdelivr\.net|registry\.npmjs\.org|files\.pythonhosted\.org|download\.blender\.org)\//); assert.ok(f.size > 0 && f.license, f.name); assert.ok(/^[0-9a-f]{64}$/.test(f.sha256 ?? '') || /^sha512-/.test(f.integrity ?? ''), f.name); if (f.path) assert.ok(!f.path.includes('..')); }
});
