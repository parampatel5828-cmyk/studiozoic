"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

interface ProcessTimelineSceneProps {
  activeStep: number;
}

const NODE_Y = [2.0, 1.0, 0.0, -1.0, -2.0];

function FiveNodeSpine({ activeStep }: ProcessTimelineSceneProps) {
  const spineRef = useRef<THREE.Group>(null);
  const ringRefs = useRef<Array<THREE.Mesh | null>>([]);
  const coreRefs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (spineRef.current) {
      const targetRot = activeStep * (Math.PI * 0.28) + t * 0.12;
      spineRef.current.rotation.y = THREE.MathUtils.damp(
        spineRef.current.rotation.y,
        targetRot,
        3.2,
        delta
      );
    }

    NODE_Y.forEach((_, idx) => {
      const isCurrent = idx === activeStep;
      const ring = ringRefs.current[idx];
      const core = coreRefs.current[idx];

      if (ring) {
        const target = isCurrent ? 1.32 : 0.82;
        const s = THREE.MathUtils.damp(ring.scale.x, target, 5, delta);
        ring.scale.setScalar(s);
        ring.rotation.x += delta * (isCurrent ? 0.65 : 0.14);
        ring.rotation.z += delta * (isCurrent ? 0.42 : 0.08);
      }

      if (core) {
        const targetCore = isCurrent ? 1.28 : 0.72;
        const s = THREE.MathUtils.damp(core.scale.x, targetCore, 5, delta);
        core.scale.setScalar(s);
        core.rotation.y -= delta * (isCurrent ? 0.85 : 0.18);
      }
    });
  });

  return (
    <group ref={spineRef}>
      <mesh>
        <cylinderGeometry args={[0.012, 0.012, 4.9, 16]} />
        <meshStandardMaterial
          color="#353535"
          metalness={0.92}
          roughness={0.22}
        />
      </mesh>

      {NODE_Y.map((y, idx) => {
        const isCurrent = idx === activeStep;
        return (
          <group key={y} position={[0, y, 0]}>
            <mesh
              ref={(el) => {
                ringRefs.current[idx] = el;
              }}
            >
              <torusGeometry args={[0.38, 0.02, 20, 72]} />
              <meshStandardMaterial
                color={isCurrent ? "#EAE8E3" : "#353535"}
                metalness={0.96}
                roughness={isCurrent ? 0.1 : 0.35}
                envMapIntensity={isCurrent ? 1.85 : 0.75}
              />
            </mesh>
            <mesh
              ref={(el) => {
                coreRefs.current[idx] = el;
              }}
            >
              <octahedronGeometry args={[0.17, 0]} />
              <meshPhysicalMaterial
                color={isCurrent ? "#EAE8E3" : "#171717"}
                metalness={isCurrent ? 0.94 : 0.45}
                roughness={isCurrent ? 0.08 : 0.28}
                clearcoat={1}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function ProcessTimelineScene({ activeStep }: ProcessTimelineSceneProps) {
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
        camera={{ position: [0, 0, 5.8], fov: 38 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
        }}
      >
        <color attach="background" args={["#0A0A0A"]} />
        <ambientLight intensity={0.22} />
        <directionalLight position={[3, 4, 4]} intensity={2.2} color="#EAE8E3" />
        <directionalLight position={[-4, -2, -2]} intensity={0.9} color="#A7A7A7" />
        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={3.2}
            color="#EAE8E3"
            position={[3, 3, 3]}
            scale={[4, 2, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            color="#A7A7A7"
            position={[-3, -2, 2]}
            scale={[4, 2, 1]}
            target={[0, 0, 0]}
          />
        </Environment>
        <FiveNodeSpine activeStep={activeStep} />
      </Canvas>
    </div>
  );
}
