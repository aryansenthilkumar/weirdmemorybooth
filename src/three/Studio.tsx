/** Warm photo-studio lighting, generated locally (no HDR downloads). */
import { Environment, Lightformer } from '@react-three/drei';

export function Studio({ intensity = 1 }: { intensity?: number }) {
  return (
    <>
      <ambientLight intensity={0.35 * intensity} color="#FFF3E6" />
      <hemisphereLight args={['#FFF6E8', '#E9B7A8', 0.45 * intensity]} />
      <directionalLight position={[-6, 9, 8]} intensity={1.5 * intensity} color="#FFEBD2" />
      <directionalLight position={[7, 2, -6]} intensity={0.7 * intensity} color="#FFD3DD" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#3a2d28']} />
        {/* Big overhead softbox */}
        <Lightformer form="rect" intensity={3.2} color="#FFF1DC" position={[0, 6, 1]} rotation-x={Math.PI / 2} scale={[12, 5, 1]} />
        {/* Key softbox, camera left */}
        <Lightformer form="rect" intensity={4} color="#FFE6CC" position={[-7, 1.5, 5]} scale={[4, 7, 1]} target={[0, 0, 0]} />
        {/* Pink rim, camera right */}
        <Lightformer form="rect" intensity={2.4} color="#FFC2D0" position={[7, 0.5, -2]} scale={[3, 9, 1]} target={[0, 0, 0]} />
        {/* Thin strip lights that draw crisp highlights on acrylic edges */}
        <Lightformer form="rect" intensity={5} color="#FFFFFF" position={[0, 2.5, 8]} scale={[10, 0.4, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2} color="#FFF8EE" position={[-3, -3, 6]} scale={[6, 0.3, 1]} target={[0, 0, 0]} />
        {/* Warm floor bounce */}
        <Lightformer form="rect" intensity={1.2} color="#F6D7B0" position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[14, 14, 1]} />
      </Environment>
    </>
  );
}
