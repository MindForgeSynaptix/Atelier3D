// Fáze 6: živý Blender přes most. Tady běží bez okna, práci dvou v jednom okně zkouší uživatel.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { findBlender } from '../src/blender.ts';
import { connect } from './klient.ts';

let c: Awaited<ReturnType<typeof connect>>, pid = 0;
const project = 'dilna-ziva', at = (...p: string[]) => join(c.work, project, ...p), live = (a: object) => c.call('blender_live', { project, ...a }), alive = () => { try { process.kill(pid, 0); return true; } catch { return false; } };
before(async () => { c = await connect({ ATELIER_BLENDER_HIDDEN: '1' }); await c.call('start_project', { name: 'Dílna živá', template: 'model' }); });
after(async () => { if (pid && alive()) process.kill(pid); await c.close(); });

describe('živý Blender', { skip: findBlender() ? false : 'bez Blenderu' }, () => {
  test('kroky, změny uživatele, chyba, zábrany, záloha a zavření', async () => {
    assert.match((await live({ action: 'run', code: 'x = 1' })).text, /^NOT_OPEN/);
    const o = await live({ action: 'open' }); assert.ok(!o.error, o.text); assert.match(o.text, /je otevřený\. Ve scéně: /); assert.doesNotMatch(o.text, /Cube/); const n = JSON.parse(await readFile(at('.atelier/most.json'), 'utf8')); pid = n.pid; assert.match((await live({ action: 'open' })).text, /už je otevřený/);
    const a = await live({ action: 'run', label: 'deska', code: "deska = at.box('deska', (1, 0.6, 0.04), (0, 0, 0.7))\nprint('hotovo')" }); assert.match(a.text, /^KROK 1 \| přibylo deska/, a.text); assert.match(a.text, /Výpis: hotovo/); assert.match(a.text, /Ve scéně: deska střed \[0, 0, 0\.72\] 1 × 0\.6 × 0\.04 m/);
    const b = await live({ action: 'run', code: 'deska.location.z += 0.1' }); assert.match(b.text, /^KROK 2 \| deska: poloha/, b.text); // proměnná přežila
    // uživatel mezi kroky: stejný Blender, ale mimo krok modelu
    const user = (code: string) => fetch(`http://127.0.0.1:${n.port}/run`, { method: 'POST', headers: { 'x-atelier-token': n.token }, body: JSON.stringify({ code }) }).then((r) => r.json()) as any;
    await user("import threading\nt = bpy.app.timers"); const e = await live({ action: 'run', code: "a = 1\nbpy.data.objects['neni'].location.x = 2" }); assert.ok(e.error); assert.match(e.text, /^BLENDER_ERROR: řádek 2 KeyError[\s\S]*neni/, e.text);
    for (const code of ['import subprocess', "open('../venku.txt', 'w')", "bpy.ops.wm.quit_blender()", "import os\nos.system('x')"]) assert.match((await live({ action: 'run', code })).text, /^BLOCKED_CODE/, code); assert.ok(!existsSync(join(c.work, 'venku.txt')));
    const l = await live({ action: 'look' }); assert.match(l.text, /režim OBJECT/, l.text); assert.ok(l.image); if (process.env.ATELIER_FOTO) await writeFile(join(process.env.ATELIER_FOTO, 'zivy.jpg'), Buffer.from(l.image!, 'base64'));
    for (const [h, code] of [[{ 'x-atelier-token': 'spatny' }, 403], [{ 'x-atelier-token': n.token, origin: 'http://cizi.cz' }, 403]] as const) assert.equal((await fetch(`http://127.0.0.1:${n.port}/look`, { method: 'POST', headers: h, body: '{}' })).status, code);
    assert.ok(existsSync(at('.atelier/zive/posledni.blend')) && existsSync(at('.atelier/zive/pred-krokem.blend')) && existsSync(at('.atelier/zive/krok-001.py')));
    const z = await live({ action: 'close' }); assert.match(z.text, /okno Blenderu zůstalo/); for (let i = 0; i < 60 && alive(); i++) await new Promise((r) => setTimeout(r, 100)); assert.ok(!alive(), 'Blender bez okna po zavření skončí'); assert.match((await live({ action: 'look' })).text, /^NOT_OPEN/);
  });
});
