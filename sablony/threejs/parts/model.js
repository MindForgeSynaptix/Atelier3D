import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// Hotový soubor GLB, třeba z Blenderu. Posadí ho na zem a na střed. Přes scatter jich může být i sto.
export const meta = {
  name: 'model', about: 'Hotový model ze souboru GLB (z Blenderu nebo od uživatele), jeden i mnoho přes scatter.',
  params: {
    file: { default: '', about: 'soubor v projektu, třeba "assets/lampa.glb"' },
    height: { default: 0, min: 0, max: 200, about: 'výška v metrech, 0 = jak byl vymodelovaný' },
    play: { default: true, about: 'pustit pohyb, když ho soubor má' },
  },
};
const ready = new Map(), fail = (code, text, hint) => { throw new Error(`${code}: ${text}\nHint: ${hint}`); };
/** Jádro scény na soubory počká, teprve potom staví. */
export async function prepare(list) {
  await Promise.all([...new Set(list.map((p) => p?.file).filter(Boolean))].map(async (file) => {
    if (/^([a-z]+:|\/|\\)|\.\./i.test(file)) fail('OUTSIDE_PROJECT', `Model „${file}“ musí ležet v projektu.`, 'Zkopíruj ho do assets/ a napiš "assets/jmeno.glb".');
    ready.set(file, await new GLTFLoader().loadAsync(`./${file}`).catch((e) => fail('NOT_LOADED', `Model „${file}“ se nenačetl: ${String(e?.message ?? e).slice(0, 160)}`, 'Sedí cesta i velikost písmen? Soubor zkontroluje check_model.')));
  }));
}
export function create(THREE, p) {
  if (!p.file) fail('BAD_PARAM', 'Díl „model“ potřebuje soubor.', 'params: {"file": "assets/jmeno.glb"}. Soubor vyrobí run_blender.');
  const got = ready.get(p.file); if (!got) fail('NOT_LOADED', `Model „${p.file}“ není načtený.`, 'Soubor zkontroluje check_model.');
  const body = got.scene.clone(true), hold = new THREE.Group(), box = new THREE.Box3().setFromObject(body, true), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), k = p.height && size.y ? p.height / size.y : 1;
  let bones = false; body.traverse((o) => { if (o.isSkinnedMesh) bones = true; if (o.isMesh && !o.name) o.name = 'dil'; });
  if (!bones) { body.position.sub(new THREE.Vector3(c.x, box.min.y, c.z)); hold.scale.setScalar(k); } // s kostrou se nehýbe, zůstává v počátku
  hold.add(body); const group = new THREE.Group(); group.add(hold);
  if (!p.play || !got.animations.length || bones) return group;
  const mixer = new THREE.AnimationMixer(body); for (const a of got.animations) mixer.clipAction(a).play();
  return { object: group, update: (t, dt) => mixer.update(dt) };
}
