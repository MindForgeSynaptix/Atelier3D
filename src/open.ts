// Ukáže hotový projekt v prohlížeči. Stránka se načítá z více souborů, dvojklik na index.html proto nestačí.
// node src/open.ts <složka projektu> [--jen-adresa]
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { publish } from './serve.ts';

const args = process.argv.slice(2), quiet = args.includes('--jen-adresa'), given = args.find((a) => !a.startsWith('--'));
const dir = resolve(given ?? '.');
if (!existsSync(join(dir, 'index.html'))) {
  console.error(given ? `Ve složce ${dir} není index.html.` : 'Přetáhněte na Otevrit.cmd složku projektu, nebo napište: node src/open.ts <složka projektu>');
  process.exit(1);
}
const url = await publish(dir);
setInterval(() => {}, 1 << 30); // místní server sám program při životě nedrží
console.log(`${url}\nOkno nechte otevřené, dokud si projekt prohlížíte. Ukončíte ho klávesami Ctrl+C.`);
if (!quiet) spawn(process.platform === 'win32' ? 'explorer.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
