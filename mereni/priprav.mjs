// Připraví dva oddělené Golemy (bez / s) mimo projekt, aby model nemohl pomoc najít náhodou.
// SERVER=1: strana s dostane místo příkazu atelier.mjs skutečný MCP server ze zmrazené kopie modulu v <cíl>/modul.
// Server pak musí jednou potvrdit uživatel (golem mcp trust s GOLEM_HOME téhle složky), jinak se nepřipojí.
// MODEL=qwen4-q2 nebo qwen4-q4 připraví jiný model (výchozí qwen4-ista). KOLO=zadani-3 přidá kolo.json.
// node mereni/priprav.mjs <cílová složka> <kořen Golema> [složka sdílených dovedností] [složka modelů]
import { cp, mkdir, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { freeze } from './otisky.mjs';
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = resolve(HERE, '..'), [target, golem] = process.argv.slice(2).map((p) => resolve(p));
if (!golem) { console.error('node priprav.mjs <cílová složka> <kořen Golema>'); process.exit(1); }
const text = (p) => readFile(p, 'utf8'), fwd = (p) => p.replaceAll('\\', '/');
for (const side of process.env.STRANA ? [process.env.STRANA] : ['bez', 's']) { // STRANA=s obnoví jen jednu, když druhá zrovna běží
  const home = join(target, side); await mkdir(home, { recursive: true });
  for (const d of ['config', 'prompts', 'skills', 'eval', 'atelier']) await rm(join(home, d), { recursive: true, force: true });
  await cp(join(golem, 'prompts'), join(home, 'prompts'), { recursive: true });
  await cp(join(golem, 'skills/golem'), join(home, 'skills/golem'), { recursive: true });
  // jen sdílené nastavení, nic z tohoto počítače: žádné účty, klíče ani připojené servery
  await cp(join(golem, 'config'), join(home, 'config'), { recursive: true, filter: (p) => !/(\.local\.(toml|json)|[\\/]local\.toml|[\\/]mcp\.json|[\\/]cloud\.toml|hooks\.toml)$/.test(p) });
  // dovednosti modulu jdou první: při shodě jména vyhrává první složka, takže odkazy překryjí starší návody
  const shared = [...(side === 's' ? [fwd(join(target, 'dovednost'))] : []), fwd(process.argv[4] ?? resolve(golem, '../ProjectHermes/shared_skills'))], models = fwd(process.argv[5] ?? join(golem, 'model'));
  // jako u uživatele (stejný model, vidí obrázky), jen bez paměti, učení, upozornění a záloh
  await writeFile(join(home, 'config/local.toml'), `[llm.main]\npreset = "${process.env.MODEL ?? 'qwen4-ista'}"\nmmproj = "${models}/mmproj-F16.gguf"\n[skills]\nexternal_dirs = ${JSON.stringify(shared)}\nclaude_code = false\n` +
    ['memory', 'kb', 'evolve', 'notifications', 'backup', 'advisor', 'scheduler'].map((k) => `[${k}]\nenabled = false\n`).join('') + '[update]\ncheck = false\n');
  if (side === 's' && process.env.SERVER) {
    await cp(join(ROOT, 'package.json'), join(target, 'modul/package.json')); for (const d of ['src', 'nastroje', 'pravidla', 'recepty', 'enginy', 'sablony', 'skills', 'vendor']) { await rm(join(target, 'modul', d), { recursive: true, force: true }); await cp(join(ROOT, d), join(target, 'modul', d), { recursive: true }); }
    await writeFile(join(home, 'config/mcp.json'), JSON.stringify({ mcpServers: { atelier3d: { command: 'node', args: [fwd(join(target, 'modul/src/server.ts'))], env: { ATELIER_GOLEM: '${golem}' }, timeout_s: 600 } } }, null, 2) + '\n');
  } else if (side === 's') {
    const kit = join(home, 'atelier'); await mkdir(kit, { recursive: true });
    for (const d of ['pravidla', 'recepty', 'enginy']) await cp(join(ROOT, d), join(kit, d), { recursive: true });
    for (const f of ['audit.js', 'lint.mjs', 'zastarale-api.json', 'audit_blend.py']) await cp(join(ROOT, 'nastroje', f), join(kit, 'nastroje', f));
    for (const f of ['index.html', 'src', 'parts']) await cp(join(ROOT, 'sablony/threejs', f), join(kit, 'sablona', f), { recursive: true });
    await cp(join(ROOT, 'sablony/hra'), join(kit, 'sablona-hra'), { recursive: true });
    await cp(join(ROOT, 'sablony/blender/atelier_bl.py'), join(kit, 'atelier_bl.py')); await cp(join(HERE, 'atelier.mjs'), join(kit, 'atelier.mjs')); await cp(join(HERE, 'kontrola.js'), join(kit, 'kontrola.js'));
    await writeFile(join(kit, 'package.json'), '{ "type": "module" }\n');
  }
}
if (process.env.KOLO) await cp(join(HERE, process.env.KOLO, 'kolo.json'), join(target, 'kolo.json')); // KOLO=zadani-2
await rm(join(target, 'dovednost'), { recursive: true, force: true }); await cp(process.env.SERVER ? join(ROOT, 'skills') : join(HERE, 'dovednost'), join(target, 'dovednost'), { recursive: true });
await writeFile(join(target, 'zmrazeno.json'), JSON.stringify(await freeze(target), null, 2) + '\n'); // celek.mjs před během ověří, že se nic nezměnilo
console.log('připraveno:', target);
