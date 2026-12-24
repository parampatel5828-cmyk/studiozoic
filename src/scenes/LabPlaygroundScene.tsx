"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { HERO_CHROME_VERTEX_COMMON_GLSL } from "@/shaders/heroChromeShader";
import {
  LAB_LIQUID_FRAGMENT_SHADER,
  LAB_LIQUID_VERTEX_SHADER,
} from "@/shaders/labLiquidShader";

export type MaterialPreset = "chrome" | "glass" | "titanium" | "wireframe";

interface LabPlaygroundSceneProps {
  experiment: "liquid" | "materials" | "procedural";
  materialPreset: MaterialPreset;
  distortion: number;
  contrast: number;
  lightAzimuth: number;
  twist: number;
  morphAmplitude: number;
}

function LiquidDistortionPlane({
  distortion,
  contrast,
}: {
  distortion: number;
  contrast: number;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uDistortion: { value: distortion },
      uContrast: { value: contrast },
      uResolution: { value: new THREE.Vector2(1280, 720) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame((state, delta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
    const targetX = (state.pointer.x + 1) * 0.5;
    const targetY = (state.pointer.y + 1) * 0.5;
    matRef.current.uniforms.uPointer.value.lerp(
      new THREE.Vector2(targetX, targetY),
      0.08
    );
    matRef.current.uniforms.uDistortion.value = THREE.MathUtils.damp(
      matRef.current.uniforms.uDistortion.value,
      distortion,
      6,
      delta
    );
    matRef.current.uniforms.uContrast.value = THREE.MathUtils.damp(
      matRef.current.uniforms.uContrast.value,
      contrast,
      6,
      delta
    );
    matRef.current.uniforms.uResolution.value.set(
      state.size.width,
      state.size.height
    );
  });

  return (
    <mesh>
      <planeGeometry args={[10, 6]} />
      <shaderMaterial
        ref={matRef}
        uniforms={uniforms}
        vertexShader={LAB_LIQUID_VERTEX_SHADER}
        fragmentShader={LAB_LIQUID_FRAGMENT_SHADER}
      />
    </mesh>
  );
}

function MaterialAndProceduralSculpture({
  experiment,
  materialPreset,
  lightAzimuth,
  twist,
  morphAmplitude,
}: Omit<LabPlaygroundSceneProps, "distortion" | "contrast">) {
  const meshRef = useRef<THREE.Mesh>(null);
  const rigLightRef = useRef<THREE.PointLight>(null);

  const uniformsRef = useRef({
    uTime: { value: 0 },
    uMorphStrength: { value: morphAmplitude },
    uTwistStrength: { value: twist },
    uPointer: { value: new THREE.Vector2(0, 0) },
  });

  const geometry = useMemo(() => new THREE.TorusKnotGeometry(1.12, 0.36, 200, 36, 2, 3), []);

  const proceduralMaterial = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#b4b2ac"),
      metalness: 0.96,
      roughness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.7,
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
    mat.customProgramCacheKey = () => "studiozoic-lab-procedural-v1";
    return mat;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      proceduralMaterial.dispose();
    };
  }, [geometry, proceduralMaterial]);

  useFrame((state, delta) => {
    uniformsRef.current.uTime.value += Math.min(delta, 0.05);
    uniformsRef.current.uPointer.value.lerp(state.pointer, 0.07);
    uniformsRef.current.uTwistStrength.value = THREE.MathUtils.damp(
      uniformsRef.current.uTwistStrength.value,
      experiment === "procedural" ? twist : 0.35,
      6,
      delta
    );
    uniformsRef.current.uMorphStrength.value = THREE.MathUtils.damp(
      uniformsRef.current.uMorphStrength.value,
      experiment === "procedural" ? morphAmplitude : 0.25,
      6,
      delta
    );

    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.22 + state.pointer.x * delta * 0.55;
      meshRef.current.rotation.x = THREE.MathUtils.damp(
        meshRef.current.rotation.x,
        state.pointer.y * 0.38,
        4,
        delta
      );
    }

    if (rigLightRef.current) {
      const rad = (lightAzimuth * Math.PI) / 180;
      rigLightRef.current.position.set(
        Math.cos(rad) * 4.5,
        2.5,
        Math.sin(rad) * 4.5
      );
    }
  });

  const renderPresetMaterial = () => {
    if (experiment === "procedural") {
      return <primitive object={proceduralMaterial} attach="material" />;
    }

    switch (materialPreset) {
      case "glass":
        return (
          <meshPhysicalMaterial
            color="#0d0d0d"
            metalness={0.08}
            roughness={0.05}
            transmission={0.84}
            thickness={1.5}
            ior={1.62}
            attenuationColor="#050505"
            attenuationDistance={0.8}
            clearcoat={1}
          />
        );
      case "titanium":
        return (
          <meshStandardMaterial
            color="#4a4a4a"
            metalness={0.92}
            roughness={0.34}
            envMapIntensity={1.35}
          />
        );
      case "wireframe":
        return (
          <meshBasicMaterial
            color="#EAE8E3"
            wireframe
            transparent
            opacity={0.75}
          />
        );
      case "chrome":
      default:
        return (
          <meshPhysicalMaterial
            color="#d8d6d0"
            metalness={0.98}
            roughness={0.07}
            clearcoat={1}
            clearcoatRoughness={0.04}
            envMapIntensity={1.8}
          />
        );
    }
  };

  return (
    <>
      <pointLight
        ref={rigLightRef}
        position={[4, 2.5, 4]}
        intensity={2.8}
        color="#EAE8E3"
        distance={14}
      />
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={3.8}
          color="#EAE8E3"
          position={[4, 4, 2]}
          scale={[6, 2, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#A7A7A7"
          position={[-4, -2, 3]}
          scale={[6, 2, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      <mesh ref={meshRef} geometry={geometry}>
        {renderPresetMaterial()}
      </mesh>
    </>
  );
}

export function LabPlaygroundScene(props: LabPlaygroundSceneProps) {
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
        camera={{ position: [0, 0, 4.6], fov: 40 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
        }}
      >
        <color attach="background" args={["#050505"]} />
        <ambientLight intensity={0.22} />
        {props.experiment === "liquid" ? (
          <LiquidDistortionPlane
            distortion={props.distortion}
            contrast={props.contrast}
          />
        ) : (
          <MaterialAndProceduralSculpture
            experiment={props.experiment}
            materialPreset={props.materialPreset}
            lightAzimuth={props.lightAzimuth}
            twist={props.twist}
            morphAmplitude={props.morphAmplitude}
          />
        )}
      </Canvas>
    </div>
  );
}
