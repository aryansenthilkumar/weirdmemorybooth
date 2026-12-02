/**
 * The director computes the pose of every actor as a PURE FUNCTION of
 * (intro clock, scroll position, time, viewport). Nothing accumulates, so
 * skipping, replaying, scrolling backwards, resizing or switching tabs can
 * never leave the scene in an inconsistent state.
 */
import * as THREE from 'three';
import {
  clamp,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  lerp,
  rng,
  seg,
  smooth,
  stepped,
} from '../lib/anim';
import { layout } from '../state/layout';
import { INTRO_DURATION } from '../state/introStore';
import { ASSEMBLED, type Assembly, BODY_Y, CARD, KEY_LENGTH } from './keychain';
import { SLOT } from './instantCamera';
import { KEY_ON_OBJECT, type ObjectKind } from './objects';

export const FOV = 30;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
export const N_POL = 8;
export const OBJ_ORDER: ObjectKind[] = ['stand', 'backpack', 'keys', 'tote', 'pouch'];

export interface ObjMeta {
  anchor: THREE.Vector3;
  radius: number;
  centerY: number;
  baseYaw: number;
}

export interface Pose {
  p: THREE.Vector3;
  q: THREE.Quaternion;
  s: number;
  v: number;
}
export interface KPose extends Pose {
  asm: Assembly;
  hang: number;
}
export interface CamPose extends Pose {
  flash: number;
  press: number;
  shake: number;
}
export interface Frame {
  view: { pos: THREE.Vector3; target: THREE.Vector3 };
  cam: CamPose;
  card: Pose;
  kc: KPose[];
  obj: Pose[];
  pol: Pose[];
  shadow: { y: number; v: number; scale: number };
}

// ---------- small pose helpers ----------
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const hiddenPose = (p = V(0, 0, -40)): Pose => ({ p, q: Q(), s: 0.0001, v: 0 });
const kHidden = (p?: THREE.Vector3): KPose => ({ ...hiddenPose(p), asm: { ...ASSEMBLED }, hang: 1 });
const bump = (t: number, a: number, b: number) => {
  const x = seg(t, a, b);
  return Math.sin(x * Math.PI);
};

function emptyFrame(D: number): Frame {
  return {
    view: { pos: V(0, 0, D), target: V() },
    cam: { ...hiddenPose(), flash: 0, press: 0, shake: 0 },
    card: hiddenPose(),
    kc: Array.from({ length: 5 }, () => kHidden()),
    obj: Array.from({ length: 5 }, () => hiddenPose()),
    pol: Array.from({ length: N_POL }, () => hiddenPose()),
    shadow: { y: -6, v: 0, scale: 20 },
  };
}

/** Root position that centres a presented keychain (scale s) on `vc`. */
function presentRoot(vc: THREE.Vector3, s: number) {
  return vc.clone().add(V(0, (KEY_LENGTH / 2) * s, 0));
}

function extents(D: number) {
  const halfH = D * TAN;
  const aspect = layout.vw / Math.max(1, layout.vh);
  return { halfH, halfW: halfH * aspect, aspect };
}

/** Distance that fits a w×h box with the given fill ratio. */
function fitD(h: number, w: number, fill = 0.7) {
  const aspect = layout.vw / Math.max(1, layout.vh);
  return Math.max(h / (2 * TAN * fill), w / (2 * TAN * aspect * fill));
}

function lerpPose<T extends Pose>(a: T, b: T, t: number): T {
  const out = { ...a } as T;
  out.p = a.p.clone().lerp(b.p, t);
  out.q = a.q.clone().slerp(b.q, t);
  out.s = lerp(a.s, b.s, t);
  out.v = lerp(a.v, b.v, t);
  return out;
}
function lerpK(a: KPose, b: KPose, t: number): KPose {
  const o = lerpPose(a, b, t);
  o.asm = {
    plates: lerp(a.asm.plates, b.asm.plates, t),
    slide: lerp(a.asm.slide, b.asm.slide, t),
    metal: lerp(a.asm.metal, b.asm.metal, t),
    charm: lerp(a.asm.charm, b.asm.charm, t),
    appear: lerp(a.asm.appear, b.asm.appear, t),
  };
  o.hang = lerp(a.hang, b.hang, t);
  return o;
}
function blend(a: Frame, b: Frame, t: number): Frame {
  return {
    view: { pos: a.view.pos.clone().lerp(b.view.pos, t), target: a.view.target.clone().lerp(b.view.target, t) },
    cam: { ...lerpPose(a.cam, b.cam, t), flash: lerp(a.cam.flash, b.cam.flash, t), press: 0, shake: 0 },
    card: lerpPose(a.card, b.card, t),
    kc: a.kc.map((k, i) => lerpK(k, b.kc[i], t)),
    obj: a.obj.map((o, i) => lerpPose(o, b.obj[i], t)),
    pol: a.pol.map((o, i) => lerpPose(o, b.pol[i], t)),
    shadow: { y: lerp(a.shadow.y, b.shadow.y, t), v: lerp(a.shadow.v, b.shadow.v, t), scale: lerp(a.shadow.scale, b.shadow.scale, t) },
  };
}
function shift(f: Frame, dy: number): Frame {
  const add = <T extends Pose>(p: T) => ({ ...p, p: p.p.clone().add(V(0, dy, 0)) });
  return {
    ...f,
    cam: add(f.cam),
    card: add(f.card),
    kc: f.kc.map(add),
    obj: f.obj.map(add),
    pol: f.pol.map(add),
    shadow: { ...f.shadow, y: f.shadow.y + dy },
  };
}
/** Overlay: for every actor, keep whichever frame shows it more. */
function merge(frames: { f: Frame; w: number }[]): Frame {
  const base = frames[0].f;
  const out: Frame = {
    ...base,
    kc: [...base.kc],
    obj: [...base.obj],
    pol: [...base.pol],
  };
  let wsum = 0;
  const pos = V();
  const tgt = V();
  for (const { f, w } of frames) {
    wsum += w;
    pos.addScaledVector(f.view.pos, w);
    tgt.addScaledVector(f.view.target, w);
  }
  for (const { f } of frames.slice(1)) {
    if (f.cam.v > out.cam.v) out.cam = f.cam;
    if (f.card.v > out.card.v) out.card = f.card;
    f.kc.forEach((k, i) => k.v > out.kc[i].v && (out.kc[i] = k));
    f.obj.forEach((k, i) => k.v > out.obj[i].v && (out.obj[i] = k));
    f.pol.forEach((k, i) => k.v > out.pol[i].v && (out.pol[i] = k));
    if (f.shadow.v > out.shadow.v) out.shadow = f.shadow;
  }
  if (wsum > 0) out.view = { pos: pos.divideScalar(wsum), target: tgt.divideScalar(wsum) };
  return out;
}

// ---------- the director ----------
export interface DirectorInput {
  introT: number;
  introDone: boolean;
  /** seconds since the hero orbit began (drives the calm orbit). */
  orbitTime: number;
  time: number;
  scrollY: number;
  reduced: boolean;
}

interface OrbitLayout {
  /** Screen-space path (px) around the protected text. */
  cx: number;
  cy: number;
  ax: number;
  byTop: number;
  byBot: number;
  zSide: number;
  zBack: number;
  s: number;
  D: number;
  u: number;
  vw: number;
  vh: number;
  /** True when every point of the path clears all protected text. */
  ok?: boolean;
}

export class Director {
  private orbitCache: { v: number; L: OrbitLayout } | null = null;
  private scatter: { p: THREE.Vector3; r: THREE.Euler }[] = [];

  constructor(private meta: ObjMeta[]) {
    const r = rng(42);
    for (let i = 0; i < N_POL; i++) {
      this.scatter.push({
        p: V(r() * 2 - 1, r() * 2 - 1, -1 - r() * 6),
        r: new THREE.Euler((r() - 0.5) * 0.9, (r() - 0.5) * 1.2, (r() - 0.5) * 1.0),
      });
    }
  }

  // ----- hero orbit -----
  /**
   * Solves a "saddle" orbit around the protected hero text: objects swing
   * forward (bigger) beside the text and recede (smaller) as they pass above
   * and below it, so they never cross the title or the calls to action.
   */
  orbitLayout(): OrbitLayout {
    if (this.orbitCache && this.orbitCache.v === layout.version) return this.orbitCache.L;
    const D = 20;
    const { vw, vh } = layout;
    const u = (2 * D * TAN) / vh; // world units per px on the z=0 plane
    const mobile = layout.mobile;
    const safe = layout.heroSafe.w > 0 ? layout.heroSafe : { x: vw * 0.3, y: vh * 0.3, w: vw * 0.4, h: vh * 0.4 };
    const zone = layout.heroZone.w > 0 ? layout.heroZone : { x: 0, y: 70, w: vw, h: vh - 110 };
    const protect = layout.heroProtect.length ? layout.heroProtect : [safe];
    const c = { x: safe.x + safe.w / 2, y: safe.y + safe.h / 2 };
    const zSide = mobile ? 0.6 : 2.4;
    const kS = D / (D - zSide);
    const gapL = safe.x - zone.x;
    const gapR = zone.x + zone.w - (safe.x + safe.w);
    const gapT = safe.y - zone.y;
    const gapB = zone.y + zone.h - (safe.y + safe.h);
    let best: OrbitLayout | null = null;
    for (let s = mobile ? 0.62 : 0.72; s >= 0.12; s -= 0.02) {
      const rW = 2.3 * s;
      const rS = (rW / u) * kS;
      const kNeed = Math.min(gapT, gapB) / (3.1 * (rW / u));
      const zBack = THREE.MathUtils.clamp(D - D / Math.min(kNeed, 0.9), mobile ? -18 : -18, mobile ? -2.5 : -4);
      const kB = D / (D - zBack);
      const rB = (rW / u) * kB;
      const sideGap = Math.min(gapL, gapR);
      const ax = safe.w / 2 + Math.max(Math.min(sideGap / 2, rS * 1.5), rS * 1.0);
      const byTop = c.y - (safe.y - Math.max(gapT * 0.5, rB * 1.3));
      const byBot = safe.y + safe.h + Math.max(gapB * 0.5, rB * 1.3) - c.y;
      const L: OrbitLayout = { cx: c.x, cy: c.y, ax, byTop, byBot, zSide, zBack, s, D, u, vw, vh };
      if (!best) best = L;
      if (sideGap < rS * 1.9) continue;
      let ok = true;
      for (let i = 0; i < 90 && ok; i++) {
        const th = (i / 90) * Math.PI * 2;
        const sp = this.screenPoint(L, th, 1);
        const r = (rW / u) * (D / (D - sp.z));
        for (const rc of protect) {
          const dx = Math.max(rc.x - sp.x, 0, sp.x - (rc.x + rc.w));
          const dy = Math.max(rc.y - sp.y, 0, sp.y - (rc.y + rc.h));
          if (Math.hypot(dx, dy) < r * 0.9) ok = false;
        }
        if (sp.x - r * 0.75 < zone.x || sp.x + r * 0.75 > zone.x + zone.w) ok = false;
        if (sp.y - r * 0.8 < zone.y || sp.y + r * 0.8 > zone.y + zone.h) ok = false;
      }
      best = L;
      if (ok) {
        L.ok = true;
        break;
      }
    }
    const L = best!;
    (window as unknown as { __mbOrbit?: OrbitLayout }).__mbOrbit = L;
    this.orbitCache = { v: layout.version, L };
    return L;
  }

  /** Path position in screen px plus depth. A squircle keeps diagonals clear. */
  private screenPoint(L: OrbitLayout, th: number, k: number) {
    const sn = Math.sin(th);
    const cs = Math.cos(th);
    const e = 0.38;
    const sx = Math.sign(cs) * Math.pow(Math.abs(cs), e);
    const sy = Math.sign(sn) * Math.pow(Math.abs(sn), e);
    const by = sn > 0 ? L.byTop : L.byBot;
    return {
      x: L.cx + L.ax * k * sx,
      y: L.cy - by * k * sy,
      // Recede quickly once an object leaves the side of the text.
      z: L.zSide + (L.zBack - L.zSide) * Math.pow(Math.abs(sn), 0.6),
    };
  }

  private orbitPoint(L: OrbitLayout, th: number, k: number) {
    const sp = this.screenPoint(L, th, k);
    const kz = L.D / (L.D - sp.z);
    return V(((sp.x - L.vw / 2) * L.u) / kz, ((L.vh / 2 - sp.y) * L.u) / kz, sp.z);
  }

  /** Base angle chosen so the composition is balanced at rest. */
  private theta(i: number, angle: number) {
    return -Math.PI * 0.3 + (i * Math.PI * 2) / 5 + angle;
  }

  private attached(objPose: Pose, i: number, swingYaw = 0): KPose {
    const m = this.meta[i];
    const p = m.anchor.clone().multiplyScalar(objPose.s).applyQuaternion(objPose.q).add(objPose.p);
    const e = new THREE.Euler().setFromQuaternion(objPose.q, 'YXZ');
    return {
      p,
      q: Q(0, e.y + swingYaw, 0),
      s: objPose.s * KEY_ON_OBJECT,
      v: objPose.v,
      asm: { ...ASSEMBLED },
      hang: 1,
    };
  }

  private orbitObjPose(i: number, k: number, angle: number, time: number, reduced: boolean): Pose {
    const L = this.orbitLayout();
    const th = this.theta(i, angle);
    const m = this.meta[i];
    const s = L.s * (2.3 / m.radius);
    const bob = reduced ? 0 : Math.sin(time * 0.7 + i * 1.7) * 0.08;
    const p = this.orbitPoint(L, th, k);
    p.y += bob - m.centerY * s;
    const yaw = m.baseYaw - 0.4 * Math.cos(th) + (reduced ? 0 : Math.sin(time * 0.45 + i) * 0.06);
    return { p, q: Q(0.06, yaw, 0), s, v: 1 };
  }

  private orbitFrame(k: number, angle: number, time: number, reduced: boolean): Frame {
    const L = this.orbitLayout();
    const f = emptyFrame(L.D);
    f.view.pos.set(0, 1.6, L.D);
    f.view.target.set(0, 0, 0);
    for (let i = 0; i < 5; i++) {
      f.obj[i] = this.orbitObjPose(i, k, angle, time, reduced);
      f.kc[i] = this.attached(f.obj[i], i);
    }
    f.shadow = { y: this.orbitPoint(L, -Math.PI / 2, 1).y - 2.4, v: 1, scale: 40 };
    // Polaroids wait (hidden) where the story scene will scatter them.
    f.pol = this.storyPolaroids(0, time).map((p) => ({ ...p, v: 0, s: 0.0001 }));
    return f;
  }

  // ----- product sequence (shared by the intro and "How it works") -----
  private productSeq(u: number, spin: boolean, time: number) {
    const rise = easeOutCubic(seg(u, 0, 0.6));
    const drop = easeInCubic(seg(u, 2.1, 2.9));
    const camP = V(0, -2.0 - (1 - rise) * 2.4 - drop * 7, 0);
    const camQ = Q(drop * 0.5 - 0.05, -0.32 - (1 - rise) * 0.5 + drop * 0.25, drop * 0.18);
    const camS = 0.86 + 0.14 * rise;
    const shakeOn = seg(u, 0.6, 0.7) * (1 - seg(u, 1.9, 2.0));
    const cam: CamPose = {
      p: camP,
      q: camQ,
      s: camS,
      v: 1 - seg(u, 2.8, 2.95),
      flash: bump(u, 0.5, 1.05) * 0.9,
      press: bump(u, 0.38, 0.62),
      shake: shakeOn,
    };

    // Print emerging from the slot — stepped, mechanical motion.
    const ej = stepped(seg(u, 0.62, 2.0), 5);
    const local = V(0, SLOT.y - CARD.h / 2 - 0.02 + ej * (CARD.h + 0.1), SLOT.z);
    const ejected = local.multiplyScalar(camS).applyQuaternion(camQ).add(camP);
    const lift = easeInOutCubic(seg(u, 2.0, 2.8));
    const target = presentRoot(V(), 1).add(V(0, BODY_Y + 1.4, 0));
    const cardP = ejected.clone().lerp(target, lift).add(V(0, Math.sin(lift * Math.PI) * 0.55, Math.sin(lift * Math.PI) * 0.9));
    const twirl = Math.sin(lift * Math.PI);
    const cardQ = camQ.clone().slerp(Q(), lift).multiply(Q(twirl * -0.35, twirl * 0.7, twirl * -0.12));
    const card: Pose = { p: cardP, q: cardQ, s: 1, v: u < 2.8 ? (u < 0.62 ? 0 : 1) : 0 };

    // Keychain assembly.
    const plates = u < 3.7 ? -1 + easeOutCubic(seg(u, 2.78, 3.3)) : seg(u, 3.72, 4.06);
    const asm: Assembly = {
      plates,
      appear: easeOutCubic(seg(u, 2.85, 3.4)),
      slide: easeInOutCubic(seg(u, 3.25, 3.72)),
      metal: easeInOutCubic(seg(u, 3.98, 4.7)),
      charm: easeOutCubic(seg(u, 4.55, 5.05)),
    };
    let yaw = -0.55 * easeInOutCubic(seg(u, 2.8, 3.3));
    yaw += spin
      ? easeInOutCubic(seg(u, 4.25, 5.85)) * (Math.PI * 2 + 0.55)
      : 0.55 * easeInOutCubic(seg(u, 4.2, 5.0));
    const tilt = -0.12 * bump(u, 2.8, 4.4);
    const floatY = Math.sin(time * 1.1) * 0.05 * seg(u, 4.7, 5.4);
    const kcP = presentRoot(V(0, floatY, 0), 1);
    const kc: KPose = {
      p: u < 2.8 ? camP.clone().add(V(0.2, 0.1, 1.1).applyQuaternion(camQ)) : kcP,
      q: Q(tilt, yaw, 0),
      s: u < 2.8 ? 0.0001 : 1,
      v: u < 2.8 ? 0 : 1,
      asm,
      hang: seg(u, 4.9, 5.4),
    };
    // Where the "camera" looks inside product space.
    const vt = V(0, -1.35, 0).lerp(V(0, 0, 0), easeInOutCubic(seg(u, 1.9, 2.9)));
    const exploded = 1 - seg(u, 4.1, 5.0);
    return { cam, card, kc, vt, exploded };
  }

  private fanSlots(): { vc: THREE.Vector3; yaw: number }[] {
    const { aspect } = extents(20);
    if (aspect >= 1) {
      const order = [0, -1, 1, -2, 2];
      return order.map((k) => ({ vc: V(k * 2.25, -Math.abs(k) * 0.18, -Math.abs(k) * 0.45), yaw: -k * 0.18 }));
    }
    return [
      { vc: V(0, 0.15, 0.4), yaw: 0 },
      { vc: V(-1.75, 1.9, -0.4), yaw: 0.2 },
      { vc: V(1.75, 1.9, -0.4), yaw: -0.2 },
      { vc: V(-1.75, -1.9, -0.4), yaw: 0.2 },
      { vc: V(1.75, -1.9, -0.4), yaw: -0.2 },
    ];
  }

  // ----- INTRO -----
  intro(t: number, time: number, reduced: boolean): Frame {
    if (t >= 8.1) {
      const k = lerp(0.82, 1, easeInOutCubic(seg(t, 8.1, 9.4)));
      const f = this.orbitFrame(k, 0, time, reduced);
      return f;
    }
    const L = this.orbitLayout();
    const f = emptyFrame(12);
    const ps = this.productSeq(Math.min(t, 5.9), true, time);
    f.cam = ps.cam;
    f.card = ps.card;
    f.kc[0] = ps.kc;
    const aspect = layout.vw / Math.max(1, layout.vh);
    const dPrint = fitD(4.8, 4.2, 0.66);
    const dAsm = lerp(fitD(6.0, 3.8, 0.74), fitD(3.3, 2.0, 0.66), 1 - ps.exploded);
    let D = lerp(dPrint, dAsm, easeInOutCubic(seg(t, 1.9, 3.0)));
    // Exploded metal parts float above — lift the framing while they do.
    const vt = ps.vt.clone().add(V(0, 0.7 * ps.exploded * seg(t, 2.6, 3.0), 0));

    // Duplication: four copies emerge from behind the original and fan out.
    const slots = this.fanSlots();
    const fanH = aspect >= 1 ? 3.6 : 7.4;
    const fanW = aspect >= 1 ? 4 * 2.25 + 1.8 : 5.4;
    const dFan = fitD(fanH, fanW, 0.82);
    const d = easeInOutCubic(seg(t, 5.9, 6.9));
    D = lerp(D, dFan, d);
    const startRoot = f.kc[0].p.clone();
    const fanPose = (i: number): KPose => ({
      p: presentRoot(slots[i].vc, 1),
      q: Q(0, slots[i].yaw, 0),
      s: 1,
      v: 1,
      asm: { ...ASSEMBLED },
      hang: 1,
    });
    if (t >= 5.9) {
      for (let i = 0; i < 5; i++) {
        const di = easeInOutCubic(seg(t, 5.92 + i * 0.05, 6.8 + i * 0.05));
        const start: KPose = {
          p: startRoot.clone().add(V(0, 0, i === 0 ? 0 : -0.32)),
          q: i === 0 ? f.kc[0].q : Q(0, Math.PI * 2, 0),
          s: i === 0 ? 1 : 0.92,
          v: 1,
          asm: { ...ASSEMBLED },
          hang: 1,
        };
        const kp = lerpK(start, fanPose(i), di);
        kp.p.z -= Math.sin(di * Math.PI) * (i === 0 ? 0 : 0.7);
        f.kc[i] = kp;
      }
    }

    // Attachment: objects arrive, each keychain clips onto its hanging point.
    if (t >= 6.6) {
      const kCompact = 0.82;
      for (let i = 0; i < 5; i++) {
        const oa = seg(t, 6.7 + i * 0.07, 7.45 + i * 0.07);
        const op = this.orbitObjPose(i, kCompact, 0, time, reduced);
        const grow = Math.max(0.0001, easeOutBack(oa, 1.4));
        const opAnim: Pose = {
          p: op.p.clone().add(V(0, (1 - easeOutCubic(oa)) * -0.8, 0)),
          q: op.q.clone().multiply(Q(0, (1 - easeOutCubic(oa)) * 1.6, 0)),
          s: op.s * grow,
          v: oa > 0 ? 1 : 0,
        };
        f.obj[i] = opAnim;
        const fi = easeInOutCubic(seg(t, 7.0 + i * 0.09, 7.95 + i * 0.09));
        if (fi > 0) {
          const target = this.attached(op, i);
          const kp = lerpK(fanPose(i), target, fi);
          kp.p.y += Math.sin(fi * Math.PI) * 0.9;
          f.kc[i] = kp;
        }
      }
      const toOrbit = easeInOutCubic(seg(t, 6.9, 8.1));
      D = lerp(D, L.D, toOrbit);
      vt.lerp(V(0, 0, 0), toOrbit);
      f.shadow = { y: this.orbitPoint(L, -Math.PI / 2, 1).y - 2.4, v: seg(t, 6.9, 7.6), scale: 40 };
    } else {
      f.shadow = { y: -2.0, v: seg(t, 2.6, 3.4) * 0.8, scale: 12 };
      if (t < 2.6) f.shadow = { y: -3.4, v: 1 - seg(t, 2.1, 2.6), scale: 12 };
    }
    const yUp = lerp(0.4, 1.6, seg(t, 6.6, 8.1));
    f.view.pos.set(vt.x, vt.y + yUp, D);
    f.view.target.copy(vt);
    f.pol = this.storyPolaroids(0, time).map((p) => ({ ...p, v: 0, s: 0.0001 }));
    return f;
  }

  orbit(orbitTime: number, time: number, reduced: boolean): Frame {
    const w = reduced ? 0 : 0.07;
    const tt = Math.max(0, orbitTime);
    const angle = (w * tt * tt) / (tt + 3);
    return this.orbitFrame(1, angle, time, reduced);
  }

  // ----- STORY -----
  private storyFocus() {
    const D = 14;
    const { halfH, halfW } = extents(D);
    const mobile = layout.mobile;
    const ks = mobile ? Math.min(0.95, (halfW * 2 * 0.42) / 1.6, (halfH * 0.9) / KEY_LENGTH) : Math.min(1.25, (halfH * 1.15) / KEY_LENGTH);
    const vc = mobile ? V(0, halfH * 0.36, 0) : V(halfW * 0.4, 0.05, 0);
    return { D, halfH, halfW, ks, vc, mobile };
  }

  private storyPolaroids(p: number, time: number): Pose[] {
    const { halfH, halfW, ks, vc, mobile } = this.storyFocus();
    const out: Pose[] = [];
    const ringR = 2.35 * ks;
    for (let i = 0; i < N_POL; i++) {
      const sc = this.scatter[i];
      // Keep the scattered prints out of the text column (left on desktop,
      // bottom on mobile) so the copy always stays readable.
      const sx = mobile ? sc.p.x * halfW * 1.1 : lerp(-halfW * 0.05, halfW * 1.05, (sc.p.x + 1) / 2);
      const sy = mobile ? lerp(-halfH * 0.05, halfH * 1.0, (sc.p.y + 1) / 2) : sc.p.y * halfH * 1.0;
      const scP = V(sx, sy, sc.p.z);
      const scQ = new THREE.Quaternion().setFromEuler(sc.r);
      const phi = (i / N_POL) * Math.PI * 2 + time * 0.05 + 0.3;
      const ringP = vc
        .clone()
        .add(V(Math.cos(phi) * ringR * (mobile ? 1.0 : 0.82), Math.sin(phi) * ringR * 1.0, -1.1 - 0.5 * Math.sin(phi)));
      const ringQ = Q(0, -Math.cos(phi) * 0.25, Math.cos(phi + 1.2) * 0.14);
      const e = easeInOutCubic(seg(p, 0.12 + i * 0.035, 0.62 + i * 0.035));
      const drift = V(Math.sin(time * 0.3 + i) * 0.08, Math.cos(time * 0.25 + i * 2) * 0.08, 0);
      out.push({
        p: scP.lerp(ringP, e).add(drift),
        q: scQ.slerp(ringQ, e),
        s: lerp(0.78, 0.56 * ks, e),
        v: 1,
      });
    }
    return out;
  }

  story(p: number, time: number, reduced: boolean): Frame {
    const { D, ks, vc } = this.storyFocus();
    const f = emptyFrame(D);
    f.view.pos.set(0, 0.4, D);
    const yaw = -0.35 + 0.55 * p + (reduced ? 0 : Math.sin(time * 0.5) * 0.06);
    f.kc[0] = { p: presentRoot(vc, ks), q: Q(0, yaw, 0), s: ks, v: 1, asm: { ...ASSEMBLED }, hang: 1 };
    // Other objects drift out and away.
    for (let i = 1; i < 5; i++) {
      const op = this.orbitObjPose(i, 1.9, 0.3, time, reduced);
      op.p.z -= 7;
      op.s *= 0.6;
      op.v = 0;
      f.obj[i] = op;
      f.kc[i] = this.attached(op, i);
    }
    const st = this.orbitObjPose(0, 1.6, 0.3, time, reduced);
    st.p.z -= 6;
    st.v = 0;
    st.s *= 0.5;
    f.obj[0] = st;
    f.pol = this.storyPolaroids(p, time);
    f.shadow = { y: -4.5, v: 0, scale: 20 };
    return f;
  }

  // ----- HOW IT WORKS -----
  private howBase() {
    const D = 14;
    const { halfH, halfW } = extents(D);
    const mobile = layout.mobile;
    const sc = mobile
      ? Math.min((2 * halfH * 0.42) / 4.8, (2 * halfW * 0.78) / 3.8)
      : Math.min(1.15, (2 * halfH * 0.66) / 4.8, (2 * halfW * 0.4) / 3.8);
    const base = mobile ? V(0, halfH * 0.36, 0) : V(halfW * 0.3, -0.1, 0);
    return { D, halfH, halfW, sc, base };
  }

  how(p: number, time: number, reduced: boolean): Frame {
    const { D, halfW, sc, base } = this.howBase();
    const f = emptyFrame(D);
    f.view.pos.set(0, 0.4, D);
    let u: number;
    if (p < 0.24) u = 0.95 * smooth(seg(p, 0, 0.22));
    else if (p < 0.47) u = lerp(0.95, 2.0, seg(p, 0.25, 0.46));
    else if (p < 0.53) u = lerp(2.0, 2.86, seg(p, 0.47, 0.53));
    else u = lerp(2.86, 5.0, seg(p, 0.53, 0.74));
    const ps = this.productSeq(u, false, time);
    const tf = (v: THREE.Vector3) => v.clone().sub(ps.vt).multiplyScalar(sc).add(base);
    f.cam = { ...ps.cam, p: tf(ps.cam.p), s: ps.cam.s * sc };
    f.card = { ...ps.card, p: tf(ps.card.p), s: sc };
    const kcPresent: KPose = { ...ps.kc, p: tf(ps.kc.p), s: Math.max(0.0001, ps.kc.s * sc) };
    // Stage 04 — carried on a backpack.
    const e = easeOutCubic(seg(p, 0.74, 0.88));
    const bpS = sc * 0.62;
    const bpTarget = base.clone().add(V(-0.35 * sc, -0.5 * sc, -0.6));
    const bp: Pose = {
      p: bpTarget.clone().add(V((1 - e) * (halfW * 0.9), (1 - e) * -0.8, (1 - e) * -2)),
      q: Q(0.05, this.meta[1].baseYaw + 0.25 + (1 - e) * -1.5 + (reduced ? 0 : Math.sin(time * 0.4) * 0.08), 0),
      s: bpS * Math.max(0.0001, e),
      v: e > 0 ? 1 : 0,
    };
    f.obj[1] = bp;
    const c4 = easeInOutCubic(seg(p, 0.8, 0.93));
    if (c4 > 0) {
      const att = this.attached(bp, 1);
      const kp = lerpK(kcPresent, att, c4);
      kp.p.y += Math.sin(c4 * Math.PI) * 0.6;
      f.kc[0] = kp;
    } else f.kc[0] = kcPresent;
    // Polaroids fly away from the story ring.
    f.pol = this.storyPolaroids(1, time).map((pp, i) => ({
      ...pp,
      p: pp.p.clone().add(V(Math.cos(i) * 6, Math.sin(i * 1.3) * 5, -6)),
      v: 0,
      s: 0.0001,
    }));
    f.shadow = { y: base.y - 2.9 * sc, v: 0.7, scale: 16 };
    return f;
  }

  // ----- EVERYWHERE YOU GO -----
  life(p: number, time: number, reduced: boolean): Frame {
    const D = 14;
    const { halfH, halfW } = extents(D);
    const mobile = layout.mobile;
    const f = emptyFrame(D);
    f.view.pos.set(0, 0.6, D);
    const base = mobile ? V(0, halfH * 0.3, 0) : V(halfW * 0.27, -0.2, 0);
    const size = mobile ? Math.min(halfH * 0.62, halfW * 0.78) : Math.min(halfH * 0.78, halfW * 0.36);
    const objs = [1, 2, 3, 4];
    const fin = easeInOutCubic(seg(p, 0.8, 0.95));
    const grid = mobile
      ? [V(-0.5, 0.5, 0), V(0.5, 0.5, 0), V(-0.5, -0.5, 0), V(0.5, -0.5, 0)]
      : [V(-0.55, 0.45, 0), V(0.55, 0.5, -0.4), V(-0.5, -0.55, -0.3), V(0.6, -0.45, 0)];
    objs.forEach((oi, k) => {
      const m = this.meta[oi];
      const s = (size / m.radius) * 1.0;
      const c = 0.11 + k * 0.2;
      const q = (p - (c - 0.15)) / 0.3;
      const inE = easeOutCubic(seg(q, 0, 0.36));
      const outE = easeInCubic(seg(q, 0.66, 1));
      const sway = reduced ? 0 : Math.sin(time * 0.6 + k) * 0.05;
      const pos = base
        .clone()
        .add(V((1 - inE) * halfW * 1.1 - outE * halfW * 1.25, (1 - inE) * -0.6 + outE * 0.4 + sway, (1 - inE) * -4 - outE * 3.5));
      pos.y -= m.centerY * s;
      const yaw = m.baseYaw + (1 - inE) * -1.7 + outE * 1.7 + (q - 0.5) * 0.45;
      const sceneV = q > 0 && q < 1 ? 1 : 0;
      const scene: Pose = { p: pos, q: Q(0.04, yaw, 0), s, v: sceneV };
      const gs = s * 0.48;
      const gp = base.clone().add(grid[k].clone().multiplyScalar(size * 1.05));
      gp.y -= m.centerY * gs;
      const gridPose: Pose = {
        p: gp.add(V(0, reduced ? 0 : Math.sin(time * 0.7 + k * 2) * 0.06, 0)),
        q: Q(0.05, m.baseYaw + Math.sin(time * 0.3 + k) * 0.12, 0),
        s: gs,
        v: 1,
      };
      const pose = fin > 0 ? lerpPose({ ...scene, v: 1 }, gridPose, fin) : scene;
      if (fin > 0 && sceneV === 0 && fin < 1) pose.s = lerp(0.0001, gs, fin);
      f.obj[oi] = pose;
      f.kc[oi] = this.attached(pose, oi);
    });
    f.shadow = { y: base.y - size * 1.1, v: 0.8, scale: 18 };
    return f;
  }

  // ----- FINAL CTA -----
  final(time: number, reduced: boolean): Frame {
    const D = 12;
    const { halfH, halfW } = extents(D);
    const mobile = layout.mobile;
    const f = emptyFrame(D);
    f.view.pos.set(0, 0.3, D);
    const ks = mobile ? Math.min(0.9, (halfH * 0.8) / KEY_LENGTH, (halfW * 1.1) / 1.6) : Math.min(1.35, (halfH * 1.3) / KEY_LENGTH);
    const vc = mobile ? V(0, halfH * 0.38, 0) : V(halfW * 0.33, 0, 0);
    // Slow turn that lingers on the photo side rather than spinning edge-on.
    const yaw = reduced ? -0.2 : Math.sin(time * 0.32) * 0.75 + Math.sin(time * 0.11) * 0.25;
    const bob = reduced ? 0 : Math.sin(time * 0.9) * 0.08;
    f.kc[0] = { p: presentRoot(vc.add(V(0, bob, 0)), ks), q: Q(0, yaw, 0), s: ks, v: 1, asm: { ...ASSEMBLED }, hang: 0.6 };
    f.shadow = { y: vc.y - (KEY_LENGTH / 2) * ks - 0.7, v: 0.6, scale: 10 };
    return f;
  }

  // ----- scroll timeline -----
  compute(inp: DirectorInput): { frame: Frame; empty: boolean } {
    const { introT, introDone, time, reduced } = inp;
    const S = layout.sections;
    const vh = layout.vh;
    const y = inp.scrollY;

    let hero: Frame;
    if (!introDone) hero = this.intro(Math.min(introT, INTRO_DURATION), time, reduced);
    else hero = this.orbit(inp.orbitTime, time, reduced);
    if (!introDone || !S.story || !S.how) return { frame: hero, empty: false };

    const story = S.story;
    const how = S.how;
    const storyEnd = story.top + story.h - vh;
    if (y < story.top) {
      const w = easeInOutCubic(clamp(y / Math.max(1, story.top)));
      return { frame: w <= 0 ? hero : blend(hero, this.story(0, time, reduced), w), empty: false };
    }
    if (y <= storyEnd) return { frame: this.story(clamp((y - story.top) / Math.max(1, story.h - vh)), time, reduced), empty: false };
    if (y < how.top) {
      const w = easeInOutCubic(clamp((y - storyEnd) / Math.max(1, how.top - storyEnd)));
      return { frame: blend(this.story(1, time, reduced), this.how(0, time, reduced), w), empty: false };
    }
    const howEnd = how.top + how.h - vh;
    if (y <= howEnd) return { frame: this.how(clamp((y - how.top) / Math.max(1, how.h - vh)), time, reduced), empty: false };

    // Past "How it works": sections slide in and out with the page.
    const frames: { f: Frame; w: number }[] = [];
    const worldPerPx = (D: number) => (2 * D * TAN) / vh;
    const stickyOffset = (sec: { top: number; h: number }) => {
      // Viewport-top of the section's sticky inner (px). 0 = pinned.
      const top = sec.top - y;
      if (top > 0) return top;
      return Math.min(0, sec.top + sec.h - vh - y);
    };
    // Shift: content below the viewport top moves down (negative world y).
    const addShifted = (sec: { top: number; h: number } | undefined, make: (p: number) => Frame, D: number) => {
      if (!sec) return;
      const off = stickyOffset(sec);
      if (Math.abs(off) >= vh) return;
      const p = clamp((y - sec.top) / Math.max(1, sec.h - vh));
      frames.push({ f: shift(make(p), -off * worldPerPx(D)), w: 1 - Math.abs(off) / vh + 0.0001 });
    };
    addShifted(how, (p) => this.how(p, time, reduced), 14);
    addShifted(S.everywhere, (p) => this.life(p, time, reduced), 14);
    addShifted(S.visit, () => this.final(time, reduced), 12);
    if (!frames.length) return { frame: emptyFrame(14), empty: true };
    return { frame: merge(frames), empty: false };
  }
}
