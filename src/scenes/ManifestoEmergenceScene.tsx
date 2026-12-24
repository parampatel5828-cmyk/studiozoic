"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { HERO_CHROME_VERTEX_COMMON_GLSL } from "@/shaders/heroChromeShader";

interface EmergenceObjectProps {
  scrollProgress: number;
}

function EmergingDarkStructure({ scrollProgress }: EmergenceObjectProps) {
  const groupRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const uniformsRef = useRef({
    uTime: { value: 0 },
    uMorphStrength: { value: 0.72 },
    uTwistStrength: { value: 0.95 },
    uPointer: { value: new THREE.Vector2(0, 0) },
  });

  const geometry = useMemo(() => {
    const geo = new THREE.TorusKnotGeometry(1.15, 0.36, 180, 32, 2, 3);
    return geo;
  }, []);

  const material = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#141414"),
      metalness: 0.92,
      roughness: 0.24,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.25,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniformsRef.current.uTime;
      shader.uniforms.uMorphStrength = uniformsRef.current.uMorphStrength;
      shader.uniforms.uTwistStrength = uniformsRef.current.uTwistStrength;
      shader.uniforms.uPointer = uniformsRef.current.uPointer;

      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>\n${HERO_CHROME_VERTEX_COMMON_GLSL}`
        )
        .replace(
          "#include <beginnormal_vertex>",
          `
          #include <beginnormal_vertex>
          float eps = 0.015;
          vec3 refUp = abs(objectNormal.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
          vec3 tangentA = normalize(cross(refUp, objectNormal));
          vec3 tangentB = normalize(cross(objectNormal, tangentA));
          vec3 p0 = displaceStudiozoic(position, objectNormal);
          vec3 pA = displaceStudiozoic(position + tangentA * eps, objectNormal);
          vec3 pB = displaceStudiozoic(position + tangentB * eps, objectNormal);
          objectNormal = normalize(cross(pA - p0, pB - p0));
          `
        )
        .replace(
          "#include <begin_vertex>",
          `
          #include <begin_vertex>
          transformed = displaceStudiozoic(position, normal);
          `
        );
    };
    mat.customProgramCacheKey = () => "studiozoic-manifesto-emerge-v1";
    return mat;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    uniformsRef.current.uTime.value += Math.min(delta, 0.05) * 0.65;
    uniformsRef.current.uPointer.value.lerp(state.pointer, 0.04);

    if (groupRef.current) {
      // Gradually rises out of darkness as visitor scrolls through Manifesto
      const targetY = THREE.MathUtils.lerp(-1.95, 0.15, scrollProgress);
      groupRef.current.position.y = THREE.MathUtils.damp(
        groupRef.current.position.y,
        targetY,
        3.0,
        delta
      );
      groupRef.current.rotation.y += delta * 0.065;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        0.55,
        -0.12,
        scrollProgress
      );
    }

    if (lightRef.current) {
      lightRef.current.intensity = THREE.MathUtils.lerp(
        0.3,
        4.2,
        scrollProgress
      );
    }
  });

  return (
    <>
      <pointLight
        ref={lightRef}
        position={[2.5, 2.2, 2.8]}
        intensity={0.4}
        color="#EAE8E3"
        distance={10}
      />
      <group ref={groupRef} position={[1.25, -1.9, -0.4]}>
        <mesh geometry={geometry} material={material} />
        <mesh scale={1.72} rotation={[Math.PI * 0.3, 0, 0]}>
          <torusGeometry args={[1, 0.012, 16, 120]} />
          <meshStandardMaterial
            color="#A7A7A7"
            metalness={0.95}
            roughness={0.18}
            transparent
            opacity={0.45}
          />
        </mesh>
      </group>
    </>
  );
}

export function ManifestoEmergenceScene({
  scrollProgress,
}: EmergenceObjectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.02 }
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
        <color attach="background" args={["#050505"]} />
        <fog attach="fog" args={["#050505", 3.5, 11.5]} />
        <ambientLight intensity={0.08} />
        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#EAE8E3"
            position={[4, 3, 2]}
            scale={[5, 1.6, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#353535"
            position={[-4, -2, 2]}
            scale={[4, 2, 1]}
            target={[0, 0, 0]}
          />
        </Environment>
        <EmergingDarkStructure scrollProgress={scrollProgress} />
      </Canvas>
    </div>
  );
}
