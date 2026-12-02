/**
 * The persistent, full-screen 3D stage that the whole page scrolls over.
 * One WebGL context, mounted once; every actor is created once and re-posed
 * each frame by the Director.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { Studio } from './Studio';
import { KeychainRig, makePrintCard, printGeometry } from './keychain';
import { InstantCameraRig } from './instantCamera';
import { buildObject } from './objects';
import { buildCharm } from './charms';
import { Director, FOV, N_POL, OBJ_ORDER, type Pose } from './director';
import { getMaterials, momentMaterial } from './materials';
import { useIntro } from '../state/introStore';
import { isDone } from '../state/introMachine';
import { useScene } from '../state/sceneStore';
import { getMomentCards } from '../lib/moments';
import { cardCanvas } from '../state/photoStore';
import { damp } from '../lib/anim';
import { prefersReducedMotion } from '../lib/env';

function applyPose(o: THREE.Object3D, pose: Pose) {
  const visible = pose.v > 0.01 && pose.s > 0.002;
  o.visible = visible;
  if (!visible) return;
  o.position.copy(pose.p);
  o.quaternion.copy(pose.q);
  o.scale.setScalar(pose.s);
}

function Scene({ onEmpty, active, empty }: { onEmpty: (empty: boolean) => void; active: boolean; empty: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const setFrameloop = useThree((s) => s.setFrameloop);
  const invalidate = useThree((s) => s.invalidate);

  // Only animate while something is on screen; otherwise wake up on scroll.
  useEffect(() => {
    setFrameloop(active && !empty ? 'always' : 'demand');
    invalidate();
  }, [active, empty, setFrameloop, invalidate]);
  useEffect(() => {
    const wake = () => invalidate();
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    return () => {
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
    };
  }, [invalidate]);

  const actors = useMemo(() => {
    getMaterials();
    const charm = useScene.getState().charm;
    const kcs = Array.from({ length: 5 }, () => new KeychainRig({ charm }));
    const objs = OBJ_ORDER.map((k) => buildObject(k));
    const cam = new InstantCameraRig();
    const card = makePrintCard();
    const polMats = new THREE.MeshStandardMaterial({ color: '#F6F0E4', roughness: 0.8 });
    const pols = Array.from({ length: N_POL }, () => {
      const m = new THREE.Mesh(printGeometry(), [polMats, polMats, polMats, polMats, polMats, getMaterials().photoBack]);
      m.visible = false;
      m.frustumCulled = false;
      return m;
    });
    const root = new THREE.Group();
    root.add(cam.root, card, ...kcs.map((k) => k.root), ...objs.map((o) => o.root), ...pols);
    const director = new Director(objs.map((o) => ({ anchor: o.anchor, radius: o.radius, centerY: o.centerY, baseYaw: o.baseYaw })));
    return { kcs, objs, cam, card, pols, root, director, polMats };
  }, []);

  // Compile every shader up front (in parallel where the GPU driver allows)
  // while the visitor is still in the booth, so the cinematic never stalls.
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    let alive = true;
    const extra = new THREE.Group();
    (['heart', 'star', 'daisy', 'bow', 'moon', 'bead'] as const).forEach((c, i) => {
      const g = buildCharm(c);
      g.position.set(i, 0, -5);
      extra.add(g);
    });
    scene.add(extra);
    const hidden: THREE.Object3D[] = [];
    actors.root.traverse((o) => {
      if (!o.visible) {
        hidden.push(o);
        o.visible = true;
      }
      if (o === actors.root || o.parent === actors.root) o.scale.setScalar(1);
    });
    const done = () => {
      for (const o of hidden) o.visible = false;
      scene.remove(extra);
      if (alive) useIntro.setState({ stageReady: true });
    };
    const timeout = new Promise((r) => setTimeout(r, 8000));
    Promise.race([gl.compileAsync(scene, camera), timeout])
      .catch(() => undefined)
      .then(() => {
        // One real (offscreen-equivalent) render uploads textures/buffers too.
        try {
          gl.render(scene, camera);
        } catch {
          /* ignore */
        }
        done();
      });
    return () => {
      alive = false;
      scene.remove(extra);
    };
  }, [actors, gl, scene, camera]);

  // Read-only QA hook: proves every keychain shares one photo material/texture.
  useEffect(() => {
    const w = window as unknown as { __mbStageInfo?: () => object };
    w.__mbStageInfo = () => {
      const mats = actors.kcs.map((k) => k.photoMaterial());
      const tex = mats.map((m) => (m as THREE.MeshStandardMaterial).map?.uuid);
      const metal = getMaterials().metal.color.getHexString();
      return {
        keychains: actors.kcs.length,
        uniquePhotoMaterials: new Set(mats.map((m) => m.uuid)).size,
        uniquePhotoTextures: new Set(tex).size,
        printCardSharesTexture: ((actors.card.material as THREE.Material[])[4] as THREE.MeshStandardMaterial).map?.uuid === tex[0],
        textureImageIsCardCanvas: getMaterials().photoTex.image === cardCanvas,
        charms: actors.kcs.map((k) => k.charmType),
        metal,
        visibleKeychains: actors.kcs.filter((k) => k.root.visible).length,
        visibleObjects: actors.objs.filter((o) => o.root.visible).length,
      };
    };
    return () => {
      delete w.__mbStageInfo;
    };
  }, [actors]);

  // Illustrated prints for the floating polaroids.
  useEffect(() => {
    let alive = true;
    const created: THREE.Material[] = [];
    getMomentCards().then((cards) => {
      if (!alive) return;
      actors.pols.forEach((m, i) => {
        const mat = momentMaterial(cards[i % cards.length].canvas);
        created.push(mat);
        const mats = m.material as THREE.Material[];
        mats[4] = mat;
      });
    });
    return () => {
      alive = false;
      for (const m of created) {
        (m as THREE.MeshStandardMaterial).map?.dispose();
        m.dispose();
      }
    };
  }, [actors]);

  // Charm choice from the customiser applies to every keychain.
  useEffect(
    () =>
      useScene.subscribe((s, prev) => {
        if (s.charm !== prev.charm) actors.kcs.forEach((k) => k.setCharm(s.charm, false));
      }),
    [actors],
  );

  const st = useRef({
    scroll: typeof window !== 'undefined' ? window.scrollY : 0,
    mx: 0,
    my: 0,
    tmx: 0,
    tmy: 0,
    empty: false,
    wasVisible: [false, false, false, false, false],
    reduced: prefersReducedMotion(),
  });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      st.current.tmx = (e.clientX / window.innerWidth) * 2 - 1;
      st.current.tmy = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onRm = () => (st.current.reduced = prefersReducedMotion());
    window.addEventListener('pointermove', onMove, { passive: true });
    mq.addEventListener?.('change', onRm);
    return () => {
      window.removeEventListener('pointermove', onMove);
      mq.removeEventListener?.('change', onRm);
    };
  }, []);

  const errored = useRef(false);
  useFrame((state, dtRaw) => {
    try {
      tick(state, dtRaw);
    } catch (err) {
      // Never let one bad frame freeze the stage.
      if (!errored.current) {
        errored.current = true;
        console.error('[stage] frame error', err);
      }
    }
  });

  function tick(state: { clock: THREE.Clock }, dtRaw: number) {
    const dt = Math.min(dtRaw, 1 / 20);
    const s = st.current;
    const intro = useIntro.getState();
    const done = isDone(intro.state);
    const target = window.scrollY;
    // Light smoothing so very fast scroll jumps stay graceful.
    s.scroll = s.empty || Math.abs(target - s.scroll) > window.innerHeight * 3 ? target : damp(s.scroll, target, 14, dt);
    s.mx = damp(s.mx, s.tmx, 3, dt);
    s.my = damp(s.my, s.tmy, 3, dt);
    const time = state.clock.elapsedTime;
    const now = performance.now() / 1000;
    const { frame, empty } = actors.director.compute({
      introT: intro.t,
      introDone: done,
      orbitTime: intro.orbitStart ? now - intro.orbitStart : 0,
      time,
      scrollY: s.scroll,
      reduced: s.reduced,
    });
    if (empty !== s.empty) {
      s.empty = empty;
      onEmpty(empty);
    }
    if (empty) return;

    // Camera with gentle cursor parallax.
    const par = s.reduced ? 0 : 0.35;
    camera.position.copy(frame.view.pos).add(new THREE.Vector3(s.mx * par, -s.my * par * 0.6, 0));
    camera.lookAt(frame.view.target.x + s.mx * par * 0.25, frame.view.target.y - s.my * par * 0.15, frame.view.target.z);

    applyPose(actors.cam.root, frame.cam);
    actors.cam.set(frame.cam.flash, frame.cam.press, s.reduced ? 0 : frame.cam.shake, time);
    applyPose(actors.card, frame.card);
    frame.obj.forEach((p, i) => applyPose(actors.objs[i].root, p));
    frame.pol.forEach((p, i) => applyPose(actors.pols[i], p));
    actors.root.updateMatrixWorld();
    frame.kc.forEach((p, i) => {
      const rig = actors.kcs[i];
      applyPose(rig.root, p);
      const vis = rig.root.visible;
      if (vis && !s.wasVisible[i]) rig.resetMotion();
      s.wasVisible[i] = vis;
      if (!vis) return;
      rig.assembly = p.asm;
      rig.hang = p.hang;
      rig.root.updateMatrixWorld();
      rig.update(dt, s.reduced);
    });
    shadowRef.current &&
      ((shadowRef.current.position.y = frame.shadow.y),
      (shadowRef.current.visible = frame.shadow.v > 0.05),
      shadowRef.current.scale.setScalar(frame.shadow.scale / 30));
  }

  const shadowRef = useRef<THREE.Group>(null);
  return (
    <>
      <primitive object={actors.root} />
      <Studio />
      <ContactShadows ref={shadowRef} position={[0, -6, 0]} scale={30} resolution={512} blur={2.6} far={9} opacity={0.32} color="#5a3a30" frames={Infinity} />
    </>
  );
}

function ResizeCamera() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useEffect(() => {
    camera.fov = FOV;
    camera.near = 0.1;
    camera.far = 120;
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
}

export default function Stage({ onFail }: { onFail: () => void }) {
  const [empty, setEmpty] = useState(false);
  const [dpr, setDpr] = useState<number>(() => Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.6 : 1.75));
  const state = useIntro((s) => s.state);
  // The stage fades in once the cinematic starts (the booth UI covers it before).
  const shown = !['initializing', 'welcome', 'awaitingPermission', 'cameraReady', 'countdown', 'capturing', 'photoReady', 'cameraUnavailable'].includes(state) || useIntro.getState().mode === 'retake';
  return (
    <div className={`stage ${shown && !empty ? 'is-on' : ''}`} aria-hidden="true" data-testid="stage">
      <Canvas
        dpr={dpr}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}
        camera={{ fov: FOV, position: [0, 0, 20], near: 0.1, far: 120 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.02;
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.setClearColor(0x000000, 0);
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            onFail();
          });
        }}
      >
        <ResizeCamera />
        <PerformanceMonitor
          onDecline={() => setDpr((d) => Math.max(1, d - 0.25))}
          onIncline={() => setDpr((d) => Math.min(window.devicePixelRatio || 1, 1.75, d + 0.25))}
        />
        <Scene onEmpty={setEmpty} active={shown} empty={empty} />
      </Canvas>
    </div>
  );
}
