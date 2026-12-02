/** Reusable 2D shapes and curve helpers for procedural modelling. */
import * as THREE from 'three';

export function roundedRectPath(p: THREE.Path | THREE.Shape, w: number, h: number, r: number, x0 = 0, y0 = 0) {
  const x = x0 - w / 2;
  const y = y0 - h / 2;
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  return p;
}

export function roundedRectShape(w: number, h: number, r: number) {
  return roundedRectPath(new THREE.Shape(), w, h, r) as THREE.Shape;
}

/** Rounded rectangle with a drilled hanging tab on top (classic acrylic keychain blank). */
export function tabPlateShape(w: number, h: number, r: number, tabR: number, holeY: number, holeR: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const fillet = 0.06;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  // Into the tab with small fillets so the bevel stays clean.
  s.lineTo(tabR + fillet, y + h);
  s.quadraticCurveTo(tabR, y + h, tabR * Math.cos(0.18), y + h + tabR * Math.sin(0.18));
  s.absarc(0, y + h, tabR, 0.18, Math.PI - 0.18, false);
  s.quadraticCurveTo(-tabR, y + h, -tabR - fillet, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const hole = new THREE.Path();
  hole.absarc(0, holeY, holeR, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return s;
}

export function heartShape(size: number) {
  const s = new THREE.Shape();
  const k = size;
  s.moveTo(0, -0.5 * k);
  s.bezierCurveTo(-0.15 * k, -0.35 * k, -0.62 * k, -0.08 * k, -0.55 * k, 0.22 * k);
  s.bezierCurveTo(-0.48 * k, 0.5 * k, -0.12 * k, 0.55 * k, 0, 0.3 * k);
  s.bezierCurveTo(0.12 * k, 0.55 * k, 0.48 * k, 0.5 * k, 0.55 * k, 0.22 * k);
  s.bezierCurveTo(0.62 * k, -0.08 * k, 0.15 * k, -0.35 * k, 0, -0.5 * k);
  return s;
}

export function starShape(outer: number, inner: number, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i <= points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  return s;
}

export function flowerShape(r: number, petals = 8) {
  const s = new THREE.Shape();
  const n = 240;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (0.62 + 0.38 * Math.pow(Math.abs(Math.cos((a * petals) / 2)), 0.7));
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  return s;
}

export function bowShape(w: number) {
  const s = new THREE.Shape();
  const k = w / 2;
  s.moveTo(0, 0.08 * k);
  s.bezierCurveTo(-0.3 * k, 0.55 * k, -1.0 * k, 0.6 * k, -0.95 * k, 0.05 * k);
  s.bezierCurveTo(-0.92 * k, -0.35 * k, -0.45 * k, -0.25 * k, -0.18 * k, -0.08 * k);
  // Left tail.
  s.bezierCurveTo(-0.35 * k, -0.45 * k, -0.5 * k, -0.75 * k, -0.42 * k, -0.85 * k);
  s.lineTo(-0.22 * k, -0.72 * k);
  s.bezierCurveTo(-0.12 * k, -0.5 * k, -0.06 * k, -0.25 * k, 0, -0.12 * k);
  // Right tail.
  s.bezierCurveTo(0.06 * k, -0.25 * k, 0.12 * k, -0.5 * k, 0.22 * k, -0.72 * k);
  s.lineTo(0.42 * k, -0.85 * k);
  s.bezierCurveTo(0.5 * k, -0.75 * k, 0.35 * k, -0.45 * k, 0.18 * k, -0.08 * k);
  s.bezierCurveTo(0.45 * k, -0.25 * k, 0.92 * k, -0.35 * k, 0.95 * k, 0.05 * k);
  s.bezierCurveTo(1.0 * k, 0.6 * k, 0.3 * k, 0.55 * k, 0, 0.08 * k);
  return s;
}

export function crescentShape(r: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, Math.PI * 0.32, Math.PI * 1.68, false);
  // Inner arc back (offset circle).
  const ir = r * 0.82;
  const ox = r * 0.42;
  const a0 = Math.PI * 1.68;
  const p0x = Math.cos(a0) * r;
  const p0y = Math.sin(a0) * r;
  const b0 = Math.atan2(p0y, p0x - ox);
  const p1x = Math.cos(Math.PI * 0.32) * r;
  const p1y = Math.sin(Math.PI * 0.32) * r;
  const b1 = Math.atan2(p1y, p1x - ox);
  s.absarc(ox, 0, ir, b0, b1, true);
  return s;
}

/** Helix curve for a two-turn split ring. */
export class SplitRingCurve extends THREE.Curve<THREE.Vector3> {
  constructor(private r: number, private turns: number, private sep: number, private phase: number) {
    super();
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    const a = this.phase + t * this.turns * Math.PI * 2;
    return target.set(Math.cos(a) * this.r, Math.sin(a) * this.r, -this.sep / 2 + this.sep * t);
  }
}
