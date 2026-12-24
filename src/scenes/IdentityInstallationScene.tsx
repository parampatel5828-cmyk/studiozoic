"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { HERO_CHROME_VERTEX_COMMON_GLSL } from "@/shaders/heroChromeShader";

function ArchitecturalInstallation() {
  const outerGroupRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);

  const uniformsRef = useRef({
    uTime: { value: 0 },
    uMorphStrength: { value: 0.48 },
    uTwistStrength: { value: 1.15 },
    uPointer: { value: new THREE.Vector2(0, 0) },
  });

  const coreGeometry = useMemo(() => {
    const geo = new THREE.BoxGeometry(1.5, 2.5, 1.5, 24, 36, 24);
    return geo;
  }, []);

  const coreMaterial = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#222222"),
      metalness: 0.96,
      roughness: 0.14,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.55,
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
    mat.customProgramCacheKey = () => "studiozoic-identity-monolith-v1";
    return mat;
  }, []);

  useEffect(() => {
    return () => {
      coreGeometry.dispose();
      coreMaterial.dispose();
    };
  }, [coreGeometry, coreMaterial]);

  useFrame((state, delta) => {
    uniformsRef.current.uTime.value += Math.min(delta, 0.05) * 0.65;
    uniformsRef.current.uPointer.value.lerp(state.pointer, 0.04);

    if (outerGroupRef.current) {
      outerGroupRef.current.rotation.y += delta * 0.08;
      outerGroupRef.current.rotation.x = THREE.MathUtils.damp(
        outerGroupRef.current.rotation.x,
        state.pointer.y * 0.16,
        3,
        delta
      );
    }

    if (ringARef.current) {
      ringARef.current.rotation.z += delta * 0.12;
    }

    if (ringBRef.current) {
      ringBRef.current.rotation.x -= delta * 0.1;
    }
  });

  return (
    <group ref={outerGroupRef}>
      <mesh geometry={coreGeometry} material={coreMaterial} />

      <mesh ref={ringARef} rotation={[Math.PI * 0.32, 0.3, 0]}>
        <torusGeometry args={[2.15, 0.025, 24, 160]} />
        <meshStandardMaterial
          color="#EAE8E3"
          metalness={0.98}
          roughness={0.14}
        />
      </mesh>

      <mesh ref={ringBRef} rotation={[-Math.PI * 0.28, -0.4, 0]}>
        <torusGeometry args={[2.45, 0.08, 32, 128]} />
        <meshPhysicalMaterial
          color="#0a0a0a"
          metalness={0.12}
          roughness={0.07}
          transmission={0.78}
          thickness={1.2}
          ior={1.55}
        />
      </mesh>
    </group>
  );
}

export function IdentityInstallationScene() {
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
        camera={{ position: [0, 0, 6.2], fov: 40 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
        }}
      >
        <color attach="background" args={["#050505"]} />
        <fog attach="fog" args={["#050505", 5.5, 13.5]} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[4, 5, 3]} intensity={2.3} color="#EAE8E3" />
        <directionalLight position={[-4, -3, -2]} intensity={1.0} color="#A7A7A7" />
        <Environment resolution={128} frames={1}>
          <Lightformer
            form="rect"
            intensity={3.5}
            color="#EAE8E3"
            position={[4, 4, 2]}
            scale={[6, 2, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.7}
            color="#A7A7A7"
            position={[-4, -2, 3]}
            scale={[6, 2, 1]}
            target={[0, 0, 0]}
          />
        </Environment>
        <ArchitecturalInstallation />
      </Canvas>
    </div>
  );
}
