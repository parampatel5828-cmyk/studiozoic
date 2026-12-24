"use client";

interface StudioEmblemProps {
  className?: string;
  animated?: boolean;
}

export function StudioEmblem({
  className = "h-7 w-7",
  animated = false,
}: StudioEmblemProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="studiozoicChrome" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EAE8E3" />
          <stop offset="50%" stopColor="#A7A7A7" />
          <stop offset="100%" stopColor="#353535" />
        </linearGradient>
      </defs>

      <circle
        cx="32"
        cy="32"
        r="27"
        stroke="url(#studiozoicChrome)"
        strokeWidth="1.2"
        strokeDasharray="6 4"
        className={animated ? "origin-center animate-emblem-slow" : undefined}
      />
      <polygon
        points="32,10 51,43 13,43"
        stroke="#EAE8E3"
        strokeOpacity="0.85"
        strokeWidth="1.25"
      />
      <polygon
        points="32,54 51,21 13,21"
        stroke="#A7A7A7"
        strokeOpacity="0.55"
        strokeWidth="1"
      />
      <circle cx="32" cy="32" r="4.5" fill="#EAE8E3" />
    </svg>
  );
}
