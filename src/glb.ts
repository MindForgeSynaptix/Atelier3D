// Vývoz do GLB pro Blender a jiné programy. Model se převádí přímo ve spuštěné stránce, tady se jen uloží.
import type { Browser } from './preview.ts';
import { Problem } from './problem.ts';

export type Glb = { data: Buffer; meshes: number; triangles: number; size: number[]; lost: string[] };

/** Běží ve stránce. Stránka se potom zavře, takže se scéna smí upravit. */
async function convert(item: string | undefined, atelier: any) {
  const { THREE, scene } = atelier, load = (f: string) => import(`three/addons/${f}.js`), lost = new Set<string>(), shaders = new Set<string>();
  const helper = (o: any) => { for (let p = o; p; p = p.parent) if (p.userData?.helper || /Helper$/.test(p.type)) return true; return false; };
  scene.updateMatrixWorld(true);
  const one = item ? scene.getObjectByName(item) : null; if (item && !one) return { missing: scene.children.filter((o: any) => o.name && !helper(o)).map((o: any) => o.name) };
  const roots = one ? [one] : scene.children.filter((o: any) => o.visible && !o.isLight && !o.isCamera && !helper(o)), drop: any[] = [];
  if (one) { one.position.set(0, 0, 0); one.updateMatrixWorld(true); } // samotná věc patří do počátku
  let instances = 0; for (const r of roots) r.traverse((o: any) => { if (o.isInstancedMesh) instances += o.count; });
  for (const r of roots) r.traverse((o: any) => {
    if (o.isLight || o.isSprite || o.userData.helper) { drop.push(o); if (o.isSprite) lost.add('popisky (Sprite)'); return; }
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) if (m?.isShaderMaterial || (m && Object.hasOwn(m, 'onBeforeCompile'))) shaders.add(o.name || 'síť');
    if (o.isInstancedMesh && instances <= 5000) drop.push(o);
  });
  if (shaders.size) lost.add(`vlastní shader, třeba pohyb ve větru, u ${shaders.size} věcí (${[...shaders].slice(0, 3).join(', ')}${shaders.size > 3 ? '…' : ''})`);
  for (const o of drop) {
    if (o.isInstancedMesh) { // rozšíření pro instance neumí každý program; geometrie zůstane společná, soubor skoro nenaroste
      const g = new THREE.Group(), paint = new Map<string, any>(), c = new THREE.Color(); g.name = o.name; g.applyMatrix4(o.matrix);
      for (let i = 0; i < o.count; i++) {
        let mat = o.material;
        if (o.instanceColor && !Array.isArray(mat)) { o.getColorAt(i, c); const k = [c.r, c.g, c.b].map((v) => Math.round(v * 12)).join(); if (!paint.has(k)) { const m = mat.clone(); m.color.multiply(c); paint.set(k, m); } mat = paint.get(k); }
        const mesh = new THREE.Mesh(o.geometry, mat); o.getMatrixAt(i, mesh.matrix); mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale); mesh.name = `${o.name || 'kus'}-${i + 1}`; g.add(mesh);
      }
      if (roots.includes(o)) roots[roots.indexOf(o)] = g; else o.parent.add(g);
    }
    o.removeFromParent();
  }
  if (instances > 5000) lost.add(`${instances} kopií zůstalo jako instance, Blender je umí, jednodušší prohlížeče ne`);
  const measure = (list: any[]) => { const box = new THREE.Box3(); let triangles = 0, meshes = 0; for (const r of list) { r.updateMatrixWorld(true); box.expandByObject(r, true); r.traverseVisible((o: any) => { if (o.isMesh) { meshes++; triangles += ((o.geometry.index ?? o.geometry.attributes.position).count / 3) * (o.count ?? 1); } }); } return { meshes, triangles: Math.round(triangles), size: box.isEmpty() ? [0, 0, 0] : box.getSize(new THREE.Vector3()).toArray() }; };
  const before = measure(roots); if (!before.meshes) return { empty: true };
  const { GLTFExporter } = await load('exporters/GLTFExporter'), quiet = console.warn; console.warn = () => {};
  const buffer = await new GLTFExporter().parseAsync(roots, { binary: true, onlyVisible: true, maxTextureSize: 2048 });
  const { GLTFLoader } = await load('loaders/GLTFLoader'), back = await new GLTFLoader().parseAsync(buffer.slice(0), ''); console.warn = quiet;
  (window as any).__glb = await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok((f.result as string).split(',')[1]); f.readAsDataURL(new Blob([buffer])); });
  return { before, after: measure([back.scene]), lost: [...lost], length: (window as any).__glb.length };
}

export async function glbFrom(b: Browser, item?: string): Promise<Glb> {
  if (!(await b.eval(`window.__atelier?.engine === 'three' && !!window.__atelier.THREE`))) throw new Problem('UNSUPPORTED', 'GLB jde vyvézt jen ze scény v three.js, která se ohlásí přes window.__atelier.', 'Vyvez ji jako format="html".');
  const r = await b.eval(`(${convert})(${JSON.stringify(item)}, window.__atelier)`, 60000);
  if (r.missing) throw new Problem('UNKNOWN_ID', `Ve scéně není nic se jménem „${item}“.`, r.missing.length ? `Jsou tu: ${r.missing.slice(0, 12).join(', ')}.` : '');
  if (r.empty) throw new Problem('EMPTY_SCENE', 'Není co vyvézt, scéna nemá žádnou viditelnou síť.', 'Zkontroluj ji přes check_scene.');
  const off = r.before.size.some((v: number, i: number) => Math.abs(v - r.after.size[i]) > 0.01 + Math.abs(v) * 0.01) || Math.abs(r.before.triangles - r.after.triangles) > 0;
  if (off) throw new Problem('EXPORT_FAILED', `Převod se nepovedl přesně: před ním ${r.before.triangles} trojúhelníků a ${r.before.size.map((v: number) => v.toFixed(2)).join(' × ')} m, po něm ${r.after.triangles} a ${r.after.size.map((v: number) => v.toFixed(2)).join(' × ')} m.`, 'Zkus vyvézt jednu věc přes item, ať najdeš, která to kazí.');
  const step = 8 * 2 ** 20, parts: string[] = [];
  for (let i = 0; i < r.length; i += step) parts.push(await b.eval(`window.__glb.slice(${i}, ${i + step})`));
  const data = Buffer.from(parts.join(''), 'base64');
  if (data.toString('latin1', 0, 4) !== 'glTF' || data.readUInt32LE(8) !== data.length) throw new Problem('EXPORT_FAILED', 'Vzniklý GLB je poškozený.', 'Zkus to jednou znovu, potom to řekni uživateli.');
  return { data, meshes: r.after.meshes, triangles: r.after.triangles, size: r.after.size, lost: r.lost };
}
