/**
 * Shared materials and textures. Every keychain on the site uses the SAME
 * photo texture and material instances, so the visitor's photograph is
 * guaranteed to be identical everywhere and costs one GPU upload.
 */
import * as THREE from 'three';
import { cardBackCanvas, cardCanvas, usePhotoStore } from '../state/photoStore';
import { useScene, type Finish } from '../state/sceneStore';

function makeCanvasTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  return t;
}

/** Procedural fabric weave used as a bump map for bags. */
function weaveTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const on = ((x >> 2) + (y >> 2)) % 2 === 0;
      ctx.fillStyle = on ? '#9a9a9a' : '#6a6a6a';
      ctx.fillRect(x, y, 4, 4);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 10);
  return t;
}

function leatherTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},0.06)`;
    ctx.beginPath();
    ctx.arc(r() * 256, r() * 256, 1 + r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}

const FINISH_PARAMS: Record<Finish, { color: string; roughness: number }> = {
  silver: { color: '#E4E7EB', roughness: 0.2 },
  gold: { color: '#E8C178', roughness: 0.22 },
  rose: { color: '#EDB3A0', roughness: 0.22 },
  gunmetal: { color: '#5F636B', roughness: 0.28 },
};

function build() {
  if (!cardCanvas || !cardBackCanvas) throw new Error('no DOM');
  const photoTex = makeCanvasTexture(cardCanvas);
  const backTex = makeCanvasTexture(cardBackCanvas);
  const weave = weaveTexture();
  const leather = leatherTexture();

  const metal = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.2, color: '#E4E7EB', envMapIntensity: 1.25 });
  // Fixed hardware on bags/stands stays its own finish (not customised).
  const brass = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.25, color: '#D8B26A' });
  const steel = new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.28, color: '#C9CDD2' });

  const m = {
    photoTex,
    backTex,
    photo: new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.42, metalness: 0 }),
    photoBack: new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.75 }),
    paperEdge: new THREE.MeshStandardMaterial({ color: '#F3EDE1', roughness: 0.8 }),
    acrylicFace: new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.07,
      roughness: 0.02,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      ior: 1.49,
      specularIntensity: 1,
      envMapIntensity: 1.1,
      depthWrite: false,
      side: THREE.FrontSide,
    }),
    acrylicEdge: new THREE.MeshPhysicalMaterial({
      color: '#CDEDE4',
      transparent: true,
      opacity: 0.42,
      roughness: 0.06,
      metalness: 0,
      clearcoat: 1,
      envMapIntensity: 1.4,
      depthWrite: false,
    }),
    metal,
    brass,
    steel,
    enamelPink: new THREE.MeshPhysicalMaterial({ color: '#EF728F', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
    enamelButter: new THREE.MeshPhysicalMaterial({ color: '#F6D46E', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
    enamelWhite: new THREE.MeshPhysicalMaterial({ color: '#FFFBF2', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1 }),
    enamelLilac: new THREE.MeshPhysicalMaterial({ color: '#C8B5F0', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
    glassBead: new THREE.MeshPhysicalMaterial({
      color: '#8CCBEB',
      roughness: 0.04,
      metalness: 0.05,
      transparent: true,
      opacity: 0.82,
      clearcoat: 1,
      iridescence: 0.6,
      envMapIntensity: 2.4,
      flatShading: true,
    }),
    // Bag fabrics / leathers.
    fabricPink: new THREE.MeshStandardMaterial({ color: '#EC7E97', roughness: 0.88, bumpMap: weave, bumpScale: 0.6 }),
    fabricPinkDeep: new THREE.MeshStandardMaterial({ color: '#D9607D', roughness: 0.88, bumpMap: weave, bumpScale: 0.6 }),
    fabricButter: new THREE.MeshStandardMaterial({ color: '#F7E3AE', roughness: 0.9, bumpMap: weave, bumpScale: 0.6 }),
    fabricYellow: new THREE.MeshStandardMaterial({ color: '#F4D27A', roughness: 0.85, bumpMap: weave, bumpScale: 0.5 }),
    webbing: new THREE.MeshStandardMaterial({ color: '#2B2421', roughness: 0.8, bumpMap: weave, bumpScale: 0.4 }),
    leatherCream: new THREE.MeshStandardMaterial({ color: '#EBD7B5', roughness: 0.55, bumpMap: leather, bumpScale: 0.35 }),
    leatherTan: new THREE.MeshStandardMaterial({ color: '#B9825A', roughness: 0.5, bumpMap: leather, bumpScale: 0.35 }),
    zipper: new THREE.MeshStandardMaterial({ color: '#2A2522', roughness: 0.55, metalness: 0.2 }),
    plasticBlack: new THREE.MeshPhysicalMaterial({ color: '#1F1C1B', roughness: 0.35, clearcoat: 0.6 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#3A3533', roughness: 0.7 }),
    // Instant camera.
    camPink: new THREE.MeshPhysicalMaterial({ color: '#EF728F', roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
    camButter: new THREE.MeshPhysicalMaterial({ color: '#FFF0CC', roughness: 0.5, clearcoat: 0.3 }),
    camDark: new THREE.MeshStandardMaterial({ color: '#221D1A', roughness: 0.6 }),
    lensGlass: new THREE.MeshPhysicalMaterial({
      color: '#0E1520',
      roughness: 0.02,
      metalness: 0.2,
      clearcoat: 1,
      iridescence: 0.8,
      iridescenceIOR: 1.6,
      envMapIntensity: 2.5,
    }),
    flash: new THREE.MeshStandardMaterial({ color: '#F6F3EC', roughness: 0.25, emissive: '#FFF7E0', emissiveIntensity: 0 }),
    wood: new THREE.MeshStandardMaterial({ color: '#C79A6C', roughness: 0.6 }),
    ivory: new THREE.MeshPhysicalMaterial({ color: '#FBF3E2', roughness: 0.4, clearcoat: 0.4 }),
  };
  return m;
}

export type Materials = ReturnType<typeof build>;
let mats: Materials | null = null;

export function getMaterials(): Materials {
  if (mats) return mats;
  mats = build();
  const ref = mats;
  // Keep the shared photo texture in lock-step with the photo store.
  usePhotoStore.subscribe((s, prev) => {
    if (s.version !== prev.version) ref.photoTex.needsUpdate = true;
  });
  if (usePhotoStore.getState().ready) ref.photoTex.needsUpdate = true;
  ref.backTex.needsUpdate = true;
  // Metal finish is a real material change, not an image swap.
  const applyFinish = (f: Finish) => {
    const p = FINISH_PARAMS[f];
    ref.metal.color.set(p.color);
    ref.metal.roughness = p.roughness;
  };
  applyFinish(useScene.getState().finish);
  useScene.subscribe((s, prev) => {
    if (s.finish !== prev.finish) applyFinish(s.finish);
  });
  return ref;
}

/** Card / moment textures for illustrative polaroids (not personal photos). */
export function momentMaterial(canvas: HTMLCanvasElement) {
  const t = makeCanvasTexture(canvas);
  t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
}
