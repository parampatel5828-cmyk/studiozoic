"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function BrutalistColumns() {
  const groupRef = useRef<THREE.Group>(null);
  const sweepLightRef = useRef<THREE.PointLight>(null);

  const pillars = [
    { pos: [-4.2, 0, -2.5] as const, size: [0.85, 8.5, 0.85] as const },
    { pos: [-2.1, 0.4, -4.4] as const, size: [0.65, 9.2, 0.65] as const },
    { pos: [0.4, -0.2, -5.6] as const, size: [1.1, 10, 1.1] as const },
    { pos: [2.8, 0.3, -4.2] as const, size: [0.7, 9.0, 0.7] as const },
    { pos: [4.6, -0.1, -2.8] as const, size: [0.9, 8.8, 0.9] as const },
  ];

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        state.pointer.x * 0.06,
        2.5,
        delta
      );
      groupRef.current.position.y = Math.sin(t * 0.25) * 0.08;
    }

    if (sweepLightRef.current) {
      sweepLightRef.current.position.x = Math.sin(t * 0.35) * 5.2;
      sweepLightRef.current.position.z = -1.5 + Math.cos(t * 0.25) * 1.4;
    }
  });

  return (
    <>
      <pointLight
        ref={sweepLightRef}
        position={[0, 1.5, -1.5]}
        intensity={4.5}
        color="#EAE8E3"
        distance={14}
      />

      <group ref={groupRef}>
        {pillars.map((pillar, idx) => (
          <mesh key={idx} position={pillar.pos}>
            <boxGeometry args={pillar.size} />
            <meshStandardMaterial
              color="#0b0b0b"
              metalness={0.85}
              roughness={0.28}
            />
          </mesh>
        ))}

        {/* Architectural horizon ring */}
        <mesh rotation={[Math.PI * 0.48, 0, 0]} position={[0, -2.2, -3.5]}>
          <torusGeometry args={[4.8, 0.018, 16, 160]} />
          <meshStandardMaterial
            color="#353535"
            metalness={0.95}
            roughness={0.2}
          />
        </mesh>
      </group>
    </>
  );
}

export function InquiryArchitectureScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.04 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="h-full w-full">
      <Canvas
        dpr={[1, 1.4]}
        frameloop={inView ? "always" : "never"}
        camera={{ position: [0, 0, 5.4], fov: 42 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
        }}
      >
        <color attach="background" args={["#050505"]} />
        <fog attach="fog" args={["#050505", 3.5, 11.5]} />
        <ambientLight intensity={0.14} />
        <directionalLight position={[3, 6, 3]} intensity={1.1} color="#A7A7A7" />
        <BrutalistColumns />
      </Canvas>
    </div>
  );
}
