/** Retro instant camera that prints the visitor's photograph from its top slot. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { getMaterials } from './materials';
import { roundedRectShape } from './shapes';
import { loadLogo } from '../lib/photoCanvas';

export const CAM_TOP = 1.3;
/** Where the print exits (camera space). */
export const SLOT = new THREE.Vector3(0, CAM_TOP, 0.05);

export class InstantCameraRig {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private flashMat: THREE.MeshStandardMaterial;
  private shutter: THREE.Mesh;

  constructor() {
    const m = getMaterials();
    this.flashMat = m.flash;
    this.root.add(this.body);

    const shell = new THREE.Mesh(new RoundedBoxGeometry(3.6, 2.6, 1.6, 8, 0.36), m.camPink);
    this.body.add(shell);
    // Buttercream face plate.
    const faceGeo = new THREE.ExtrudeGeometry(roundedRectShape(3.25, 2.25, 0.3), {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3,
      curveSegments: 16,
    });
    const face = new THREE.Mesh(faceGeo, m.camButter);
    face.position.z = 0.78;
    this.body.add(face);
    // Retro stripes.
    const stripeMats = [m.camPink, m.camDark, m.enamelButter];
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.07, 0.04, 2, 0.02), stripeMats[i]);
      s.position.set(0, -0.78 - i * 0.12, 0.86);
      this.body.add(s);
    }
    // Lens.
    const lens = new THREE.Group();
    lens.position.set(0.2, 0.05, 0.82);
    const ringGeo = new THREE.CylinderGeometry(0.82, 0.86, 0.22, 64);
    ringGeo.rotateX(Math.PI / 2);
    const outer = new THREE.Mesh(ringGeo, m.camButter);
    outer.position.z = 0.1;
    const barrelGeo = new THREE.CylinderGeometry(0.66, 0.7, 0.36, 64);
    barrelGeo.rotateX(Math.PI / 2);
    const barrel = new THREE.Mesh(barrelGeo, m.camDark);
    barrel.position.z = 0.22;
    const trimGeo = new THREE.TorusGeometry(0.66, 0.035, 10, 64);
    const trim = new THREE.Mesh(trimGeo, m.steel);
    trim.position.z = 0.4;
    const glassGeo = new THREE.SphereGeometry(0.52, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    glassGeo.rotateX(Math.PI / 2);
    glassGeo.scale(1, 1, 0.35);
    const glass = new THREE.Mesh(glassGeo, m.lensGlass);
    glass.position.z = 0.36;
    lens.add(outer, barrel, trim, glass);
    this.body.add(lens);
    // Flash window.
    const flash = new THREE.Mesh(new RoundedBoxGeometry(0.85, 0.42, 0.08, 3, 0.07), this.flashMat);
    flash.position.set(-1.15, 0.72, 0.84);
    const flashFrame = new THREE.Mesh(new RoundedBoxGeometry(0.97, 0.54, 0.05, 3, 0.1), m.camDark);
    flashFrame.position.set(-1.15, 0.72, 0.81);
    this.body.add(flashFrame, flash);
    // Viewfinder.
    const vf = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.32, 0.1, 3, 0.06), m.camDark);
    vf.position.set(1.28, 0.78, 0.83);
    const vfGlass = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.2, 0.04, 2, 0.04), m.lensGlass);
    vfGlass.position.set(1.28, 0.78, 0.885);
    this.body.add(vf, vfGlass);
    // Shutter button.
    const shGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.14, 32);
    this.shutter = new THREE.Mesh(shGeo, m.enamelPink);
    this.shutter.position.set(1.15, CAM_TOP + 0.05, 0.25);
    const shBase = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 32), m.steel);
    shBase.position.set(1.15, CAM_TOP - 0.01, 0.25);
    this.body.add(shBase, this.shutter);
    // Print slot.
    const slot = new THREE.Mesh(new RoundedBoxGeometry(1.55, 0.06, 0.12, 2, 0.025), m.camDark);
    slot.position.set(0, CAM_TOP - 0.01, SLOT.z);
    this.body.add(slot);
    // Strap lugs.
    for (const x of [-1.84, 1.84]) {
      const lug = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 20), m.steel);
      lug.position.set(x, 0.8, 0);
      lug.rotation.y = Math.PI / 2;
      this.body.add(lug);
    }
    // Brand badge with the real logo.
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 440;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.67),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6 }),
    );
    badge.position.set(-1.12, -0.18, 0.87);
    this.body.add(badge);
    loadLogo()
      .then((img) => {
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0, 512, (img.height / img.width) * 512);
        tex.needsUpdate = true;
      })
      .catch(() => undefined);

    this.root.traverse((o) => (o.frustumCulled = false));
  }

  /** flash 0..1 (soft pulse), press 0..1 (shutter travel), shake amplitude. */
  set(flash: number, press: number, shake: number, time: number) {
    this.flashMat.emissiveIntensity = flash * 2.2;
    this.shutter.position.y = CAM_TOP + 0.05 - press * 0.06;
    this.body.position.set(Math.sin(time * 61) * shake * 0.012, Math.sin(time * 47) * shake * 0.01, 0);
    this.body.rotation.z = Math.sin(time * 53) * shake * 0.004;
  }
}
