// Zkouška lint.mjs: kód opsaný ze starých videí. Musí najít aspoň 9 věcí.
import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
const geo = new THREE.Geometry(); geo.vertices.push(new THREE.Vector3());
const box = new THREE.BoxBufferGeometry(1, 1, 1);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.physicallyCorrectLights = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const clock = new THREE.Clock(); const a = THREE.Math.degToRad(90);
const probe = new THREE.LightProbe(); mesh.geometry.computeFaceNormals();
