"use client";

export function HeroFallbackVisual() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#050505]"
    >
      {/* Atmospheric metallic radial light */}
      <div className="absolute h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle_at_35%_35%,rgba(234,232,227,0.18),rgba(167,167,167,0.06)_38%,rgba(10,10,10,0.85)_68%,transparent_75%)] blur-2xl" />

      {/* Architectural geometric fallback sculpture */}
      <svg
        viewBox="0 0 600 600"
        className="relative h-[74vh] max-h-[640px] w-[74vh] max-w-[640px] opacity-85"
        fill="none"
      >
        <defs>
          <radialGradient id="chromeSphere" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#EAE8E3" stopOpacity="0.9" />
            <stop offset="28%" stopColor="#A5A5A5" stopOpacity="0.45" />
            <stop offset="65%" stopColor="#141414" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#080808" stopOpacity="1" />
          </radialGradient>
          <linearGradient id="silverRing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EAE8E3" stopOpacity="0.7" />
            <stop offset="50%" stopColor="#242424" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#A5A5A5" stopOpacity="0.6" />
          </linearGradient>
        </defs>

        <circle
          cx="300"
          cy="300"
          r="245"
          stroke="#242424"
          strokeWidth="1"
          strokeDasharray="4 8"
        />
        <ellipse
          cx="300"
          cy="300"
          rx="235"
          ry="90"
          transform="rotate(-24 300 300)"
          stroke="url(#silverRing)"
          strokeWidth="1.4"
        />
        <ellipse
          cx="300"
          cy="300"
          rx="215"
          ry="110"
          transform="rotate(34 300 300)"
          stroke="url(#silverRing)"
          strokeWidth="1.1"
        />
        <circle cx="300" cy="300" r="132" fill="url(#chromeSphere)" />
        <polygon
          points="300,152 405,300 300,448 195,300"
          stroke="#EAE8E3"
          strokeOpacity="0.28"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
