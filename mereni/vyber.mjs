// Kterou dovednost si Golem vybere? Krátká zkouška na větách, které nejsou v ostrých zadáních.
// node mereni/vyber.mjs <složka měření> <adresa modelu>
import { rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { attempt } from './spust.mjs';
const root = resolve(process.argv[2]), want = [
  ['Vytvoř 3D scénu do webu: maják na skále v bouři. Vstupní soubor je index.html.', true],
  ['Udělej 3D hru do webu, kde skáču po plošinách a sbírám hvězdy. Vstupní soubor je index.html.', true],
  ['Vymodeluj dřevěnou židli jako model do hry a ulož ji jako zidle.glb.', true],
  ['Udělej v three.js zimní les se srubem, vstupní soubor je index.html.', true],
  ['Ukaž mi v prohlížeči 3D model lahve, kterou jde otáčet. Vstupní soubor je index.html.', true],
  ['Udělej webovou stránku pro malou kavárnu, vstupní soubor je index.html.', false],
  ['Napiš skript v Pythonu, který přejmenuje fotky podle data.', false],
];
let good = 0;
for (const [i, [prompt, atelier]] of want.entries()) {
  const dir = join(root, 's/vyber', `${Date.now()}`), r = await attempt(root, process.argv[3], 's', dir, prompt, { turns: 2, limit: 150 });
  const ok = r.skills.includes('atelier-3d') === atelier; good += ok;
  console.log(`${ok ? 'OK  ' : 'ŠPATNĚ'} ${r.seconds} s | ${r.skills.join(', ') || 'žádná dovednost'} | ${prompt.slice(0, 60)}`);
  await rm(join(dir, 'prace'), { recursive: true, force: true });
}
console.log(`${good} z ${want.length}`);
