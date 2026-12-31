---
id: react-three-fiber
about: React Three Fiber 9 a drei 10 v TypeScriptu: stavba, stav, typické chyby.
when: react, R3F, fiber, drei, tsx, typescript, useFrame, Canvas, komponenta
engine: r3f
---
# React Three Fiber

Verze: `@react-three/fiber` 9.8.2, `drei` 10.7.9, React 19.3.1, three 0.187.0. Fiber 9 potřebuje React 19 nižší než 19.4. Začni `start_project engine="react"`, piš do `src/App.tsx`. Překlad udělá `check_scene`, npm nepotřebuješ. Importovat jde jen react, three, fiber, drei a zustand. `NO_REACT` = v počítači chybí knihovny, řekni to uživateli a vezmi three.js.

## Jak se píše
Třída `THREE.Mesh` je značka `<mesh>`, parametry konstruktoru jsou `args`, vnořená vlastnost má pomlčku (`shadow-mapSize`).
```tsx
function Crate({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => { if (ref.current) ref.current.rotation.y += delta * 0.5; });
  return (
    <mesh ref={ref} position={position} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#8a5a34" roughness={0.8} />
    </mesh>
  );
}
```

## Pravidla
1. **Uvnitř `<Canvas>` nesmí být HTML.** Popisky přes `<Html>` z drei, rozhraní vedle plátna (D04).
2. **Pohyb jen přes `ref` v `useFrame`.** `setState` v každém snímku překresluje celý strom.
3. `useFrame`, `useThree` a spol. fungují jen v komponentě **uvnitř** `<Canvas>`.
4. Načítání obal do `<Suspense>`, modely přednačti `useGLTF.preload(url)`.
5. Stejný model víckrát: `useMemo(() => scene.clone(), [scene])`. Postavy s kostrou: `SkeletonUtils.clone`.
6. Drahé věci (geometrie, uzly, vektory) do `useMemo`.
7. Stav hry drž v **zustand**. Co se mění 60× za sekundu, čti přes `getState()`, ne přes hook.
8. Stovky stejných věcí přes `<Instances>` nebo `<instancedMesh>`.
9. Funkce pro kolize do `useCallback`.
10. Snímek plátna potřebuje `gl={{ preserveDrawingBuffer: true }}` (R12).
11. Scéna s upečeným světlem: `<Canvas flat>`, jinak se barvy změní dvakrát.

## Drei: nejužitečnější
`OrbitControls`, `CameraControls`, `Environment` + `Lightformer` (prostředí bez stahování), `useGLTF`, `useAnimations`, `Float`, `Text`, `Html`, `Instances`, `Trail`, `KeyboardControls`, `ScrollControls`, `useTexture`.

Stín na neviditelné podlaze: rovina se `<shadowMaterial opacity={0.28} />`. `ContactShadows` z drei při zkoušce s three 0.187 žádný stín neukázal.

Přednastavená prostředí (`<Environment preset>`) se stahují z internetu. Místo nich použij `Lightformer` nebo vlastní HDR.

## Z modelu komponenta
`npx gltfjsx model.glb --types --transform` udělá typovanou komponentu a zmenší model. Potom jdou měnit jednotlivé díly.

## Pozor
- Hlášení `THREE.Clock` a `PCFSoftShadowMap is deprecated` pochází z knihoven, ne z tvého kódu.
- `StrictMode` při vývoji spouští efekty dvakrát. Úklid patří do návratové funkce `useEffect`.
- `react-three-rapier` obaluje scénu do `<Physics>`. Tělesa se posouvají přes `ref`, ne přes `position`.
