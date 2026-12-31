// Kouř a mlha: pár desítek měkkých obláčků, které stoupají, rostou a slábnou. Textura se nakreslí, nic se nestahuje.
export const meta = {
  name: 'smoke', about: 'Stoupající kouř, pára nebo přízemní mlha.', helper: true, noShadow: true,
  params: {
    count: { default: 40, min: 4, max: 200, about: 'počet obláčků' }, height: { default: 6, min: 0.2, max: 60, about: 'kam vystoupá' },
    width: { default: 0.5, min: 0.05, max: 40, about: 'šířka u zdroje' }, size: { default: 1.6, min: 0.05, max: 20, about: 'velikost obláčku nahoře' },
    speed: { default: 0.14, min: 0.01, max: 2, about: 'rychlost' }, wind: { default: 0.8, min: 0, max: 10, about: 'snos větrem' },
    color: { default: '#b9bcc2', about: 'barva' }, opacity: { default: 0.28, min: 0.01, max: 1, about: 'krytí' },
  },
};
export function create(THREE, p, rng) {
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), x = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const a = rng() * 6.28, d = rng() * 30, r = 14 + rng() * 22, px = 64 + Math.cos(a) * d, py = 64 + Math.sin(a) * d, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  const map = new THREE.CanvasTexture(c), group = new THREE.Group(), n = Math.round(p.count);
  const puffs = Array.from({ length: n }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: p.color, transparent: true, depthWrite: false, opacity: 0, rotation: rng() * 6.28 }));
    s.name = `oblacek${i}`; group.add(s);
    return { s, phase: i / n + rng() * 0.02, dx: (rng() - 0.5) * p.width, dz: (rng() - 0.5) * p.width, spin: (rng() - 0.5) * 0.5, wob: rng() * 6.28 };
  });
  return { object: group, update: (t, dt) => {
    for (const q of puffs) {
      const k = (t * p.speed + q.phase) % 1, spread = 1 + k * 2.2;
      q.s.position.set(q.dx * spread + p.wind * k * k + Math.sin(t * 0.7 + q.wob) * 0.12 * k * p.size, k * p.height, q.dz * spread);
      q.s.scale.setScalar(p.size * (0.3 + 0.7 * k)); q.s.material.rotation += q.spin * dt;
      q.s.material.opacity = p.opacity * Math.min(1, k * 7) * (1 - k) ** 1.3;
    }
  } };
}
