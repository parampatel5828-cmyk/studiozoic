"use client";

export function GrainOverlay() {
  return (
    <>
      <div
        aria-hidden="true"
        className="film-grain pointer-events-none fixed inset-0 z-50 opacity-[0.035] mix-blend-overlay"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 bg-[radial-gradient(circle_at_50%_20%,transparent_45%,rgba(8,8,8,0.68)_100%)]"
      />
    </>
  );
}
