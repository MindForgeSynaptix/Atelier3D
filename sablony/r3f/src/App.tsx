import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Suspense, useEffect } from 'react';
import * as THREE from 'three';
import { Barrel } from './Barrel';

declare global { interface Window { __atelier?: unknown } }

// Ohlásí scénu kontrole, až když jsou modely načtené (komponenta je uvnitř Suspense).
function Report() {
  const { scene, camera, gl } = useThree();
  useEffect(() => { window.__atelier = { ready: true, engine: 'three', THREE, scene, camera, renderer: gl }; }, [scene, camera, gl]);
  return null;
}

const BARRELS: { position: [number, number, number]; turn: number }[] = [
  { position: [0, 0, 0], turn: 0 }, { position: [0.85, 0, 0.25], turn: 1.3 }, { position: [0.35, 0, 0.8], turn: 2.6 },
];

export function App() {
  return (
    <Canvas shadows camera={{ position: [2.6, 1.9, 3.6], fov: 40 }} dpr={[1, 2]} gl={{ toneMappingExposure: 0.9 }}>
      <color attach="background" args={['#c9d6df']} />
      <hemisphereLight args={['#dce8f2', '#7a6f60', 0.8]} />
      <directionalLight position={[4, 7, 3]} intensity={3} color="#fff0d8" castShadow shadow-mapSize={[2048, 2048]} shadow-normalBias={0.01}>
        <orthographicCamera attach="shadow-camera" args={[-4, 4, 4, -4, 0.5, 20]} />
      </directionalLight>
      <Suspense fallback={null}>
        {BARRELS.map((b, i) => <Barrel key={i} position={b.position} rotation={[0, b.turn, 0]} />)}
        {/* prostředí z vlastních ploch: žádné stahování HDR z internetu */}
        <Environment resolution={256} environmentIntensity={0.5}>
          <Lightformer position={[0, 5, 0]} scale={8} intensity={1.5} rotation-x={Math.PI / 2} />
          <Lightformer position={[-5, 2, 2]} scale={[2, 5, 1]} intensity={2} color="#ffe6c4" />
          <Lightformer position={[5, 2, -2]} scale={[2, 5, 1]} intensity={1} color="#c4dcff" />
        </Environment>
        <Report />
      </Suspense>
      <mesh name="zem" rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#8f8a80" roughness={0.95} />
      </mesh>
      <OrbitControls target={[0.3, 0.5, 0.3]} maxPolarAngle={Math.PI * 0.49} minDistance={2} maxDistance={20} makeDefault />
    </Canvas>
  );
}
