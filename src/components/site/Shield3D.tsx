"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Where each logo sits until the 3D scene starts (and for good, if the
// browser has no WebGL): offsets from the centre, in % of the scene.
const REST: [number, number, number][] = [
  [-34, -24, 0],
  [36, -18, 0],
  [30, 27, 0],
  [-36, 20, 1],
  [4, -40, 1],
];

// Where each logo starts on its ring. Spaced so that no two ever overlap.
const PHASES = [0, 1.7, 2.094, 3.7, 4.189];

/**
 * Hero shield with platform logos in orbit. The flat SVG is in the HTML, so
 * something is on screen at once; the WebGL code loads when the page is idle.
 */
export function Shield3D({ logos }: { logos: ReactNode[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const nodes = useRef<(HTMLSpanElement | null)[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let stop: (() => void) | null = null;
    let cancelled = false;
    const start = async () => {
      const { startShield } = await import("./shield-scene");
      if (cancelled || !canvas.current) return;
      const orbit = nodes.current.flatMap((el, i) =>
        el ? [{ el, ring: (i % 2) as 0 | 1, phase: PHASES[i] ?? i }] : [],
      );
      stop = startShield(canvas.current, orbit, () => setReady(true));
    };
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(start, { timeout: 1200 })
      : window.setTimeout(start, 200);
    // macOS can take the graphics card away (sleep, switching GPU, too many
    // tabs). Show the flat shield until it's back, then start again.
    const el = canvas.current;
    const onLost = (e: Event) => {
      e.preventDefault();
      stop?.();
      stop = null;
      setReady(false);
    };
    el?.addEventListener("webglcontextlost", onLost);
    el?.addEventListener("webglcontextrestored", start);
    return () => {
      cancelled = true;
      el?.removeEventListener("webglcontextlost", onLost);
      el?.removeEventListener("webglcontextrestored", start);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle as number);
      else window.clearTimeout(idle as number);
      stop?.();
    };
  }, []);

  return (
    <div className="relative isolate mx-auto aspect-square w-full max-w-[38rem]" aria-hidden="true">
      <div className="absolute inset-x-[24%] bottom-[7%] h-[9%] rounded-[100%] bg-brand-700/25 blur-2xl" />
      <svg
        viewBox="0 0 34 34"
        className={`absolute inset-0 z-[1] h-full w-full transition-opacity duration-500 ${ready ? "opacity-0" : ""}`}
      >
        <defs>
          <linearGradient id="shield-poster" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#96d0fb" />
            <stop offset="1" stopColor="#0f74c4" />
          </linearGradient>
        </defs>
        <path
          d="M17 7.4c3.6 2.1 8 2.7 8 2.7.3 3.7 0 6.9 0 6.9-.6 6.6-8 10-8 10s-7.4-3.4-8-10c0 0-.3-3.2 0-6.9 0 0 4.4-.6 8-2.7Z"
          fill="url(#shield-poster)"
          stroke="#c3e4fd"
          strokeWidth=".9"
        />
        <path d="m13.9 17.3 2.2 2.3 4.3-5" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <canvas
        ref={canvas}
        className={`absolute inset-0 z-[1] h-full w-full transition-opacity duration-700 ${ready ? "" : "opacity-0"}`}
      />
      {logos.map((logo, i) => (
        <span
          key={i}
          ref={(el) => {
            nodes.current[i] = el;
          }}
          className="orbit-logo"
          style={{ left: ready ? undefined : `${50 + REST[i][0]}%`, top: ready ? undefined : `${50 + REST[i][1]}%` }}
        >
          {logo}
        </span>
      ))}
    </div>
  );
}
