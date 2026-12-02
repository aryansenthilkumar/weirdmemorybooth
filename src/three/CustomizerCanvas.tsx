/** The interactive keychain studio: drag-to-spin, live charm/material swaps. */
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { Studio } from './Studio';
import { KeychainRig, KEY_LENGTH } from './keychain';
import { useScene } from '../state/sceneStore';
import { damp } from '../lib/anim';
import { prefersReducedMotion } from '../lib/env';
import { loadLogo } from '../lib/photoCanvas';
import type { CustomizerApi } from '../components/sections/Customize';

interface Props {
  apiRef: RefObject<CustomizerApi | null>;
  side: 'front' | 'back';
  onSideChange: (s: 'front' | 'back') => void;
}

interface Spin {
  yaw: number;
  pitch: number;
  vel: number;
  dragging: boolean;
  target: number | null;
}

function Product({ spin, onSide }: { spin: RefObject<Spin>; onSide: (s: 'front' | 'back') => void }) {
  // Rig + pivot are created together so Strict Mode's double memo is harmless.
  const { rig, pivot } = useMemo(() => {
    const r = new KeychainRig({ charm: useScene.getState().charm });
    const g = new THREE.Group();
    r.root.position.set(0, KEY_LENGTH / 2 + 0.05, 0);
    g.add(r.root);
    return { rig: r, pivot: g };
  }, []);
  const lastSide = useRef<'front' | 'back'>('front');
  const reduced = useRef(prefersReducedMotion());

  useEffect(
    () =>
      useScene.subscribe((s, prev) => {
        if (s.charm !== prev.charm) rig.setCharm(s.charm, !reduced.current);
        if (s.finish !== prev.finish) rig.nudge(0.6);
      }),
    [rig],
  );

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    const s = spin.current!;
    if (!s.dragging) {
      if (s.target !== null) {
        s.yaw = damp(s.yaw, s.target, 6, dt);
        if (Math.abs(s.yaw - s.target) < 0.001) s.target = null;
      } else {
        s.yaw += s.vel * dt;
        s.vel = damp(s.vel, reduced.current ? 0 : 0.18, 2.5, dt);
      }
      s.pitch = damp(s.pitch, 0, 3, dt);
    }
    pivot.rotation.set(s.pitch, s.yaw, 0);
    pivot.position.y = reduced.current ? 0 : Math.sin(state.clock.elapsedTime * 0.9) * 0.05;
    pivot.updateMatrixWorld();
    rig.hang = 0.5;
    rig.update(dt, reduced.current);
    // Report which face is towards the viewer.
    const c = Math.cos(s.yaw);
    const side = c >= 0 ? 'front' : 'back';
    if (side !== lastSide.current) {
      lastSide.current = side;
      onSide(side);
    }
  });

  return <primitive object={pivot} />;
}

function Saver({ apiRef, spin, setSideTarget }: { apiRef: RefObject<CustomizerApi | null>; spin: RefObject<Spin>; setSideTarget: (s: 'front' | 'back') => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useImperativeHandle(
    apiRef,
    () => ({
      showSide: setSideTarget,
      savePreview: async () => {
        try {
          gl.render(scene, camera);
          const src = gl.domElement;
          const out = document.createElement('canvas');
          out.width = 1080;
          out.height = 1350;
          const ctx = out.getContext('2d')!;
          const bg = ctx.createRadialGradient(540, 560, 40, 540, 640, 900);
          bg.addColorStop(0, '#FFFBF0');
          bg.addColorStop(1, '#FBE2B9');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, 1080, 1350);
          const scale = Math.min(960 / src.width, 1000 / src.height);
          const w = src.width * scale;
          const h = src.height * scale;
          ctx.drawImage(src, (1080 - w) / 2, 60, w, h);
          try {
            const logo = await loadLogo();
            ctx.drawImage(logo, 60, 1130, 220, (logo.height / logo.width) * 220);
          } catch {
            /* ignore */
          }
          ctx.fillStyle = '#1E1A17';
          ctx.font = 'italic 600 54px "Fraunces Variable", Georgia, serif';
          ctx.textAlign = 'right';
          ctx.fillText('Carry the moment.', 1020, 1215);
          ctx.font = '500 30px "Fredoka Variable", system-ui, sans-serif';
          ctx.fillStyle = '#6B5D55';
          ctx.fillText('My keychain preview · made on the spot · $5', 1020, 1265);
          void spin;
          return await new Promise<Blob | null>((r) => out.toBlob((b) => r(b), 'image/png'));
        } catch {
          return null;
        }
      },
    }),
    [gl, scene, camera, setSideTarget, spin],
  );
  return null;
}

export default function CustomizerCanvas({ apiRef, side, onSideChange }: Props) {
  const spin = useRef<Spin>({ yaw: -0.35, pitch: 0, vel: 0, dragging: false, target: null });
  const wrap = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const reported = useRef<'front' | 'back'>('front');

  const setSideTarget = (s: 'front' | 'back') => {
    const sp = spin.current;
    const base = Math.round(sp.yaw / (Math.PI * 2)) * Math.PI * 2;
    let t = base + (s === 'back' ? Math.PI : 0);
    if (Math.abs(t - sp.yaw) > Math.PI) t -= Math.sign(t - sp.yaw) * Math.PI * 2;
    sp.target = t;
    sp.vel = 0;
  };

  // React to the Front/Back toggle (ignore echoes from our own reporting).
  useEffect(() => {
    if (side !== reported.current) {
      reported.current = side;
      setSideTarget(side);
    }
  }, [side]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '100px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    const down = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId);
      spin.current.dragging = true;
      spin.current.target = null;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = performance.now();
    };
    const move = (e: PointerEvent) => {
      if (!spin.current.dragging) return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const dt = Math.max(1, now - lastT) / 1000;
      spin.current.yaw += dx * 0.011;
      spin.current.pitch = THREE.MathUtils.clamp(spin.current.pitch + dy * 0.006, -0.45, 0.45);
      spin.current.vel = (dx * 0.011) / dt;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = now;
    };
    const up = (e: PointerEvent) => {
      spin.current.dragging = false;
      spin.current.vel = THREE.MathUtils.clamp(spin.current.vel, -8, 8);
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      spin.current.target = (spin.current.target ?? spin.current.yaw) + (e.key === 'ArrowLeft' ? -0.5 : 0.5);
    }
  };

  return (
    <div
      ref={wrap}
      className="studio__canvas"
      tabIndex={0}
      role="img"
      aria-label="3D preview of your personalized keychain. Drag, or use the left and right arrow keys, to spin it."
      onKeyDown={onKey}
      data-testid="studio-canvas"
    >
      <Canvas
        frameloop={inView ? 'always' : 'never'}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        camera={{ fov: 30, position: [0, 0.2, 8.8], near: 0.1, far: 60 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.setClearColor(0x000000, 0);
        }}
      >
        <Studio intensity={1.05} />
        <Product
          spin={spin}
          onSide={(s) => {
            reported.current = s;
            onSideChange(s);
          }}
        />
        <ContactShadows position={[0, -2.05, 0]} scale={8} blur={2.4} far={4} opacity={0.35} color="#5a3a30" resolution={512} />
        <Saver apiRef={apiRef} spin={spin} setSideTarget={setSideTarget} />
      </Canvas>
    </div>
  );
}
