---
id: react-konfigurator
about: Konfigurátor v Reactu: stav v zustand, výběr barvy a dílů, plynulé přechody.
when: react, konfigurátor, zustand, tsx, výběr barvy, e-shop v reactu, R3F aplikace
engine: r3f
---
# Konfigurátor v Reactu

Stav je mimo scénu, rozhraní i 3D ho jen čtou (R07, R08, R10). Do stavu patří **volby**, ne poloha v každém snímku.

```tsx src/App.tsx
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, RoundedBox } from '@react-three/drei';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { create } from 'zustand';

const TOPS = { dub: '#b48a5a', orech: '#5f4330', bila: '#e6e2da' } as const;
type Top = keyof typeof TOPS;
type State = { top: Top; width: number; legs: 'hranate' | 'kulate'; set: (s: Partial<Omit<State, 'set'>>) => void };
const useTable = create<State>()((set) => ({ top: 'dub', width: 1.6, legs: 'hranate', set: (s) => set(s) }));

declare global { interface Window { __atelier?: unknown } }
function Report() {
  const { scene, camera, gl } = useThree();
  useEffect(() => { window.__atelier = { ready: true, engine: 'three', THREE, scene, camera, renderer: gl }; }, [scene, camera, gl]);
  return null;
}

function Table() {
  const { top, legs } = useTable(), board = useRef<THREE.Mesh>(null), wood = useRef<THREE.MeshStandardMaterial>(null), left = useRef<THREE.Group>(null), right = useRef<THREE.Group>(null);
  const target = useRef(new THREE.Color(TOPS[top])); useEffect(() => { target.current.set(TOPS[top]); }, [top]);
  useFrame((_, dt) => { // šířka i barva doplynou k cíli, React se kvůli tomu nepřekresluje
    if (!board.current || !wood.current || !left.current || !right.current) return;
    const k = 1 - Math.exp(-8 * Math.min(dt, 0.1)), w = THREE.MathUtils.lerp(board.current.scale.x, useTable.getState().width, k);
    board.current.scale.x = w; left.current.position.x = -w / 2 + 0.1; right.current.position.x = w / 2 - 0.1; wood.current.color.lerp(target.current, k);
  });
  const leg = (z: number) => (
    <mesh key={z} name="noha" position={[0, 0.36, z]} castShadow>
      {legs === 'hranate' ? <boxGeometry args={[0.06, 0.72, 0.06]} /> : <cylinderGeometry args={[0.035, 0.022, 0.72, 24]} />}
      <meshStandardMaterial color="#4a4e55" roughness={0.45} />
    </mesh>
  );
  return (
    <group name="stul">
      <RoundedBox ref={board} name="deska" args={[1, 0.04, 0.8]} radius={0.012} position={[0, 0.735, 0]} castShadow receiveShadow><meshStandardMaterial ref={wood} color={TOPS.dub} roughness={0.6} /></RoundedBox>
      <group ref={left}>{[-0.32, 0.32].map(leg)}</group><group ref={right}>{[-0.32, 0.32].map(leg)}</group>
    </group>
  );
}

function Panel() { // rozhraní je obyčejné HTML vedle plátna
  const { top, width, legs, set } = useTable();
  return (
    <form style={{ position: 'fixed', left: 24, bottom: 24, display: 'grid', gap: 12, font: '16px system-ui', background: '#fffc', padding: 16, borderRadius: 10 }}>
      <label>Šířka {Math.round(width * 100)} cm <input type="range" min={1.2} max={2.4} step={0.05} value={width} onChange={(e) => set({ width: Number(e.target.value) })} /></label>
      <label>Deska <select value={top} onChange={(e) => set({ top: e.target.value as Top })}><option value="dub">Dub</option><option value="orech">Ořech</option><option value="bila">Bílá</option></select></label>
      <label>Nohy <select value={legs} onChange={(e) => set({ legs: e.target.value as State['legs'] })}><option value="hranate">Hranaté</option><option value="kulate">Kulaté</option></select></label>
    </form>
  );
}

export function App() {
  return (<>
    <Canvas shadows dpr={[1, 2]} camera={{ position: [1.9, 1.5, 2.4], fov: 38 }}>
      <color attach="background" args={['#bfc6ca']} />
      <directionalLight position={[3, 5, 2]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} />
      <Environment resolution={256} environmentIntensity={0.7}><Lightformer position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={6} intensity={1.6} /><Lightformer position={[-4, 2, 2]} scale={[2, 4, 1]} intensity={1.4} /></Environment>
      <Table /><mesh name="podlaha" rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[6, 64]} /><shadowMaterial opacity={0.28} /></mesh>
      <OrbitControls target={[0, 0.42, 0]} enablePan={false} minDistance={2} maxDistance={6} maxPolarAngle={Math.PI * 0.49} /><Report />
    </Canvas><Panel />
  </>);
}
```

## Rady
- Vybírej ze stavu jen to, co komponenta potřebuje: `useTable((s) => s.top)`. V `useFrame` čti přes `getState()`.
- Volby ulož do adresy (`?top=orech`), ať jde sestava poslat odkazem.
- Rozměr z posuvníku měň přes `scale` jen u rovných desek. U tvarů s oblými konci posouvej krajní díly.
