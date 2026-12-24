"use client";

import dynamic from "next/dynamic";
import { useState, type PointerEvent } from "react";
import { LAB_EXPERIMENTS, type LabExperiment } from "@/data/studio";
import { CHARACTER_DIALOGUES } from "@/data/characters";
import { useCanRender3D } from "@/lib/webgl";
import type { MaterialPreset } from "@/scenes/LabPlaygroundScene";
import {
  DirectorFigure,
  DisruptorCat,
} from "@/components/characters/StudioCharacters";

function LabFallbackStage({ title }: { title: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#050505] p-8">
      <div className="text-center">
        <div className="mx-auto h-40 w-40 rounded-full border border-[#353535] bg-[radial-gradient(circle_at_30%_30%,rgba(234,232,227,0.22),rgba(10,10,10,0.95)_70%)]" />
        <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#A7A7A7]">
          FALLBACK SPECIMEN // {title}
        </p>
      </div>
    </div>
  );
}

const LabPlaygroundScene = dynamic(
  () =>
    import("@/scenes/LabPlaygroundScene").then((mod) => ({
      default: mod.LabPlaygroundScene,
    })),
  {
    ssr: false,
    loading: () => <LabFallbackStage title="LOADING INSTRUMENT" />,
  }
);

function ExperimentalTypeChamber() {
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5 });

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    setPointer({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
  };

  const rows = [
    "WE INVENT",
    "VISUAL LANGUAGE",
    "BEYOND STATIC",
    "CONVENTIONS",
  ];

  return (
    <div
      onPointerMove={handleMove}
      data-cursor="DISTORT"
      className="flex h-full w-full flex-col justify-center overflow-hidden bg-[#050505] px-6 py-8 select-none md:px-10"
    >
      {rows.map((text, idx) => {
        const distY = Math.abs(pointer.y - (idx + 0.5) / rows.length);
        const proximity = Math.max(0, 1 - distY * 2.2);
        const skew = (pointer.x - 0.5) * (idx % 2 === 0 ? 18 : -18);
        const tracking = -0.04 + proximity * 0.14;
        const shiftX = (pointer.x - 0.5) * (idx % 2 === 0 ? 34 : -34);

        return (
          <div
            key={text}
            className="border-b border-[#171717] py-3 transition-transform duration-150 ease-out last:border-b-0"
            style={{
              transform: `translate3d(${shiftX}px, 0, 0) skewX(${skew.toFixed(1)}deg)`,
            }}
          >
            <p
              className="font-display text-[clamp(1.8rem,4.6vw,4rem)] font-extrabold leading-none uppercase transition-colors duration-200"
              style={{
                letterSpacing: `${tracking.toFixed(3)}em`,
                color: proximity > 0.45 ? "#EAE8E3" : "transparent",
                WebkitTextStroke:
                  proximity > 0.45
                    ? "0px transparent"
                    : "1px rgba(234,232,227,0.38)",
              }}
            >
              {text}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export function LabSection() {
  const [activeExpId, setActiveExpId] =
    useState<LabExperiment["id"]>("liquid");
  const [materialPreset, setMaterialPreset] =
    useState<MaterialPreset>("chrome");
  const [distortion, setDistortion] = useState(1.15);
  const [contrast, setContrast] = useState(1.1);
  const [lightAzimuth, setLightAzimuth] = useState(45);
  const [twist, setTwist] = useState(0.85);
  const [morphAmplitude, setMorphAmplitude] = useState(0.75);

  const { checked, supported, reducedMotion } = useCanRender3D();
  const show3D = checked && supported && !reducedMotion;

  const activeExperiment =
    LAB_EXPERIMENTS.find((e) => e.id === activeExpId) ?? LAB_EXPERIMENTS[0];

  return (
    <section
      id="lab"
      className="relative border-t border-[#171717] bg-[#050505] py-28 md:py-40"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-12">
        {/* Header */}
        <div className="mb-14 flex flex-col justify-between gap-6 border-b border-[#171717] pb-8 md:flex-row md:items-end">
          <div>
            <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.26em] text-[#A7A7A7]">
              04 / EXPERIMENTAL SANDBOX
            </p>
            <h2 className="font-display text-[clamp(2.4rem,6vw,5.4rem)] font-extrabold leading-[0.92] tracking-tight text-[#EAE8E3] uppercase">
              THE LAB <span className="text-stroke-ivory">/ 001</span>
            </h2>
          </div>

          <div className="flex items-center gap-4 border border-[#3A2B4C]/65 bg-[#0A0A0A] px-4 py-2.5">
            {activeExpId === "materials" ? (
              <DirectorFigure height={62} interactive={false} />
            ) : (
              <DisruptorCat variant="perched" size={78} interactive={false} />
            )}
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#D99B52]">
                {activeExpId === "materials"
                  ? "DIRECTOR INSPECTING"
                  : "DISRUPTOR EXPERIMENTING"}
              </p>
              <p className="mt-0.5 text-xs text-[#EAE8E3]/85">
                {CHARACTER_DIALOGUES.labReactions[activeExpId]}
              </p>
            </div>
          </div>
        </div>

        {/* Instrument Tabs */}
        <div className="grid grid-cols-2 gap-px border border-[#171717] bg-[#171717] lg:grid-cols-4">
          {LAB_EXPERIMENTS.map((exp) => {
            const active = exp.id === activeExpId;
            return (
              <button
                key={exp.id}
                type="button"
                onClick={() => setActiveExpId(exp.id)}
                className={`p-5 text-left transition-colors duration-300 ${
                  active
                    ? "bg-[#171717] text-[#EAE8E3]"
                    : "bg-[#050505] text-[#A7A7A7] hover:bg-[#0A0A0A] hover:text-[#EAE8E3]"
                }`}
              >
                <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
                  {exp.index}
                </span>
                <span className="mt-2 block font-display text-lg font-bold tracking-tight uppercase">
                  {exp.title}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Instrument Chamber */}
        <div className="grid grid-cols-1 border-x border-b border-[#171717] bg-[#0A0A0A] lg:grid-cols-12">
          {/* Interactive Viewport */}
          <div
            data-cursor="EXPERIMENT"
            className="relative h-[380px] border-b border-[#171717] md:h-[500px] lg:col-span-8 lg:border-r lg:border-b-0"
          >
            {activeExpId === "typography" ? (
              <ExperimentalTypeChamber />
            ) : show3D ? (
              <LabPlaygroundScene
                experiment={activeExpId}
                materialPreset={materialPreset}
                distortion={distortion}
                contrast={contrast}
                lightAzimuth={lightAzimuth}
                twist={twist}
                morphAmplitude={morphAmplitude}
              />
            ) : (
              <LabFallbackStage title={activeExperiment.title} />
            )}

            <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-[#EAE8E3]/80">
              <span>{activeExperiment.index}</span>
              <span>LIVE INTERACTIVE CHAMBER</span>
            </div>
          </div>

          {/* Real-Time Control Console */}
          <div className="flex flex-col justify-between p-6 md:p-8 lg:col-span-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
                {activeExperiment.subtitle}
              </p>
              <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#EAE8E3] uppercase">
                {activeExperiment.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#A7A7A7]">
                {activeExperiment.description}
              </p>

              {/* Instrument-Specific Interactive Controls */}
              <div className="mt-8 space-y-6 border-t border-[#171717] pt-6">
                {activeExpId === "liquid" && (
                  <>
                    <LabSlider
                      label="WAVE DISTORTION"
                      value={distortion}
                      min={0.2}
                      max={2.4}
                      step={0.05}
                      onChange={setDistortion}
                    />
                    <LabSlider
                      label="SPECULAR CONTRAST"
                      value={contrast}
                      min={0.6}
                      max={1.8}
                      step={0.05}
                      onChange={setContrast}
                    />
                  </>
                )}

                {activeExpId === "materials" && (
                  <>
                    <div>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A7]">
                        SURFACE SHADER PRESET
                      </span>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {(
                          [
                            { id: "chrome", label: "LIQUID CHROME" },
                            { id: "glass", label: "SMOKED GLASS" },
                            { id: "titanium", label: "TITANIUM" },
                            { id: "wireframe", label: "TOPOLOGY" },
                          ] as const
                        ).map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setMaterialPreset(preset.id)}
                            className={`border px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors ${
                              materialPreset === preset.id
                                ? "border-[#EAE8E3] bg-[#EAE8E3] text-[#050505]"
                                : "border-[#353535] bg-[#050505] text-[#A7A7A7] hover:border-[#A7A7A7] hover:text-[#EAE8E3]"
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <LabSlider
                      label="KEY LIGHT AZIMUTH"
                      value={lightAzimuth}
                      min={0}
                      max={360}
                      step={1}
                      unit="°"
                      onChange={setLightAzimuth}
                    />
                  </>
                )}

                {activeExpId === "procedural" && (
                  <>
                    <LabSlider
                      label="HARMONIC TWIST"
                      value={twist}
                      min={0}
                      max={2.2}
                      step={0.05}
                      onChange={setTwist}
                    />
                    <LabSlider
                      label="MORPH AMPLITUDE"
                      value={morphAmplitude}
                      min={0.1}
                      max={1.4}
                      step={0.05}
                      onChange={setMorphAmplitude}
                    />
                  </>
                )}

                {activeExpId === "typography" && (
                  <p className="border border-[#171717] bg-[#050505] p-4 font-mono text-[11px] leading-relaxed text-[#A7A7A7]">
                    Move pointer horizontally and vertically across the chamber
                    to dynamically warp tracking, slit skew, and tonal outline
                    inversion.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-8 border-t border-[#171717] pt-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A7A7A7]/80">
                {activeExperiment.controlsHint}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

interface LabSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (value: number) => void;
}

function LabSlider({
  label,
  value,
  min,
  max,
  step,
  unit = "",
  onChange,
}: LabSliderProps) {
  return (
    <div>
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em]">
        <span className="text-[#A7A7A7]">{label}</span>
        <span className="text-[#EAE8E3]">
          {value.toFixed(step < 1 ? 2 : 0)}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number.parseFloat(e.target.value))}
        className="mt-2.5 h-[2px] w-full cursor-pointer appearance-none bg-[#353535] accent-[#EAE8E3]"
      />
    </div>
  );
}
