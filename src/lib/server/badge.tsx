// "Protected by MetaShield" badge images (PNG) that protected clients can
// share: a square one for posts and a tall one for stories. Drawn like a
// security certificate: deep navy, a fine engraved rosette (the pattern on
// banknotes and certificates), and a shield seal in the middle.

import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export type BadgeFormat = "square" | "story";

let fontsPromise: Promise<{ name: string; data: Buffer; weight: 500 | 600 | 700; style: "normal" }[]> | null = null;
function fonts() {
  fontsPromise ??= Promise.all(
    ([
      ["Geist-Medium.ttf", 500],
      ["Geist-SemiBold.ttf", 600],
      ["Geist-Bold.ttf", 700],
    ] as const).map(async ([file, weight]) => ({
      name: "Geist",
      data: await readFile(join(process.cwd(), "assets/fonts", file)),
      weight,
      style: "normal" as const,
    })),
  );
  return fontsPromise;
}

// Engraved rosette: layered hypotrochoids, as on banknotes.
function rosette(size: number): string {
  const c = size / 2;
  const curve = (R: number, r: number, d: number, scale: number, steps = 2400) => {
    const k = (R - r) / r;
    const turns = r / gcd(R, r);
    let p = "";
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2 * turns;
      const x = c + scale * ((R - r) * Math.cos(t) + d * Math.cos(k * t));
      const y = c + scale * ((R - r) * Math.sin(t) - d * Math.sin(k * t));
      p += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return p;
  };
  const s = size / 2 / 100;
  // Lobes = R / gcd(R, r): many fine loops read as engraving.
  const layers = [
    { d: curve(96, 26, 36, s * 0.97, 6000), o: 0.16, c: "#c7d4ff" },
    { d: curve(90, 25, 28, s * 0.8, 4000), o: 0.14, c: "#7ee2b8" },
    { d: curve(72, 20, 22, s * 0.7, 4000), o: 0.12, c: "#c7d4ff" },
  ];
  const rings = [0.99, 0.6, 0.58]
    .map((f, i) => `<circle cx="${c}" cy="${c}" r="${(size / 2) * f}" fill="none" stroke="#c7d4ff" stroke-opacity="${i ? 0.12 : 0.16}" stroke-width="${i ? 1 : 1.5}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${layers
    .map((l) => `<path d="${l.d}" fill="none" stroke="${l.c}" stroke-opacity="${l.o}" stroke-width="1"/>`)
    .join("")}${rings}</svg>`;
}
function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
const rosetteCache = new Map<number, string>();
function rosetteDataUri(size: number) {
  if (!rosetteCache.has(size)) rosetteCache.set(size, `data:image/svg+xml;base64,${Buffer.from(rosette(size)).toString("base64")}`);
  return rosetteCache.get(size)!;
}

function Shield({ size, check = true }: { size: number; check?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2.4 4.2 5.8v5.9c0 5 3.3 8.7 7.8 9.9 4.5-1.2 7.8-4.9 7.8-9.9V5.8L12 2.4Z" fill="#ffffff" fillOpacity="0.1" stroke="#ffffff" strokeWidth="1.3" strokeLinejoin="round" />
      {check ? <path d="m8.4 12.3 2.5 2.5 4.8-5.1" stroke="#7ee2b8" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /> : null}
    </svg>
  );
}

export async function renderBadge(opts: { handle: string; platform: string; since: string; format: BadgeFormat }) {
  const story = opts.format === "story";
  const W = 1080;
  const H = story ? 1920 : 1080;
  const seal = story ? 500 : 430;
  const handle = opts.handle.length > 26 ? `${opts.handle.slice(0, 25)}…` : opts.handle;
  const handleSize = handle.length > 18 ? (story ? 64 : 54) : story ? 80 : 66;

  return new ImageResponse(
    (
      <div
        style={{
          width: W,
          height: H,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          padding: story ? "120px 90px 130px" : "70px 80px 66px",
          fontFamily: "Geist",
          color: "#ffffff",
          backgroundColor: "#0b1638",
          backgroundImage:
            "radial-gradient(circle at 18% 0%, rgba(61,104,224,0.55) 0%, rgba(11,22,56,0) 55%), radial-gradient(circle at 100% 100%, rgba(126,226,184,0.14) 0%, rgba(11,22,56,0) 45%)",
          position: "relative",
        }}
      >
        {/* Certificate frame */}
        <div
          style={{
            position: "absolute",
            top: story ? 48 : 34,
            left: story ? 48 : 34,
            right: story ? 48 : 34,
            bottom: story ? 48 : 34,
            border: "1.5px solid rgba(199,212,255,0.18)",
            borderRadius: 44,
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: story ? 60 : 46,
            left: story ? 60 : 46,
            right: story ? 60 : 46,
            bottom: story ? 60 : 46,
            border: "1px solid rgba(199,212,255,0.08)",
            borderRadius: 34,
            display: "flex",
          }}
        />

        {/* Top line: brand and date */}
        <div style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundImage: "linear-gradient(135deg, #3d68e0 0%, #1b3a8c 100%)",
                border: "1px solid rgba(255,255,255,0.2)",
              }}
            >
              <Shield size={34} check={false} />
            </div>
            <div style={{ display: "flex", fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>MetaShield</div>
          </div>
          <div style={{ display: "flex", fontSize: 24, fontWeight: 500, color: "#aebee8" }}>Verified · {opts.since}</div>
        </div>

        {/* Seal */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ position: "relative", width: seal + 220, height: seal + 220, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={rosetteDataUri(seal + 220)} width={seal + 220} height={seal + 220} style={{ position: "absolute", top: 0, left: 0 }} alt="" />
            <div
              style={{
                width: seal,
                height: seal,
                borderRadius: 9999,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundImage: "linear-gradient(140deg, #7ee2b8 0%, #5f86e8 45%, #2d55c4 100%)",
                boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
              }}
            >
              <div
                style={{
                  width: seal - 22,
                  height: seal - 22,
                  borderRadius: 9999,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundImage: "radial-gradient(circle at 35% 25%, #2a4fb8 0%, #14275f 60%, #0c1842 100%)",
                  border: "2px solid rgba(255,255,255,0.12)",
                }}
              >
                <div
                  style={{
                    width: seal - 70,
                    height: seal - 70,
                    borderRadius: 9999,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1.5px dashed rgba(199,212,255,0.28)",
                  }}
                >
                  <Shield size={Math.round(seal * 0.5)} />
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", marginTop: story ? 10 : -20, fontSize: story ? 30 : 26, fontWeight: 600, color: "#7ee2b8", letterSpacing: 6 }}>
            PROTECTED ACCOUNT
          </div>
          <div style={{ display: "flex", marginTop: 14, fontSize: handleSize, fontWeight: 700, letterSpacing: -1.5, lineHeight: 1.05 }}>{handle}</div>
          <div style={{ display: "flex", marginTop: 14, fontSize: story ? 32 : 28, fontWeight: 500, color: "#c7d4ff" }}>
            {opts.platform} · monitored and protected by MetaShield
          </div>
          {story ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, marginTop: 64 }}>
              {["Monthly security checks by a real team", "Recovery included if it's ever hacked or suspended"].map((x) => (
                <div
                  key={x}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    padding: "18px 30px",
                    borderRadius: 9999,
                    backgroundColor: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(199,212,255,0.16)",
                    fontSize: 30,
                    fontWeight: 500,
                    color: "#e6ecff",
                  }}
                >
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                    <path d="M20 6 9 17l-5-5" stroke="#7ee2b8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {x}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* Bottom line */}
        <div style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 24, color: "#aebee8" }}>
          <div style={{ display: "flex", fontWeight: 500 }}>Account protection & recovery</div>
          <div style={{ display: "flex", fontWeight: 700, color: "#ffffff" }}>metashield.online</div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await fonts() },
  );
}
