
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float,
  MeshDistortMaterial,
  Stars,
} from "@react-three/drei";
import { useRef } from "react";
import * as THREE from "three";

function AnimatedOrb() {
  const orb = useRef<THREE.Mesh>(null);

  useFrame((_state, delta) => {
    if (orb.current) {
      orb.current.rotation.y += delta * 0.3;
      orb.current.rotation.x += delta * 0.1;
    }
  });

  return (
    <Float speed={2} floatIntensity={0.5}>
      <mesh ref={orb}>
        <icosahedronGeometry args={[1, 5]} />
        <MeshDistortMaterial
          color="#8b5cf6"
          emissive="#4c1d95"
          emissiveIntensity={0.8}
          roughness={0.15}
          metalness={0.8}
          distort={0.3}
          speed={2}
        />
      </mesh>
    </Float>
  );
}

export default function ThreeDScene() {
  return (
    <div className="h-[320px] w-full">
      <Canvas camera={{ position: [0, 0, 5] }}>
        <ambientLight intensity={1} />
        <pointLight
          position={[3, 3, 3]}
          intensity={30}
          color="#8b5cf6"
        />
        <pointLight
          position={[-3, -2, 2]}
          intensity={20}
          color="#06b6d4"
        />

        <AnimatedOrb />

        <mesh rotation={[1, 0.3, 0]}>
          <torusGeometry args={[1.6, 0.012, 16, 120]} />
          <meshStandardMaterial
            color="#06b6d4"
            emissive="#06b6d4"
            emissiveIntensity={2}
          />
        </mesh>

        <Stars count={1000} />
      </Canvas>
    </div>
  );
}
