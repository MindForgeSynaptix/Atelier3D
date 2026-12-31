---
id: zvuk
about: Zvuky vyrobené kódem bez souborů, odemčení klikem, prostorový zvuk, hlasitost a ztlumení.
when: zvuk, ozvěna, dozvuk, reverb, prostorový, hudba, audio, efekt, pípnutí, výbuch, kroky, motor, šum, vítr, moře, ticho, mute, WebAudio
---
# Zvuk

Hra bez zvuku působí nedodělaně. Soubory nejsou potřeba, krátké efekty vyrobí prohlížeč.

## Odemčení
Prohlížeč pustí zvuk **až po kliknutí nebo klávese**. Kontext vytvoř jednou a při první akci ho probuď:
```js
let audio, master, muted = false;
function unlock() {
  audio ??= new AudioContext(); if (audio.state === 'suspended') audio.resume();
  if (!master) { master = audio.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(audio.destination); }
}
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
```

## Efekt z tónu nebo šumu
```js
let noise;
function sound({ from = 440, to = from, time = 0.15, type = 'square', gain = 0.3, hiss = 0 }) {
  if (audio?.state !== 'running') return;                       // před prvním klikem mlč, nic nehlas
  const t = audio.currentTime, g = audio.createGain(), vary = 1 + (Math.random() - 0.5) * 0.12;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + time); g.connect(master);
  let src;
  if (hiss) { noise ??= (() => { const b = audio.createBuffer(1, audio.sampleRate, audio.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
    src = audio.createBufferSource(); src.buffer = noise; const f = audio.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hiss * vary; src.connect(f).connect(g); }
  else { src = audio.createOscillator(); src.type = type; src.frequency.setValueAtTime(from * vary, t); src.frequency.exponentialRampToValueAtTime(to, t + time); src.connect(g); }
  src.start(t); src.stop(t + time);
}
```
| Zvuk | Volání |
|---|---|
| sebrání | `{ from: 660, to: 1320, time: 0.12 }` |
| skok | `{ from: 220, to: 520, time: 0.18, type: 'sine' }` |
| klepnutí | `{ from: 900, to: 300, time: 0.04, type: 'triangle' }` |
| náraz | `{ hiss: 900, time: 0.2, gain: 0.6 }` |
| výbuch | `{ hiss: 300, time: 0.9, gain: 1 }` |
| prohra | `{ from: 330, to: 80, time: 0.7, type: 'sawtooth' }` |

## Pravidla
- Zvuk spusť **ve stejném snímku** jako obraz.
- Opakovaný zvuk měň o ±6 % ve výšce, jinak zní jako kulomet. To dělá `vary`.
- Spouštěj ho událostí, nikdy v každém snímku. Stejný zvuk nejvýš jednou za 50 ms.
- Hlasitost: ruchy 0,1–0,2, efekty 0,3–0,5, hlavní událost do 1.
- Klávesa `M` a viditelné tlačítko ztlumí vše: `master.gain.value = muted ? 0 : 0.5`. Volbu ulož.
- Při `document.hidden` zavolej `audio.suspend()`, po návratu `resume()`.

## Prostředí a prostor
- Moře, vítr, déšť: šum se `loop = true`, dolní propust 300–900 Hz a hlasitost pomalu kolísá.
- Zvuk z místa ve scéně: `THREE.AudioListener` na kameru, `THREE.PositionalAudio` na předmět, `setRefDistance(3)`.
- Dozvuk: `ConvolverNode` se šumem, který do 0,5 s (pokoj) až 2,8 s (jeskyně) utichne. Ozvěna: `DelayNode` 0,2–0,4 s se zpětnou vazbou 0,4. Ve hře `sound: { space: 'cave' }`.
- Zvuk kolem hlavy: `positional.panner.panningModel = 'HRTF'`, jen pro pár hlavních zvuků.
- Rychle opakovaný zvuk ze souboru: připrav 4 kopie a střídej je, jinak se utne (R21).
- Soubor od uživatele: MP3 nebo OGG, dekódovat jednou předem.

Kontrola zvuk neslyší. Uživateli napiš, co má slyšet a kdy.
