// Zrcadlo scény z Babylon.js nebo PlayCanvas ve three.js. Stejný audit, pohledy a měření pohybu tak platí i tam.
// Nic se nekreslí: kopírují se jen tvary, polohy, světla, barvy materiálů a kamera. Originál se nemění.
window.atelierMirror = function (hook, THREE) {
  const kind = /^babylon/i.test(hook.engine) ? 'babylon' : /^playcanvas/i.test(hook.engine) ? 'playcanvas' : null; if (!kind) return null;
  const scene = new THREE.Scene(), geos = new Map(), mats = new Map(), maps = new Map(), made = [], M = new THREE.Matrix4();
  const texture = (t, color) => { if (!t) return null; if (!maps.has(t)) { const x = new THREE.Texture(); x.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace; maps.set(t, x); } return maps.get(t); };
  const geometry = (key, read) => { if (!geos.has(key)) { const { position, normal, index } = read(), g = new THREE.BufferGeometry(); if (position?.length) { g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3)); if (normal?.length) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(normal), 3));
    if (index?.length) { const ix = Array.from(index); // pořadí bodů má každý engine jiné, líc se pozná podle normál
      if (normal?.length) { let same = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(); for (let i = 0; i + 2 < ix.length; i += 3 * Math.max(1, Math.floor(ix.length / 90))) { a.fromArray(position, ix[i] * 3); b.fromArray(position, ix[i + 1] * 3); c.fromArray(position, ix[i + 2] * 3); n.fromArray(normal, ix[i] * 3); same += Math.sign(b.sub(a).cross(c.sub(a)).dot(n)); } if (same < 0) for (let i = 0; i + 2 < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; }
      g.setIndex(ix); } } geos.set(key, g); } return geos.get(key); };
  const material = (m, read) => { if (!mats.has(m)) { const x = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); if (m) read(x, m); mats.set(m, x); } return mats.get(m); };
  /** Uzel na stejném místě stromu. Místní matice se dopočítá ze světových. */
  const put = (o, world, parent, name, tags = {}) => { o.name = name || ''; Object.assign(o.userData, tags); parent.add(o); o.matrixAutoUpdate = false; o.matrix.copy(M.copy(parent.userData.world ?? M.identity()).invert()).multiply(world); o.matrix.decompose(o.position, o.quaternion, o.scale); o.userData.world = world.clone(); made.push(o); return o; };
  const light = (o, at, to, cast, parent = scene) => { o.position.copy(at); if (o.target && to) { o.target.position.copy(to); } o.castShadow = !!cast; parent.add(o); };
  let camera, target = null, apply, draw, calls = 0, canvas, env = false;

  if (kind === 'babylon') {
    const s = hook.scene, B = window.BABYLON ?? hook.BABYLON, flip = s.useRightHandedSystem ? 1 : -1, v = (p) => new THREE.Vector3(p.x, p.y, p.z * flip), F = new THREE.Matrix4().makeScale(1, 1, flip); // levotočivá scéna se převrátí v ose Z
    const read = (x, m) => { const c = m.baseColor ?? m.albedoColor ?? m.diffuseColor, linear = !m.diffuseColor; if (c) x.color.setRGB(c.r, c.g, c.b, linear ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace); x.metalness = m.metallic ?? 0; x.roughness = m.roughness ?? 1; x.map = texture(m.baseTexture ?? m.albedoTexture ?? m.diffuseTexture, true); x.normalMap = texture(m.normalTexture ?? m.bumpTexture, false); x.metalnessMap = texture(m.metallicRoughnessTexture ?? m.metallicTexture, false);
      if (m.emissiveColor) x.emissive.setRGB(m.emissiveColor.r, m.emissiveColor.g, m.emissiveColor.b); x.opacity = m.alpha ?? 1; x.transparent = x.opacity < 1 || !!m.needAlphaBlending?.(); x.name = m.name; };
    const world = (n) => { n.computeWorldMatrix?.(true); const m = new THREE.Matrix4().fromArray(n.getWorldMatrix().toArray()); return flip < 0 ? new THREE.Matrix4().multiplyMatrices(F, m) : m; };
    const walk = (n, parent) => { if (n instanceof B.Light || n instanceof B.Camera) return void n.getChildren?.().forEach((c) => walk(c, parent)); const on = n.isEnabled?.() !== false && n.isVisible !== false && (n.visibility ?? 1) > 0, tags = { float: !!n.metadata?.float, helper: !!n.metadata?.helper || n.infiniteDistance === true || /^(BackgroundSkybox|hdrSkyBox|skyBox)$/i.test(n.name) }; let o;
      if (n.getTotalVertices?.() > 0) { const src = n.sourceMesh ?? n, g = geometry(src.geometry ?? src, () => ({ position: src.getVerticesData('position'), normal: src.getVerticesData('normal'), index: src.getIndices() })), m = material(src.material, read), many = n.thinInstanceCount ?? 0;
        if (many) { o = new THREE.InstancedMesh(g, m, many); n.thinInstanceGetWorldMatrices().forEach((t, i) => o.setMatrixAt(i, new THREE.Matrix4().fromArray(t.toArray()))); } else o = new THREE.Mesh(g, m); tags.instanced = !!n.sourceMesh || !!n.hasInstances; o.receiveShadow = !!src.receiveShadows; } else o = new THREE.Group();
      o.visible = on; put(o, world(n), parent, n.name === '__root__' ? '' : n.name, tags); n.getChildren?.(null, true).forEach((c) => walk(c, o)); };
    s.rootNodes.forEach((n) => walk(n, scene));
    for (const l of s.lights) { if (l.isEnabled?.() === false || !(l.intensity > 0)) continue; const at = v(l.position ?? l.direction ?? B.Vector3.Up()), dir = l.direction ? v(l.direction) : new THREE.Vector3(0, -1, 0), cast = !!l.getShadowGenerator?.(); light(l instanceof B.HemisphericLight ? new THREE.HemisphereLight() : l instanceof B.DirectionalLight ? new THREE.DirectionalLight() : l instanceof B.SpotLight ? new THREE.SpotLight() : new THREE.PointLight(), at, at.clone().add(dir), cast); }
    const c = hook.camera ?? s.activeCamera, e = s.getEngine(); canvas = e.getRenderingCanvas(); env = !!s.environmentTexture; calls = hook.stats?.().draw_calls ?? s.getActiveMeshes().length;
    camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(c.fov), e.getAspectRatio(c), c.minZ, c.maxZ || 1e5); c.computeWorldMatrix(true); camera.position.copy(v(c.globalPosition)); const f = v(c.getForwardRay(1).direction); if (c.getTarget && 'radius' in c) target = v(c.getTarget()); camera.lookAt(camera.position.clone().add(f));
    draw = () => s.render(); const back = (p) => new B.Vector3(p.x, p.y, p.z * flip);
    apply = (at, look) => { if ('radius' in c) { for (const k of ['lowerRadiusLimit', 'upperRadiusLimit', 'lowerBetaLimit', 'upperBetaLimit', 'lowerAlphaLimit', 'upperAlphaLimit']) c[k] = null; c.useAutoRotationBehavior = false; c.lowerBetaLimit = 0.001; c.setTarget(back(look)); c.setPosition(back(at)); } else { c.position = back(at); c.setTarget(back(look)); } c.maxZ = Math.max(c.maxZ || 1e5, at.distanceTo(look) * 4); };
  } else {
    const app = hook.app, v = (p) => new THREE.Vector3(p.x, p.y, p.z), tint = (x, c) => x.setRGB(c.r, c.g, c.b, THREE.SRGBColorSpace);
    const read = (x, m) => { if (m.diffuse) tint(x.color, m.diffuse); x.metalness = m.useMetalness ? m.metalness ?? 1 : 0; x.roughness = 1 - (m.gloss ?? 0); x.map = texture(m.diffuseMap, true); x.normalMap = texture(m.normalMap, false); x.metalnessMap = texture(m.metalnessMap, false); if (m.emissive) tint(x.emissive, m.emissive); x.opacity = m.opacity ?? 1; x.transparent = x.opacity < 1 || (m.blendType ?? 3) !== 3; x.name = m.name ?? ''; }; // 3 = bez průhlednosti
    const world = (n) => new THREE.Matrix4().fromArray(n.getWorldTransform().data);
    const walk = (n, parent) => { const o = put(new THREE.Group(), world(n), parent, /^(Untitled|RootNode|Scene)$/i.test(n.name) ? '' : n.name, { float: !!n.tags?.has?.('float'), helper: !!n.tags?.has?.('helper') }); o.visible = n.enabled !== false;
      const parts = n.render?.enabled ? n.render.meshInstances ?? [] : n.model?.enabled ? n.model.meshInstances ?? [] : [];
      parts.forEach((p) => { const g = geometry(p.mesh, () => { const position = [], normal = [], index = []; p.mesh.getPositions(position); p.mesh.getNormals(normal); p.mesh.getIndices(index); return { position, normal, index }; }), m = new THREE.Mesh(g, material(p.material, read)); m.visible = p.visible !== false; put(m, world(p.node ?? n), o, parts.length > 1 ? p.material?.name || '' : '', { instanced: p.instancingCount > 0, helper: p.instancingCount > 0 }); m.castShadow = !!p.castShadow; });
      const l = n.light; if (l?.enabled && l.intensity > 0) { const at = v(n.getPosition()), up = v(n.up); light(l.type === 'directional' ? new THREE.DirectionalLight() : l.type === 'spot' ? new THREE.SpotLight() : new THREE.PointLight(), at, at.clone().sub(up), l.castShadows); }
      for (const c of n.children) walk(c, o); };
    for (const n of app.root.children) walk(n, scene); const a = app.scene.ambientLight; if (a && a.r + a.g + a.b > 0) scene.add(new THREE.AmbientLight());
    const n = hook.camera ?? app.root.findComponent('camera')?.entity, c = n.camera; canvas = app.graphicsDevice.canvas; env = !!(app.scene.envAtlas ?? app.scene.skybox); calls = app.stats?.drawCalls?.total ?? 0;
    camera = new THREE.PerspectiveCamera(c.fov, canvas.width / canvas.height, c.nearClip, c.farClip); camera.position.copy(v(n.getPosition())); camera.lookAt(camera.position.clone().add(v(n.forward))); draw = () => app.render();
    apply = (at, look) => { n.setPosition(at.x, at.y, at.z); n.lookAt(look.x, look.y, look.z); c.farClip = Math.max(c.farClip, at.distanceTo(look) * 4); };
  }
  if (env) scene.environment = new THREE.Texture(); scene.updateMatrixWorld(true); for (const o of made) delete o.userData.world;
  const cast = []; scene.traverse((o) => { if (o.isLight && o.castShadow) cast.push(o); });
  const renderer = { shadowMap: { enabled: cast.length > 0 }, info: { render: { calls } }, toneMapping: 0, domElement: canvas, render: draw }, controls = target ? { target, enabled: true, update() {} } : null;
  return { ready: true, engine: 'three', name: hook.engine, THREE, scene, camera, renderer, controls, kind: hook.kind, apply };
};

/** Rady pro engine, ve kterém se opravdu pracuje. Text problému zůstává stejný. */
window.atelierHints = {
  babylon: { NO_LIGHT: 'new BABYLON.DirectionalLight(…) a HemisphericLight, nebo scene.environmentTexture.', FLAT_LIGHT: 'Přidej BABYLON.DirectionalLight ze strany a ShadowGenerator.', NO_SHADOWS: 'const s = new BABYLON.ShadowGenerator(2048, sun); s.addShadowCaster(mesh); zem.receiveShadows = true.', METAL_WITHOUT_ENV: 'Nastav scene.environmentTexture.', NOT_INSTANCED: 'Použij mesh.createInstance() nebo thinInstanceAdd().', DRAW_CALLS: 'Slož stejné věci přes createInstance a BABYLON.Mesh.MergeMeshes. Nic ze scény nemaž.', WASHED_OUT: 'Sniž scene.environmentIntensity na 0.3 a sílu slunce asi o třetinu, barvu neměň.', CAMERA_AWAY: 'camera.setTarget(new BABYLON.Vector3(…)) na střed scény.', FAR_CLIP: 'Zvyš camera.maxZ.', DEPTH_RANGE: 'Zvyš camera.minZ na 0.1.', NO_NORMALS: 'BABYLON.VertexData.ComputeNormals(positions, indices, normals).', FLOATING_NOTE: 'mesh.metadata = { float: true }' },
  playcanvas: { NO_LIGHT: "Přidej entitu s komponentou light typu 'directional' a nastav app.scene.ambientLight.", FLAT_LIGHT: "Přidej světlo typu 'directional' ze strany s castShadows: true.", NO_SHADOWS: 'castShadows: true u světla i u komponenty render.', METAL_WITHOUT_ENV: 'Nastav app.scene.envAtlas.', NOT_INSTANCED: 'Dej jim společný batchGroupId, nebo použij instancing.', DRAW_CALLS: 'Spoj je přes app.batcher.addGroup. Nic ze scény nemaž.', WASHED_OUT: 'Sniž app.scene.skyboxIntensity na 0.3 a sílu světla asi o třetinu, barvu neměň.', CAMERA_AWAY: 'camera.lookAt(…) na střed scény.', FAR_CLIP: 'Zvyš farClip kamery.', DEPTH_RANGE: 'Zvyš nearClip na 0.1.', NO_NORMALS: 'pc.calculateNormals(positions, indices).', FLOATING_NOTE: "entity.tags.add('float')" },
};
/** Scéna pro měření: u three.js originál, jinak nové zrcadlo současného stavu. */
window.atelierHook = function () {
  const h = window.__atelier; if (!h || h.engine === 'three' || !window.__atelierThree) return h;
  try { return window.atelierMirror(h, window.__atelierThree) ?? h; } catch (e) { window.__atelierMirrorError = String(e?.stack ?? e).slice(0, 300); return h; }
};
