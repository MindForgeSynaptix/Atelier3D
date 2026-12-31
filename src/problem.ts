// Chyba určená modelu: kód, věta a rada, co udělat. Všechno ostatní je chyba programu.
export class Problem extends Error {
  code: string;
  hint: string;
  constructor(code: string, text: string, hint = '') {
    super(text);
    this.code = code;
    this.hint = hint;
  }
}

/** Text bez háčků a velkých písmen, na porovnávání slov. */
export const plain = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Počet překlepů mezi dvěma slovy (vynechané, přidané, zaměněné písmeno). */
export function typos(a: string, b: string): number {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const now = [i];
    for (let j = 1; j <= b.length; j++) now[j] = Math.min(row[j]! + 1, now[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = now;
  }
  return row[b.length]!;
}

/** Nejpodobnější jména první, ať má model po překlepu správné hned na očích. */
export function nearest(word: string, list: string[], count = 8): string {
  const w = plain(word), rank = (x: string) => (plain(x).includes(w) || w.includes(plain(x)) ? 0 : typos(w, plain(x)));
  return [...list].sort((a, b) => rank(a) - rank(b)).slice(0, count).join(', ');
}
