"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { ServiceItem } from "@/data/studio";

interface ServiceDimensionSceneProps {
  mode: ServiceItem["mode"];
}

function ServiceUniverseObject({ mode }: ServiceDimensionSceneProps) {
  const ugcRef = useRef<THREE.Group>(null);
  const filmRef = useRef<THREE.Group>(null);
  const campaignRef = useRef<THREE.Group>(null);
  const dtcRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const targets: Array<{
      group: THREE.Group | null;
      active: boolean;
      speed: number;
    }> = [
      { group: ugcRef.current, active: mode === "ugc", speed: 0.25 },
      { group: filmRef.current, active: mode === "film", speed: 0.2 },
      { group: campaignRef.current, active: mode === "campaign", speed: 0.32 },
      { group: dtcRef.current, active: mode === "dtc", speed: 0.22 },
    ];

    targets.forEach(({ group, active, speed }) => {
      if (!group) return;
      const targetScale = active ? 1 : 0.001;
      const nextScale = THREE.MathUtils.damp(
        group.scale.x,
        targetScale,
        6,
        delta
      );
      group.scale.setScalar(nextScale);
      group.visible = nextScale > 0.02;
      if (group.visible) {
        group.rotation.y += delta * speed + state.pointer.x * delta * 0.35;
        group.rotation.x = THREE.MathUtils.damp(
          group.rotation.x,
          state.pointer.y * 0.24 + Math.sin(t * 0.4) * 0.08,
          4,
          delta
        );
      }
    });
  });

  return (
    <>
      {/* SERVICE 01 — AI UGC: Concentric human-scale aperture & smoked lens rings */}
      <group ref={ugcRef}>
        <mesh>
          <torusGeometry args={[1.28, 0.04, 24, 120]} />
          <meshStandardMaterial
            color="#EAE8E3"
            metalness={0.95}
            roughness={0.14}
          />
        </mesh>
        <mesh rotation={[Math.PI * 0.18, Math.PI * 0.22, 0]}>
          <torusGeometry args={[0.92, 0.11, 32, 96]} />
          <meshPhysicalMaterial
            color="#101010"
            roughness={0.08}
            metalness={0.12}
            transmission={0.75}
            thickness={1.1}
            ior={1.5}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.42, 48, 48]} />
          <meshStandardMaterial
            color="#A7A7A7"
            metalness={0.96}
            roughness={0.12}
          />
        </mesh>
      </group>

      {/* SERVICE 02 — CINEMATIC PRODUCT FILMS: Liquid chrome monolith & macro orbs */}
      <group ref={filmRef}>
        <mesh scale={[0.85, 1.45, 0.85]}>
          <octahedronGeometry args={[1.05, 2]} />
          <meshPhysicalMaterial
            color="#c6c4be"
            metalness={0.98}
            roughness={0.08}
            clearcoat={1}
          />
        </mesh>
        <mesh position={[1.25, 0.65, 0.35]}>
          <sphereGeometry args={[0.24, 32, 32]} />
          <meshStandardMaterial
            color="#EAE8E3"
            metalness={0.98}
            roughness={0.1}
          />
        </mesh>
        <mesh position={[-1.15, -0.55, 0.4]}>
          <sphereGeometry args={[0.16, 32, 32]} />
          <meshStandardMaterial
            color="#353535"
            metalness={0.9}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* SERVICE 03 — CREATIVE CAMPAIGNS: Distorted architectural lattice & prism */}
      <group ref={campaignRef}>
        <mesh>
          <torusKnotGeometry args={[0.96, 0.18, 180, 28, 3, 4]} />
          <meshStandardMaterial
            color="#242424"
            metalness={0.95}
            roughness={0.18}
          />
        </mesh>
        <mesh scale={1.55}>
          <icosahedronGeometry args={[1, 1]} />
          <meshBasicMaterial
            color="#EAE8E3"
            wireframe
            transparent
            opacity={0.22}
          />
        </mesh>
      </group>

      {/* SERVICE 04 — DTC CREATIVE PRODUCTION: Editorial multi-ratio glass planes */}
      <group ref={dtcRef}>
        <mesh position={[-0.65, 0.15, -0.25]} rotation={[0.08, 0.32, 0]}>
          <boxGeometry args={[0.95, 1.45, 0.05]} />
          <meshPhysicalMaterial
            color="#141414"
            metalness={0.2}
            roughness={0.08}
            transmission={0.7}
            thickness={0.5}
          />
        </mesh>
        <mesh position={[0.12, 0, 0.15]} rotation={[0, -0.1, 0]}>
          <boxGeometry args={[1.05, 1.32, 0.05]} />
          <meshStandardMaterial
            color="#A7A7A7"
            metalness={0.96}
            roughness={0.14}
          />
        </mesh>
        <mesh position={[0.78, -0.18, 0.45]} rotation={[-0.08, -0.35, 0]}>
          <boxGeometry args={[0.78, 1.38, 0.04]} />
          <meshStandardMaterial
            color="#EAE8E3"
            metalness={0.92}
            roughness={0.18}
          />
        </mesh>
      </group>
    </>
  );
}

export function ServiceDimensionScene({ mode }: ServiceDimensionSceneProps) {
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
        dpr={[1, 1.5]}
        frameloop={inView ? "always" : "never"}
        camera={{ position: [0, 0, 4.6], fov: 38 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
        }}
      >
        <color attach="background" args={["#0A0A0A"]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[4, 4, 4]} intensity={2.2} color="#EAE8E3" />
        <directionalLight position={[-4, -3, -2]} intensity={1.0} color="#A7A7A7" />
        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={3.2}
            color="#EAE8E3"
            position={[3, 4, 3]}
            scale={[5, 2, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#A7A7A7"
            position={[-4, -2, 2]}
            scale={[5, 2, 1]}
            target={[0, 0, 0]}
          />
        </Environment>
        <ServiceUniverseObject mode={mode} />
      </Canvas>
    </div>
  );
}
