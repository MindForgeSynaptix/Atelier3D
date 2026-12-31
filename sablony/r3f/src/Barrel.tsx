import { useGLTF } from '@react-three/drei';
import { useFrame, type ThreeElements } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

const URL = '../modely/sud.glb'; // v projektu patří do public/ a adresa je '/sud.glb'

export function Barrel(props: ThreeElements['group']) {
  const { scene } = useGLTF(URL);
  const model = useMemo(() => scene.clone(), [scene]); // jeden objekt nemůže být ve scéně dvakrát; geometrie a materiál zůstávají sdílené
  const inner = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);

  useEffect(() => { model.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } }); }, [model]);

  // Pohyb patří do useFrame a na ref, nikdy do setState. Faktor s delta je stejný na každé obnovovací frekvenci.
  useFrame((_, delta) => {
    if (!inner.current) return;
    const k = 1 - Math.exp(-10 * delta);
    inner.current.scale.setScalar(THREE.MathUtils.lerp(inner.current.scale.x, hover ? 1.08 : 1, k));
  });

  return (
    <group {...props} name="sud" onPointerOver={(e) => { e.stopPropagation(); setHover(true); }} onPointerOut={() => setHover(false)}>
      <group ref={inner}><primitive object={model} /></group>
    </group>
  );
}
useGLTF.preload(URL);
