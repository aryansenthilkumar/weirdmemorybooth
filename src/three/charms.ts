/** Original decorative charms (no licensed characters). Origin = hook point. */
import * as THREE from 'three';
import type { CharmType } from '../state/sceneStore';
import { getMaterials } from './materials';
import { bowShape, crescentShape, flowerShape, heartShape, starShape } from './shapes';

const cache = new Map<string, THREE.BufferGeometry>();

function extrude(key: string, shape: () => THREE.Shape, depth: number, bevel: number) {
  let g = cache.get(key);
  if (!g) {
    g = new THREE.ExtrudeGeometry(shape(), {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 6,
      curveSegments: 32,
    });
    g.translate(0, 0, -depth / 2);
    g.computeVertexNormals();
    cache.set(key, g);
  }
  return g;
}

function shared<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = cache.get(key) as T | undefined;
  if (!g) {
    g = make();
    cache.set(key, g);
  }
  return g;
}

export function buildCharm(type: CharmType): THREE.Group {
  const m = getMaterials();
  const g = new THREE.Group();
  g.name = `charm-${type}`;
  // Jump ring that hooks the split ring.
  const jr = new THREE.Mesh(shared('jr', () => new THREE.TorusGeometry(0.06, 0.012, 8, 24)), m.metal);
  jr.rotation.y = Math.PI / 2;
  jr.position.y = -0.04;
  g.add(jr);
  // Bail.
  const bail = new THREE.Mesh(shared('bail', () => new THREE.TorusGeometry(0.035, 0.011, 8, 18)), m.metal);
  bail.position.y = -0.125;
  g.add(bail);

  const body = new THREE.Group();
  g.add(body);
  let top = 0.0;
  switch (type) {
    case 'heart': {
      const mesh = new THREE.Mesh(extrude('heart', () => heartShape(0.5), 0.05, 0.045), m.enamelPink);
      top = 0.27;
      body.add(mesh);
      break;
    }
    case 'star': {
      const mesh = new THREE.Mesh(extrude('star', () => starShape(0.26, 0.12), 0.05, 0.045), m.enamelButter);
      top = 0.25;
      body.add(mesh);
      break;
    }
    case 'daisy': {
      const petals = new THREE.Mesh(extrude('daisy', () => flowerShape(0.25, 8), 0.035, 0.03), m.enamelWhite);
      const center = new THREE.Mesh(shared('dctr', () => new THREE.SphereGeometry(0.085, 24, 16)), m.enamelButter);
      center.scale.z = 0.55;
      center.position.z = 0.05;
      top = 0.25;
      body.add(petals, center);
      break;
    }
    case 'bow': {
      const mesh = new THREE.Mesh(extrude('bow', () => bowShape(0.56), 0.05, 0.04), m.enamelPink);
      const knot = new THREE.Mesh(shared('knot', () => new THREE.SphereGeometry(0.065, 20, 14)), m.enamelPink);
      knot.scale.set(1, 1.1, 0.8);
      knot.position.set(0, 0.0, 0.06);
      top = 0.17;
      body.add(mesh, knot);
      break;
    }
    case 'moon': {
      const mesh = new THREE.Mesh(extrude('moon', () => crescentShape(0.25), 0.05, 0.04), m.enamelLilac);
      mesh.rotation.z = -0.5;
      top = 0.24;
      body.add(mesh);
      break;
    }
    case 'bead': {
      const gem = new THREE.Mesh(
        shared('gem', () => {
          const geo = new THREE.OctahedronGeometry(0.17, 1);
          geo.scale(1, 1.35, 1);
          return geo;
        }),
        m.glassBead,
      );
      const cap = new THREE.Mesh(shared('cap', () => new THREE.CylinderGeometry(0.035, 0.05, 0.05, 16)), m.metal);
      cap.position.y = 0.23;
      top = 0.26;
      body.add(gem, cap);
      break;
    }
  }
  body.position.y = -0.14 - top * 0.74;
  body.scale.setScalar(0.74);
  g.traverse((o) => (o.frustumCulled = false));
  return g;
}
