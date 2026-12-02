/**
 * The product: a personalised acrylic photo keychain, modelled procedurally.
 *
 * Local origin = the top of the split ring (the point it hangs from).
 *
 *   split ring (2-turn helix)          y ≈  0 … −0.60
 *   2 chain links                       y ≈ −0.58 … −1.02
 *   jump ring (attachment loop)         through the drilled tab
 *   back plate · printed photo · front plate   centred at BODY_Y
 *   charm on its own jump ring, hanging from the split ring
 *
 * Every keychain shares geometry + materials (and so the same photo texture).
 */
import * as THREE from 'three';
import { getMaterials } from './materials';
import { SplitRingCurve, tabPlateShape } from './shapes';
import { buildCharm } from './charms';
import type { CharmType } from '../state/sceneStore';
import { clamp, easeOutBack } from '../lib/anim';

export const CARD = { w: 1.3, h: 1.62, d: 0.012 };
export const PLATE = { w: 1.56, h: 1.92, bevel: 0.03, depth: 0.045, bevelT: 0.02, r: 0.17 };
const TAB_R = 0.2;
const HOLE_OFF = PLATE.h / 2 + 0.07; // hole centre above plate centre
const HOLE_R = 0.062;
export const RING_R = 0.3;
const WIRE = 0.026;
const LINK = { R: 0.075, tube: 0.017, stretch: 1.55 };
const LINK_Y = [-0.7, -0.9];
const JUMP = { R: 0.085, tube: 0.018, y: -1.05 };
const HOLE_Y = -1.1;
/** Centre of the acrylic body relative to the hanging point. */
export const BODY_Y = HOLE_Y - HOLE_OFF;
/** Overall hanging length (for layout). */
export const KEY_LENGTH = -(BODY_Y - PLATE.h / 2);
const PLATE_Z = CARD.d / 2 + 0.003 + (PLATE.depth + 2 * PLATE.bevelT) / 2;
const CHARM_ANGLE = -Math.PI * 0.86;
export const CHARM_PIVOT = new THREE.Vector3(
  Math.cos(CHARM_ANGLE) * RING_R,
  -RING_R + Math.sin(CHARM_ANGLE) * RING_R,
  0.09,
);

interface Geo {
  plate: THREE.ExtrudeGeometry;
  card: THREE.BoxGeometry;
  ring: THREE.TubeGeometry;
  link: THREE.TorusGeometry;
  jump: THREE.TorusGeometry;
}
let geo: Geo | null = null;
function geometries(): Geo {
  if (geo) return geo;
  const shape = tabPlateShape(
    PLATE.w - PLATE.bevel * 2,
    PLATE.h - PLATE.bevel * 2,
    PLATE.r,
    TAB_R,
    HOLE_OFF,
    HOLE_R + PLATE.bevel,
  );
  const plate = new THREE.ExtrudeGeometry(shape, {
    depth: PLATE.depth,
    bevelEnabled: true,
    bevelThickness: PLATE.bevelT,
    bevelSize: PLATE.bevel,
    bevelSegments: 5,
    curveSegments: 28,
  });
  plate.translate(0, 0, -PLATE.depth / 2);
  plate.computeVertexNormals();
  const card = new THREE.BoxGeometry(CARD.w, CARD.h, CARD.d);
  const ring = new THREE.TubeGeometry(new SplitRingCurve(RING_R, 1.88, 0.05, Math.PI * 0.62), 220, WIRE, 10, false);
  ring.translate(0, -RING_R, 0);
  const link = new THREE.TorusGeometry(LINK.R, LINK.tube, 10, 28);
  link.scale(1, LINK.stretch, 1);
  const jump = new THREE.TorusGeometry(JUMP.R, JUMP.tube, 10, 32);
  geo = { plate, card, ring, link, jump };
  return geo;
}

/** Assembly parameters, each 0 = apart, 1 = assembled. */
export interface Assembly {
  /** −1 = flying in from far away, 0 = exploded, 1 = snapped together. */
  plates: number;
  slide: number;
  metal: number;
  charm: number;
  /** Scale-in of the metal parts and charm (0 = not there yet). */
  appear: number;
}
export const ASSEMBLED: Assembly = { plates: 1, slide: 1, metal: 1, charm: 1, appear: 1 };

export class KeychainRig {
  readonly root = new THREE.Group();
  /** Pendulum group — everything below the hanging point. */
  readonly swing = new THREE.Group();
  private back = new THREE.Group();
  private front = new THREE.Group();
  private card: THREE.Mesh;
  private ring: THREE.Mesh;
  private links: THREE.Mesh[] = [];
  private jump: THREE.Mesh;
  private charmPivot = new THREE.Group();
  private charmHolder = new THREE.Group();
  private charmObj: THREE.Object3D | null = null;
  private outgoing: { obj: THREE.Object3D; t: number } | null = null;
  private incomingT = 1;
  charmType: CharmType | null = null;

  assembly: Assembly = { ...ASSEMBLED };
  /** 0 = rigid (presented), 1 = free to swing. */
  hang = 1;

  // Pendulum state (radians, rad/s).
  private th = { z: 0, x: 0, vz: 0, vx: 0 };
  private ch = { z: 0, x: 0, vz: 0, vx: 0 };
  private lastPos = new THREE.Vector3();
  private lastVel = new THREE.Vector3();
  private hasLast = false;
  private snapPulse = 0;
  private prevPlates = 1;
  private tmp = new THREE.Vector3();
  private tmpV = new THREE.Vector3();

  constructor(opts: { charm?: CharmType } = {}) {
    const g = geometries();
    const m = getMaterials();
    this.root.add(this.swing);

    const plateMats = [m.acrylicFace, m.acrylicEdge];
    const backMesh = new THREE.Mesh(g.plate, plateMats);
    backMesh.renderOrder = 2;
    this.back.add(backMesh);
    this.back.position.set(0, BODY_Y, -PLATE_Z);
    const frontMesh = new THREE.Mesh(g.plate, plateMats);
    frontMesh.renderOrder = 3;
    this.front.add(frontMesh);
    this.front.position.set(0, BODY_Y, PLATE_Z);

    this.card = new THREE.Mesh(g.card, [m.paperEdge, m.paperEdge, m.paperEdge, m.paperEdge, m.photo, m.photoBack]);
    this.card.position.set(0, BODY_Y, 0);
    this.card.renderOrder = 1;

    this.ring = new THREE.Mesh(g.ring, m.metal);
    for (let i = 0; i < LINK_Y.length; i++) {
      const l = new THREE.Mesh(g.link, m.metal);
      l.position.y = LINK_Y[i];
      l.rotation.y = i % 2 === 0 ? Math.PI / 2 : 0;
      this.links.push(l);
      this.swing.add(l);
    }
    this.jump = new THREE.Mesh(g.jump, m.metal);
    this.jump.position.y = JUMP.y;
    this.jump.rotation.y = Math.PI / 2;

    this.charmPivot.position.copy(CHARM_PIVOT);
    this.charmPivot.add(this.charmHolder);

    this.swing.add(this.ring, this.jump, this.back, this.card, this.front, this.charmPivot);
    for (const o of [backMesh, frontMesh, this.card, this.ring, this.jump, ...this.links]) o.frustumCulled = false;

    if (opts.charm) this.setCharm(opts.charm, false);
  }

  /** QA: the material that shows the photo on this keychain. */
  photoMaterial(): THREE.Material {
    return (this.card.material as THREE.Material[])[4];
  }

  setCharm(type: CharmType, animate: boolean) {
    if (type === this.charmType) return;
    if (this.charmObj) {
      if (animate) {
        if (this.outgoing) this.charmHolder.remove(this.outgoing.obj);
        this.outgoing = { obj: this.charmObj, t: 0 };
      } else this.charmHolder.remove(this.charmObj);
    }
    this.charmObj = buildCharm(type);
    this.charmHolder.add(this.charmObj);
    this.charmType = type;
    this.incomingT = animate ? 0 : 1;
    if (animate) this.ch.vz += 2.4;
  }

  /** Give the dangling parts a push (radians per second). */
  nudge(z: number, x = 0) {
    this.th.vz += z;
    this.th.vx += x;
    this.ch.vz += z * 1.6;
  }

  private applyAssembly() {
    const a = this.assembly;
    const kp = 1 - clamp(a.plates, -1, 1);
    const kpS = a.plates < 0 ? 1 - a.plates * 1.6 : 1 - easeOutBack(clamp(a.plates), 2.2);
    this.back.position.z = -PLATE_Z - kpS * 1.05;
    this.back.rotation.y = kp * 0.22;
    this.front.position.z = PLATE_Z + kpS * 1.25;
    this.front.rotation.y = -kp * 0.22;
    const pulse = 1 + this.snapPulse * 0.035;
    this.back.scale.setScalar(pulse);
    this.front.scale.setScalar(pulse);

    const ks = 1 - clamp(a.slide);
    this.card.position.y = BODY_Y + ks * ks * 1.3 + ks * 0.1;
    this.card.position.z = 0;
    this.card.rotation.z = ks * 0.06;

    const metalStage = (i: number) => clamp(a.metal * 1.6 - i * 0.3);
    const j = 1 - metalStage(0);
    this.jump.position.y = JUMP.y + j * 0.55;
    this.jump.rotation.x = j * 2.2;
    this.jump.scale.setScalar(1 - j * 0.25);
    for (let i = 0; i < this.links.length; i++) {
      const k = 1 - metalStage(1 + i * 0.5);
      this.links[i].position.y = LINK_Y[i] + k * (0.9 + i * 0.25);
      this.links[i].rotation.z = k * 1.8;
      this.links[i].position.x = k * (i % 2 ? 0.35 : -0.35);
    }
    const kr = 1 - metalStage(2);
    this.ring.position.set(kr * 0.25, kr * 1.4, 0);
    this.ring.rotation.z = kr * 2.6;
    const ap = Math.max(0.0001, clamp(a.appear));
    this.ring.scale.setScalar(ap);
    this.jump.scale.multiplyScalar(ap);
    for (const l of this.links) l.scale.setScalar(ap);
    this.charmPivot.scale.setScalar(ap);

    const kc = 1 - clamp(a.charm);
    this.charmHolder.position.set(-kc * 1.1, kc * 0.7, kc * 0.4);
    this.charmHolder.rotation.z = kc * -1.4;
  }

  /** Called every frame after the root's world transform has been set. */
  update(dt: number, reduced: boolean) {
    dt = Math.min(dt, 1 / 30);
    // Snap detection.
    if (this.prevPlates < 0.97 && this.assembly.plates >= 0.97) this.snapPulse = 1;
    this.prevPlates = this.assembly.plates;
    this.snapPulse = Math.max(0, this.snapPulse - dt * 5);

    this.applyAssembly();

    // Charm swap animation.
    if (this.outgoing) {
      this.outgoing.t += dt * 2.2;
      const t = this.outgoing.t;
      this.outgoing.obj.position.set(-t * 0.25, -t * t * 1.6, t * 0.2);
      this.outgoing.obj.rotation.z = t * 1.4;
      this.outgoing.obj.scale.setScalar(Math.max(0.001, 1 - t));
      if (t >= 1) {
        this.charmHolder.remove(this.outgoing.obj);
        this.outgoing = null;
      }
    }
    if (this.charmObj) {
      this.incomingT = Math.min(1, this.incomingT + dt * 2.6);
      const k = 1 - easeOutBack(this.incomingT, 2.4);
      this.charmObj.position.set(0, k * 0.9, 0);
      this.charmObj.scale.setScalar(Math.max(0.001, Math.min(1, this.incomingT * 3)));
    }

    // Pendulum driven by the hanging point's acceleration in world space.
    this.root.getWorldPosition(this.tmp);
    let ax = 0;
    let az = 0;
    if (this.hasLast && dt > 0) {
      const v = this.tmpV.copy(this.tmp).sub(this.lastPos).divideScalar(dt);
      const acc = v.clone().sub(this.lastVel).divideScalar(dt);
      this.lastVel.copy(v);
      const s = this.root.getWorldScale(new THREE.Vector3()).x || 1;
      ax = THREE.MathUtils.clamp(acc.x / s, -60, 60);
      az = THREE.MathUtils.clamp(acc.z / s, -60, 60);
    }
    this.lastPos.copy(this.tmp);
    this.hasLast = true;

    const hang = reduced ? 0 : this.hang;
    const L = 2.0;
    const g = 9.8;
    const step = (p: { z: number; x: number; vz: number; vx: number }, len: number, gain: number, damping: number) => {
      p.vz += (-(g / len) * Math.sin(p.z) - damping * p.vz - (ax * gain * Math.cos(p.z)) / len) * dt;
      p.vx += (-(g / len) * Math.sin(p.x) - damping * p.vx + (az * gain * Math.cos(p.x)) / len) * dt;
      p.z += p.vz * dt;
      p.x += p.vx * dt;
      p.z = THREE.MathUtils.clamp(p.z, -0.9, 0.9);
      // Positive x would swing into the bag behind it — keep that small.
      p.x = THREE.MathUtils.clamp(p.x, -0.5, 0.1);
    };
    step(this.th, L, 0.35 * hang, 1.6);
    step(this.ch, 0.6, 0.6 * hang, 2.2);
    // Charm also reacts to the body's swing.
    this.ch.vz += -this.th.vz * 0.02;
    this.swing.rotation.set(this.th.x * hang, 0, this.th.z * hang);
    this.charmPivot.rotation.set(this.ch.x * 0.6, 0, this.ch.z);
  }

  resetMotion() {
    this.hasLast = false;
    this.th = { z: 0, x: 0, vz: 0, vx: 0 };
    this.ch = { z: 0, x: 0, vz: 0, vx: 0 };
    this.lastVel.set(0, 0, 0);
  }
}

/** A loose instant print (used while it is being printed). */
export function makePrintCard(): THREE.Mesh {
  const g = geometries();
  const m = getMaterials();
  const mesh = new THREE.Mesh(g.card, [m.paperEdge, m.paperEdge, m.paperEdge, m.paperEdge, m.photo, m.photoBack]);
  mesh.frustumCulled = false;
  return mesh;
}

/** Shared print geometry for illustrative polaroids. */
export function printGeometry() {
  return geometries().card;
}
