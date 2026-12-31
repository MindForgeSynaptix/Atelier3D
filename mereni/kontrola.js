// Vkládá ji `atelier.mjs server` do stránky. Změří scénu a nález vypíše do konzole, takže ho Golem uvidí
// rovnou v odpovědi nástroje browser_open vedle snímku. Bez nálezu nevypíše nic.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), errors = [];
addEventListener('error', (e) => errors.push(String(e.message ?? 'soubor se nenačetl')), true);
const notes = new Set(), warn = console.warn; console.warn = (...a) => { const t = a.join(' '); if (/^(PARAM_CLAMPED|SCATTER_FULL)/.test(t)) notes.add(t); warn(...a); };
const began = performance.now();
while (!window.__atelier?.ready && performance.now() - began < 6000) await sleep(100);
const hook = window.__atelier, issues = [], canvas = document.querySelector('canvas');
if (!canvas) issues.push({ level: 'error', code: 'NO_CANVAS', text: 'Na stránce není žádné plátno.', hint: 'Skript se nespustil, oprav nejdřív ostatní chyby v konzoli.' });
let stats = null, units = [];
if (hook?.ready) {
  await sleep(300);
  try { const a = window.atelierAudit(hook); stats = a.stats; units = a.units; issues.push(...a.issues); } catch (e) { issues.push({ level: 'warning', code: 'AUDIT_FAILED', text: e.message }); }
  // jas a kontrast ze zmenšeniny; kreslí se hned po vykreslení, dokud má plátno obsah
  try {
    const c = document.createElement('canvas'); c.width = 96; c.height = 54; const g = c.getContext('2d', { willReadFrequently: true });
    hook.renderer.render(hook.scene, hook.camera); g.drawImage(hook.renderer.domElement, 0, 0, 96, 54);
    const d = g.getImageData(0, 0, 96, 54).data, bins = new Map(); let sum = 0, black = 0; const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2], k = (d[i] >> 4 << 8) | (d[i + 1] >> 4 << 4) | (d[i + 2] >> 4); sum += l; if (l < 8) black++; bins.set(k, (bins.get(k) ?? 0) + 1); }
    const mean = Math.round(sum / n), most = Math.max(...bins.values()) / n;
    if (most > 0.97) issues.push({ level: 'error', code: 'EMPTY_IMAGE', text: 'Obraz je prázdný, skoro celý má jednu barvu.', hint: 'Zkontroluj kameru, světla a jestli jsou věci přidané do scény.' });
    else if (mean > 205) issues.push({ level: 'warning', code: 'TOO_BRIGHT', text: `Obraz je příliš světlý (jas ${mean} z 255).`, hint: 'Sniž expozici nebo světlo, případně zvol tmavší pozadí.' });
    else if (mean < 25 || black / n > 0.8) issues.push({ level: 'warning', code: 'TOO_DARK', text: `Obraz je příliš tmavý (jas ${mean} z 255).`, hint: 'Přidej světlo oblohy a zvyš expozici.' });
  } catch { /* měření jasu je navíc */ }
}
if (canvas && /^(Scéna|Hra|Document|)$/.test(document.title.trim())) issues.push({ level: 'warning', code: 'DEFAULT_TITLE', text: `Stránka se jmenuje „${document.title}“.`, hint: 'Dej jí vlastní název: v index.html <title>, u scene.json pole "title".' });
const rank = { error: 0, warning: 1, info: 2 }, found = issues.filter((i) => i.level !== 'info').sort((a, b) => rank[a.level] - rank[b.level]);
const query = new URLSearchParams(location.search), view = query.get('pohled'), what = query.get('co')?.split(',').map(Number);
const reply = await fetch('/__atelier/zprava', { method: 'POST', body: JSON.stringify({ stats, issues, errors, hook: !!hook?.ready, clean: !!hook?.ready && !found.length && !errors.length && !view && !what }) }).then((r) => r.json()).catch(() => ({}));
found.slice(0, 3).forEach((i, n) => console.error(`KONTROLA ${n + 1}/${found.length} ${i.code}: ${i.text}${i.hint ? ' → ' + i.hint : ''}`));
// Stavba je v pořádku poprvé: jednou připomene detaily, protože „bez chyb“ ještě neznamená hezké.
if (reply.details) {
  const main = [...units].filter((u) => u.parts > 1).sort((a, b) => b.parts - a.parts)[0], plain = stats.textures + stats.vertex_colors === 0;
  console.error(`KONTROLA OK, stavba sedí. Teď KOLO DETAILŮ (hlásí se jen jednou): různých tvarů ${stats.shapes}, materiálů ${stats.materials}${plain ? ', žádný povrch nemá kresbu' : ''}. `
    + `1) ${main ? `„${main.name}“ má dílů: ${main.parts}` : 'Hlavní věc'}; přidej aspoň 6 drobností, které má skutečná (spáry, hřebíky, kliky, lemy, opotřebení). 2) Velkým plochám dej surface(…). 3) Do okolí přidej 3 druhy menších věcí. `
    + '4) Přečti zadání znovu: sedí denní doba, období a nálada? Je hlavní věc vidět zblízka a správně otočená? Pak znovu check.');
}
if (notes.size) console.error(`POZNÁMKA, čísla mimo rozsah dílu: ${[...notes].slice(0, 4).join('; ')}`);
if (view && hook?.ready) window.atelierView(hook, view);
if (what?.every(Number.isFinite) && hook?.ready) { const list = window.atelierWhat(hook, ...what); console.error(`CO JE V BODĚ ${what.join(', ')} % (odpředu dozadu): ${list.map((t, i) => `${i + 1}) ${t}`).join('; ') || 'nic, jen pozadí'}`); }
