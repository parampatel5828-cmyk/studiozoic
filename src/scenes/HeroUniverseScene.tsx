"use client";

import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { HERO_CHROME_VERTEX_COMMON_GLSL } from "@/shaders/heroChromeShader";
import {
  PARTICLE_FRAGMENT_SHADER,
  PARTICLE_VERTEX_SHADER,
} from "@/shaders/particleFieldShader";
import { seededUnit } from "@/animations/motion";
import { HeroFallbackVisual } from "@/components/hero/HeroFallbackVisual";

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function ChromeMonolithSculpture() {
  const meshRef = useRef<THREE.Mesh>(null);
  const uniformsRef = useRef({
    uTime: { value: 0 },
    uMorphStrength: { value: 1.0 },
    uTwistStrength: { value: 0.72 },
    uPointer: { value: new THREE.Vector2(0, 0) },
  });

  // Twisted elongated sculptural icosahedron rather than a plain sphere
  const geometry = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(1.32, 72);
    geo.scale(0.95, 1.24, 0.92);
    return geo;
  }, []);

  const material = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#cbc9c3"),
      metalness: 0.97,
      roughness: 0.09,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
      envMapIntensity: 2.0,
      iridescence: 0.12,
      iridescenceIOR: 1.32,
      iridescenceThicknessRange: [110, 240],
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
    mat.customProgramCacheKey = () => "studiozoic-hero-chrome-v2";
    return mat;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    uniformsRef.current.uTime.value += Math.min(delta, 0.05);
    uniformsRef.current.uPointer.value.lerp(state.pointer, 0.055);

    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.09;
      meshRef.current.rotation.x = THREE.MathUtils.damp(
        meshRef.current.rotation.x,
        state.pointer.y * 0.24,
        3.0,
        delta
      );
      meshRef.current.rotation.z = THREE.MathUtils.damp(
        meshRef.current.rotation.z,
        -state.pointer.x * 0.2,
        3.0,
        delta
      );
    }
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      castShadow
      receiveShadow
    />
  );
}

function IntersectingObsidianStructure() {
  const glassRibbonRef = useRef<THREE.Mesh>(null);
  const precisionRingRef = useRef<THREE.Mesh>(null);
  const twistedFrameRef = useRef<THREE.Mesh>(null);
  const architecturalCageRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (glassRibbonRef.current) {
      glassRibbonRef.current.rotation.z -= delta * 0.075;
      glassRibbonRef.current.rotation.x =
        -Math.PI * 0.26 + Math.cos(t * 0.18) * 0.14;
    }
    if (precisionRingRef.current) {
      precisionRingRef.current.rotation.x =
        Math.PI * 0.38 + Math.sin(t * 0.21) * 0.16;
      precisionRingRef.current.rotation.y += delta * 0.11;
    }
    if (twistedFrameRef.current) {
      twistedFrameRef.current.rotation.y -= delta * 0.13;
      twistedFrameRef.current.rotation.x += delta * 0.05;
    }
    if (architecturalCageRef.current) {
      architecturalCageRef.current.rotation.y += delta * 0.045;
      architecturalCageRef.current.rotation.z = Math.sin(t * 0.12) * 0.22;
    }
  });

  return (
    <group>
      {/* Translucent dark smoked-glass torus intersecting the chrome mass */}
      <mesh ref={glassRibbonRef} castShadow>
        <torusGeometry args={[1.76, 0.17, 40, 144]} />
        <meshPhysicalMaterial
          color="#0a0a0a"
          metalness={0.1}
          roughness={0.07}
          transmission={0.76}
          thickness={1.5}
          ior={1.58}
          attenuationColor="#050505"
          attenuationDistance={0.85}
          clearcoat={1}
          clearcoatRoughness={0.04}
          envMapIntensity={1.6}
        />
      </mesh>

      {/* Twisted metallic torus-knot spine */}
      <mesh ref={twistedFrameRef} scale={1.15} castShadow>
        <torusKnotGeometry args={[1.42, 0.036, 220, 16, 2, 3]} />
        <meshStandardMaterial
          color="#1f1f1f"
          metalness={0.94}
          roughness={0.2}
          envMapIntensity={1.5}
        />
      </mesh>

      {/* Razor-thin reflective ivory-chrome orbit */}
      <mesh ref={precisionRingRef}>
        <torusGeometry args={[2.28, 0.022, 24, 180]} />
        <meshStandardMaterial
          color="#EAE8E3"
          metalness={0.98}
          roughness={0.14}
          envMapIntensity={1.8}
        />
      </mesh>

      {/* Faint spatial laboratory wireframe */}
      <mesh ref={architecturalCageRef} scale={2.65}>
        <icosahedronGeometry args={[1, 2]} />
        <meshBasicMaterial
          color="#A7A7A7"
          wireframe
          transparent
          opacity={0.05}
        />
      </mesh>
    </group>
  );
}

function AtmosphericParticles() {
  const pointsRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const { geometry, uniforms } = useMemo(() => {
    const count = 180;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r1 = seededUnit(i * 4 + 1);
      const r2 = seededUnit(i * 4 + 2);
      const r3 = seededUnit(i * 4 + 3);
      const r4 = seededUnit(i * 4 + 4);

      const radius = 2.5 + r1 * 5.6;
      const theta = r2 * Math.PI * 2;
      const phi = Math.acos(2 * r3 - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
      positions[i * 3 + 2] = radius * Math.cos(phi);
      scales[i] = 0.5 + r4 * 1.5;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));

    const shaderUniforms = {
      uTime: { value: 0 },
      uPixelRatio: {
        value: typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1,
      },
    };

    return { geometry: geo, uniforms: shaderUniforms };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state, delta) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.02;
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <shaderMaterial
        ref={materialRef}
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={PARTICLE_VERTEX_SHADER}
        fragmentShader={PARTICLE_FRAGMENT_SHADER}
      />
    </points>
  );
}

function HeroCameraAndScene({ scrollProgress }: { scrollProgress: number }) {
  const sculptureGroupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const camTargetX = state.pointer.x * 0.45;
    const camTargetY = state.pointer.y * 0.28 - scrollProgress * 0.65;
    const camTargetZ = 6.35 + scrollProgress * 2.3;

    const nx = THREE.MathUtils.damp(state.camera.position.x, camTargetX, 3.0, delta);
    const ny = THREE.MathUtils.damp(state.camera.position.y, camTargetY, 3.0, delta);
    const nz = THREE.MathUtils.damp(state.camera.position.z, camTargetZ, 3.0, delta);
    state.camera.position.set(nx, ny, nz);
    state.camera.lookAt(0, -scrollProgress * 0.25, 0);

    if (sculptureGroupRef.current) {
      sculptureGroupRef.current.position.x = THREE.MathUtils.damp(
        sculptureGroupRef.current.position.x,
        0.65 + state.pointer.x * 0.16,
        2.8,
        delta
      );
      sculptureGroupRef.current.position.y = THREE.MathUtils.damp(
        sculptureGroupRef.current.position.y,
        0.15 + Math.sin(state.clock.elapsedTime * 0.48) * 0.09 - scrollProgress * 0.3,
        2.8,
        delta
      );
    }
  });

  return (
    <>
      <color attach="background" args={["#050505"]} />
      <fog attach="fog" args={["#050505", 7.2, 16.5]} />

      <ambientLight intensity={0.2} color="#A7A7A7" />
      <directionalLight
        position={[4.8, 6.0, 3.8]}
        intensity={2.4}
        color="#EAE8E3"
        castShadow
      />
      <directionalLight
        position={[-5.2, -2.2, -3.5]}
        intensity={1.15}
        color="#A7A7A7"
      />
      <pointLight
        position={[0.5, 3.6, 2.8]}
        intensity={1.4}
        color="#EAE8E3"
        distance={11}
      />

      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={3.6}
          color="#EAE8E3"
          position={[4.2, 4.2, 2.5]}
          scale={[6.5, 2.2, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#A7A7A7"
          position={[-5, -1.5, 3]}
          scale={[7, 1.5, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.8}
          color="#EAE8E3"
          position={[0, 5.2, -4]}
          scale={5.2}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.65}
          color="#171717"
          position={[0, -5, 0]}
          scale={[10, 10, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      <group ref={sculptureGroupRef} position={[0.65, 0.15, 0]}>
        <ChromeMonolithSculpture />
        <IntersectingObsidianStructure />
      </group>

      {/* Subtle cast shadow plane for spatial depth */}
      <ContactShadows
        position={[0.65, -2.55, 0]}
        opacity={0.48}
        scale={10}
        blur={2.8}
        far={5}
        resolution={256}
        color="#000000"
      />

      <AtmosphericParticles />
    </>
  );
}

interface HeroUniverseSceneProps {
  scrollProgress: number;
}

export function HeroUniverseScene({ scrollProgress }: HeroUniverseSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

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
    <CanvasErrorBoundary fallback={<HeroFallbackVisual />}>
      <div ref={containerRef} className="h-full w-full">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          frameloop={inView ? "always" : "never"}
          camera={{ position: [0, 0, 6.35], fov: 39, near: 0.1, far: 35 }}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.04,
          }}
          className="h-full w-full"
        >
          <HeroCameraAndScene scrollProgress={scrollProgress} />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
