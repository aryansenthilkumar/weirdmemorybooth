/**
 * Everyday objects the keychains clip onto — procedurally modelled so the
 * project ships with no external model files. Each builder returns a group
 * (origin = object centre) and the local hanging point of its keychain.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { getMaterials } from './materials';
import { roundedRectShape, SplitRingCurve } from './shapes';

export type ObjectKind = 'backpack' | 'keys' | 'tote' | 'pouch' | 'stand';

export interface SceneObject {
  kind: ObjectKind;
  root: THREE.Group;
  /** Keychain hanging point in object space. */
  anchor: THREE.Vector3;
  /** Approximate radius (object space) used for layout. */
  radius: number;
  /** Vertical offset of the visual centre (incl. dangling keychain). */
  centerY: number;
  /** A preferred 3/4 turn that shows the object off. */
  baseYaw: number;
}

/** Keychains are drawn a little smaller than life on the objects so both read well. */
export const KEY_ON_OBJECT = 0.8;

const tooth = new THREE.BoxGeometry(0.05, 0.035, 0.03);

/** Instanced zipper teeth along a curve. */
function zipper(curve: THREE.Curve<THREE.Vector3>, count: number, normalHint = new THREE.Vector3(0, 0, 1)) {
  const m = getMaterials();
  const mesh = new THREE.InstancedMesh(tooth, m.zipper, count * 2);
  const o = new THREE.Object3D();
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  const side = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    curve.getPointAt(u, p);
    curve.getTangentAt(u, t);
    side.crossVectors(t, normalHint).normalize();
    for (let k = 0; k < 2; k++) {
      o.position.copy(p).addScaledVector(side, (k ? 1 : -1) * 0.022 + (i % 2 ? 0.008 : -0.008));
      o.lookAt(o.position.clone().add(normalHint));
      o.rotateZ(Math.atan2(t.y, t.x));
      o.updateMatrix();
      mesh.setMatrixAt(i * 2 + k, o.matrix);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

function zipperPull(): THREE.Group {
  const m = getMaterials();
  const g = new THREE.Group();
  const slider = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.12, 0.08, 2, 0.03), m.steel);
  const tab = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.3, 0.03, 2, 0.015), m.steel);
  tab.position.set(0, -0.2, 0.05);
  tab.rotation.x = -0.25;
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.013, 8, 20), m.steel);
  loop.position.set(0, -0.37, 0.09);
  loop.rotation.y = Math.PI / 2;
  g.add(slider, tab, loop);
  return g;
}

function tube(points: THREE.Vector3[], r: number, mat: THREE.Material, seg = 48) {
  const c = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(c, seg, r, 10, false), mat);
}

export function buildBackpack(): SceneObject {
  const m = getMaterials();
  const root = new THREE.Group();
  root.name = 'backpack';
  const bodyGeo = new RoundedBoxGeometry(3.2, 4.0, 1.4, 8, 0.58);
  // Gentle taper toward the top for a real backpack silhouette.
  const pos = bodyGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const k = 1 - Math.max(0, y) * 0.07;
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * (1 - Math.max(0, y) * 0.05));
  }
  bodyGeo.computeVertexNormals();
  const body = new THREE.Mesh(bodyGeo, m.fabricPink);
  root.add(body);

  const pocket = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.45, 0.42, 6, 0.18), m.fabricPinkDeep);
  pocket.position.set(0, -1.08, 0.66);
  root.add(pocket);
  const pocketZip = new THREE.LineCurve3(new THREE.Vector3(-0.95, -0.42, 0.88), new THREE.Vector3(0.95, -0.42, 0.88));
  root.add(zipper(pocketZip, 44));
  const pp = zipperPull();
  pp.position.set(-0.7, -0.42, 0.9);
  pp.scale.setScalar(0.85);
  root.add(pp);

  // Main compartment zipper arching over the front.
  const arc = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.36, -0.1, 0.62),
    new THREE.Vector3(-1.2, 1.05, 0.6),
    new THREE.Vector3(-0.55, 1.72, 0.5),
    new THREE.Vector3(0.55, 1.72, 0.5),
    new THREE.Vector3(1.2, 1.05, 0.6),
    new THREE.Vector3(1.36, -0.1, 0.62),
  ]);
  root.add(zipper(arc, 110, new THREE.Vector3(0, 0.3, 1).normalize()));
  const slider = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.14, 0.1, 2, 0.04), m.steel);
  slider.position.set(1.08, 1.28, 0.62);
  slider.rotation.z = -0.75;
  root.add(slider);
  // Cord pull from slider to where the keychain clips on.
  root.add(
    tube(
      [new THREE.Vector3(1.08, 1.22, 0.66), new THREE.Vector3(1.04, 1.05, 0.86), new THREE.Vector3(1.0, 0.93, 1.02)],
      0.028,
      m.webbing,
      16,
    ),
  );
  const pullRing = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 8, 22), m.steel);
  pullRing.position.set(1.0, 0.86, 1.03);
  pullRing.rotation.y = Math.PI / 2;
  root.add(pullRing);

  // Grab handle + shoulder straps.
  root.add(
    tube(
      [new THREE.Vector3(-0.45, 1.86, -0.15), new THREE.Vector3(-0.3, 2.3, -0.12), new THREE.Vector3(0.3, 2.3, -0.12), new THREE.Vector3(0.45, 1.86, -0.15)],
      0.07,
      m.webbing,
    ),
  );
  for (const sx of [-0.85, 0.85]) {
    const strap = tube(
      [
        new THREE.Vector3(sx * 0.6, 1.75, -0.6),
        new THREE.Vector3(sx, 1.2, -1.0),
        new THREE.Vector3(sx * 1.05, -0.4, -1.05),
        new THREE.Vector3(sx * 1.15, -1.7, -0.7),
      ],
      0.09,
      m.webbing,
    );
    strap.scale.set(1, 1, 1);
    root.add(strap);
  }
  // Woven label.
  const label = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.28, 0.03, 2, 0.04), m.fabricButter);
  label.position.set(0.72, -1.12, 0.885);
  root.add(label);

  return { kind: 'backpack', root, anchor: new THREE.Vector3(1.0, 0.8, 1.06), radius: 2.5, centerY: -0.1, baseYaw: -0.35 };
}

function keyShape(bladeLen: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, 0.26, -Math.PI * 0.35, Math.PI * 1.35, false);
  // Blade with teeth.
  s.lineTo(-0.07, -0.22);
  s.lineTo(-0.07, -0.22 - bladeLen);
  s.lineTo(0.02, -0.22 - bladeLen - 0.06);
  const teeth = 6;
  for (let i = 0; i < teeth; i++) {
    const y = -0.22 - bladeLen + (i / teeth) * bladeLen * 0.8;
    s.lineTo(0.1 + (i % 2 ? 0.0 : 0.06), y + 0.05);
    s.lineTo(0.09, y + 0.11);
  }
  s.lineTo(0.09, -0.22);
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0.08, 0.07, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return s;
}

export function buildKeys(): SceneObject {
  const m = getMaterials();
  const root = new THREE.Group();
  root.name = 'keys';
  const ring = new THREE.Mesh(
    new THREE.TubeGeometry(new SplitRingCurve(0.42, 1.9, 0.05, 0.3), 160, 0.03, 8, false),
    m.steel,
  );
  root.add(ring);

  // Car fob.
  const fob = new THREE.Group();
  const shell = new THREE.Mesh(new RoundedBoxGeometry(0.72, 1.2, 0.26, 6, 0.13), m.plasticBlack);
  fob.add(shell);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 8, 20), m.steel);
  loop.position.y = 0.66;
  loop.rotation.y = Math.PI / 2;
  fob.add(loop);
  const btnGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.04, 24);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(btnGeo, m.rubber);
    b.rotation.x = Math.PI / 2;
    b.position.set(0, 0.28 - i * 0.3, 0.135);
    fob.add(b);
  }
  const panic = new THREE.Mesh(btnGeo, m.enamelPink);
  panic.rotation.x = Math.PI / 2;
  panic.scale.setScalar(0.55);
  panic.position.set(0, -0.48, 0.135);
  fob.add(panic);
  fob.position.set(-0.42, -1.18, -0.05);
  fob.rotation.z = 0.32;
  root.add(fob);

  const kGeoA = new THREE.ExtrudeGeometry(keyShape(1.05), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 2, curveSegments: 20 });
  const keyA = new THREE.Mesh(kGeoA, m.steel);
  keyA.position.set(-0.05, -0.62, -0.12);
  keyA.rotation.z = -0.08;
  root.add(keyA);
  const keyB = new THREE.Mesh(kGeoA, m.brass);
  keyB.position.set(0.32, -0.58, -0.17);
  keyB.rotation.z = -0.42;
  keyB.scale.setScalar(0.9);
  root.add(keyB);

  return { kind: 'keys', root, anchor: new THREE.Vector3(0.18, -0.36, 0.12), radius: 1.9, centerY: -1.0, baseYaw: 0.15 };
}

export function buildTote(): SceneObject {
  const m = getMaterials();
  const root = new THREE.Group();
  root.name = 'tote';
  const shape = new THREE.Shape();
  const bw = 1.75;
  const tw = 1.45;
  const h = 1.3;
  shape.moveTo(-bw + 0.25, -h);
  shape.lineTo(bw - 0.25, -h);
  shape.quadraticCurveTo(bw, -h, bw - 0.03, -h + 0.25);
  shape.lineTo(tw, h - 0.1);
  shape.quadraticCurveTo(tw - 0.02, h, tw - 0.12, h);
  shape.lineTo(-tw + 0.12, h);
  shape.quadraticCurveTo(-tw + 0.02, h, -tw, h - 0.1);
  shape.lineTo(-bw + 0.03, -h + 0.25);
  shape.quadraticCurveTo(-bw, -h, -bw + 0.25, -h);
  const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.75, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.16, bevelSegments: 8, curveSegments: 18 });
  bodyGeo.translate(0, 0, -0.375);
  const body = new THREE.Mesh(bodyGeo, m.leatherCream);
  root.add(body);

  // Front flap with a curved edge.
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-tw - 0.08, h + 0.05);
  flapShape.lineTo(tw + 0.08, h + 0.05);
  flapShape.lineTo(tw + 0.02, 0.15);
  flapShape.quadraticCurveTo(0, -0.45, -tw - 0.02, 0.15);
  flapShape.closePath();
  const flap = new THREE.Mesh(
    new THREE.ExtrudeGeometry(flapShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 24 }),
    m.leatherTan,
  );
  flap.position.z = 0.6;
  root.add(flap);
  const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 10, 28), m.brass);
  clasp.position.set(0, -0.15, 0.7);
  root.add(clasp);
  const claspBar = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.12, 0.06, 2, 0.03), m.brass);
  claspBar.position.set(0, -0.15, 0.68);
  root.add(claspBar);

  // Handles with D-ring hardware.
  for (const z of [0.32, -0.32]) {
    root.add(
      tube(
        [new THREE.Vector3(-0.95, h + 0.12, z), new THREE.Vector3(-0.8, h + 1.15, z), new THREE.Vector3(0.8, h + 1.15, z), new THREE.Vector3(0.95, h + 0.12, z)],
        0.075,
        m.leatherTan,
      ),
    );
    for (const x of [-0.95, 0.95]) {
      const tab = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.3, 0.06, 2, 0.03), m.leatherTan);
      tab.position.set(x, h + 0.05, z + Math.sign(z) * 0.2);
      root.add(tab);
    }
  }
  const dGeo = new THREE.TorusGeometry(0.13, 0.025, 8, 24, Math.PI);
  const dRing = new THREE.Mesh(dGeo, m.brass);
  dRing.position.set(1.18, h - 0.05, 0.62);
  dRing.rotation.set(0, 0, -Math.PI / 2);
  root.add(dRing);
  const dBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8), m.brass);
  dBar.position.set(1.18, h - 0.05, 0.62);
  root.add(dBar);

  return { kind: 'tote', root, anchor: new THREE.Vector3(1.3, h - 0.12, 0.74), radius: 2.3, centerY: 0.1, baseYaw: -0.3 };
}

export function buildPouch(): SceneObject {
  const m = getMaterials();
  const root = new THREE.Group();
  root.name = 'pouch';
  const bodyGeo = new RoundedBoxGeometry(3.5, 1.3, 1.0, 8, 0.46);
  const pos = bodyGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    // Soft, slightly pillowy sides.
    const x = pos.getX(i);
    const k = 1 - Math.pow(Math.abs(x) / 1.75, 4) * 0.18;
    pos.setY(i, pos.getY(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
  }
  bodyGeo.computeVertexNormals();
  root.add(new THREE.Mesh(bodyGeo, m.fabricYellow));
  const zipCurve = new THREE.LineCurve3(new THREE.Vector3(-1.5, 0.64, 0), new THREE.Vector3(1.5, 0.64, 0));
  root.add(zipper(zipCurve, 70, new THREE.Vector3(0, 1, 0)));
  const slider = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.1, 0.16, 2, 0.04), m.steel);
  slider.position.set(1.42, 0.68, 0);
  root.add(slider);
  root.add(
    tube([new THREE.Vector3(1.48, 0.7, 0.05), new THREE.Vector3(1.6, 0.66, 0.35), new THREE.Vector3(1.62, 0.5, 0.58)], 0.03, m.webbing, 16),
  );
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 8, 22), m.steel);
  ring.position.set(1.62, 0.43, 0.6);
  ring.rotation.y = Math.PI / 2;
  root.add(ring);
  // Fabric end tab.
  const tab = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.42, 0.06, 2, 0.04), m.fabricButter);
  tab.position.set(-1.8, 0.1, 0);
  tab.rotation.y = Math.PI / 2;
  root.add(tab);
  // A pencil peeking out — instantly reads as "pencil pouch".
  const pencil = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.5, 6), m.enamelButter);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 6), m.wood);
  tip.position.y = 0.86;
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 6), m.camDark);
  lead.position.y = 0.95;
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.14, 12), m.steel);
  ferrule.position.y = -0.8;
  const eraser = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 12), m.enamelPink);
  eraser.position.y = -0.92;
  pencil.add(shaft, tip, lead, ferrule, eraser);
  pencil.position.set(-1.05, 0.95, 0.05);
  pencil.rotation.z = 1.2;
  root.add(pencil);

  return { kind: 'pouch', root, anchor: new THREE.Vector3(1.62, 0.36, 0.68), radius: 2.2, centerY: -0.4, baseYaw: -0.25 };
}

export function buildStand(): SceneObject {
  const m = getMaterials();
  const root = new THREE.Group();
  root.name = 'stand';
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.22, 48), m.ivory);
  base.position.y = -1.9;
  root.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.03, 8, 48), m.brass);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -1.79;
  root.add(rim);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 3.5, 16), m.brass);
  post.position.set(-0.3, -0.05, 0);
  root.add(post);
  root.add(
    tube(
      [
        new THREE.Vector3(-0.3, 1.65, 0),
        new THREE.Vector3(-0.15, 1.95, 0),
        new THREE.Vector3(0.25, 1.98, 0),
        new THREE.Vector3(0.45, 1.75, 0),
        new THREE.Vector3(0.45, 1.52, 0),
        new THREE.Vector3(0.36, 1.45, 0),
      ],
      0.045,
      m.brass,
      40,
    ),
  );
  // Little price tent card.
  const tag = makePriceTag();
  tag.position.set(0.4, -1.62, 0.45);
  tag.rotation.y = -0.35;
  root.add(tag);
  return { kind: 'stand', root, anchor: new THREE.Vector3(0.43, 1.56, 0.02), radius: 2.2, centerY: -0.1, baseYaw: 0 };
}

function makePriceTag() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FFF3D4';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#EF728F';
  ctx.fillRect(0, 0, 256, 14);
  ctx.fillStyle = '#1E1A17';
  ctx.font = '700 84px "Fredoka Variable", "Fredoka", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$5', 128, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(0.55, 0.34);
  const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.DoubleSide }));
  front.rotation.x = -0.28;
  front.position.set(0, 0.16, 0.05);
  const back = new THREE.Mesh(geo, getMaterials().fabricButter);
  back.rotation.x = 0.28;
  back.position.set(0, 0.16, -0.05);
  g.add(front, back);
  // Re-draw once web fonts are ready so the price uses Fredoka.
  document.fonts?.ready.then(() => {
    ctx.fillStyle = '#FFF3D4';
    ctx.fillRect(0, 14, 256, 146);
    ctx.fillStyle = '#1E1A17';
    ctx.font = '700 84px "Fredoka Variable", "Fredoka", system-ui, sans-serif';
    ctx.fillText('$5', 128, 92);
    tex.needsUpdate = true;
  });
  return g;
}

export function buildObject(kind: ObjectKind): SceneObject {
  switch (kind) {
    case 'backpack':
      return buildBackpack();
    case 'keys':
      return buildKeys();
    case 'tote':
      return buildTote();
    case 'pouch':
      return buildPouch();
    case 'stand':
      return buildStand();
  }
}

export { roundedRectShape };
