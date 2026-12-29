// "Protected by MetaShield" badge images (PNG) that protected clients can
// share: a square one for posts and a tall one for stories, in two looks.
// The glass shield is the homepage's 3D shield, saved as a picture
// (assets/badge/shield.png), with an orbit passing behind and in front of it.

import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { platformArt } from "@/components/site/PlatformMark";

export type BadgeFormat = "square" | "story";
export type BadgeLook = "sky" | "midnight";

const asset = (path: string) => readFile(join(process.cwd(), "assets", path));

let assetsPromise: Promise<{ fonts: { name: string; data: Buffer; weight: 500; style: "normal" }[]; shield: string }> | null = null;
function assets() {
  assetsPromise ??= (async () => {
    const files = [
      ["Space Grotesk", "SpaceGrotesk-Medium"],
      ["Space Grotesk Ext", "SpaceGrotesk-Medium-Ext"],
      ["DM Sans", "DMSans-Medium"],
      ["DM Sans Ext", "DMSans-Medium-Ext"],
    ];
    const [shield, ...data] = await Promise.all([asset("badge/shield.png"), ...files.map(([, file]) => asset(`fonts/${file}.ttf`))]);
    return {
      shield: `data:image/png;base64,${shield.toString("base64")}`,
      fonts: files.map(([name], i) => ({ name, data: data[i], weight: 500 as const, style: "normal" as const })),
    };
  })();
  return assetsPromise;
}

const DISPLAY = "Space Grotesk, Space Grotesk Ext";
const TEXT = "DM Sans, DM Sans Ext";

const looks = {
  sky: {
    background:
      "radial-gradient(circle at 50% 38%, #ffffff 0%, rgba(255,255,255,0) 46%), linear-gradient(170deg, #bfe3fe 0%, #e4f3ff 52%, #a9d8fc 100%)",
    ink: "#0c1c2f",
    soft: "#3a5069",
    line: "15,116,196",
    shadow: "15,76,128,0.42",
    rule: "rgba(12,28,47,0.14)",
  },
  midnight: {
    background:
      "radial-gradient(circle at 50% 38%, #17598f 0%, rgba(23,89,143,0) 52%), linear-gradient(170deg, #0c2440 0%, #071423 60%, #0a2036 100%)",
    ink: "#ffffff",
    soft: "#b4cbe0",
    line: "150,208,251",
    shadow: "0,0,0,0.6",
    rule: "rgba(255,255,255,0.16)",
  },
} as const;

// Where the logos sit on the two orbits, from the middle of the shield, as a
// share of the width.
const SPOTS = [
  { x: 0.325, y: -0.174, scale: 1.16 },
  { x: -0.347, y: -0.17, scale: 0.94 },
  { x: 0.362, y: 0.164, scale: 0.86 },
  { x: -0.435, y: 0.144, scale: 0.78 },
  { x: -0.225, y: 0.167, scale: 0.78 },
];

/** One half of the orbits around the shield, as a picture. */
function orbit(half: "back" | "front", rgb: string, w: number, h: number): string {
  const arc = (rx: number, ry: number, tilt: number, width: number, strong: number) => {
    const sweep = half === "back" ? 1 : 0;
    return `<path d="M${w / 2 - rx} ${h / 2}A${rx} ${ry} 0 0 ${sweep} ${w / 2 + rx} ${h / 2}" transform="rotate(${tilt} ${w / 2} ${h / 2})" fill="none" stroke="rgb(${rgb})" stroke-opacity="${half === "back" ? strong * 0.6 : strong}" stroke-width="${width}"/>`;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${arc(w * 0.46, w * 0.115, -17, 4, 0.9)}${arc(w * 0.41, w * 0.1, 21, 2.5, 0.55)}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export async function renderBadge(opts: { handle: string; platform: string; since: string; format: BadgeFormat; look?: BadgeLook }) {
  const story = opts.format === "story";
  const c = looks[opts.look ?? "sky"];
  const { fonts, shield } = await assets();
  const W = 1080;
  const H = story ? 1920 : 1080;
  const stageW = story ? 1000 : 860;
  const stageH = story ? 740 : 570;
  const shieldH = story ? 640 : 500;
  const handle = opts.handle.length > 32 ? `${opts.handle.slice(0, 31)}…` : opts.handle;
  // As large as fits on one line.
  const handleSize = Math.max(44, Math.min(story ? 104 : 88, Math.floor((W - 170) / (handle.length * 0.55))));
  // The account's own platform is first, and largest.
  const own = platformArt(opts.platform);
  const others = ["Instagram", "Facebook", "TikTok", "Messenger", "Threads"].map((name) => platformArt(name)!).filter((art) => art.path !== own?.path);
  const tiles = [...(own ? [own] : []), ...others].slice(0, SPOTS.length).map((art, i) => ({
    ...art,
    ...SPOTS[i],
    size: (story ? 104 : 86) * SPOTS[i].scale,
  }));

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
          padding: story ? "250px 72px 270px" : "46px 64px 48px",
          fontFamily: TEXT,
          fontWeight: 500,
          color: c.ink,
          backgroundImage: c.background,
        }}
      >
        <div style={{ position: "relative", width: stageW, height: stageH, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              position: "absolute",
              left: stageW * 0.2,
              bottom: story ? -26 : -14,
              width: stageW * 0.6,
              height: stageH * 0.17,
              display: "flex",
              backgroundImage: `radial-gradient(ellipse at 50% 50%, rgba(${c.shadow}) 0%, rgba(${c.shadow.slice(0, c.shadow.lastIndexOf(","))},0) 68%)`,
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={orbit("back", c.line, stageW, stageH)} width={stageW} height={stageH} style={{ position: "absolute", top: 0, left: 0 }} alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shield} width={Math.round(shieldH * 0.833)} height={shieldH} alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={orbit("front", c.line, stageW, stageH)} width={stageW} height={stageH} style={{ position: "absolute", top: 0, left: 0 }} alt="" />
          {tiles.map((t) => (
            <div
              key={t.background}
              style={{
                position: "absolute",
                left: stageW / 2 + t.x * stageW - t.size / 2,
                top: stageH / 2 + t.y * stageW - t.size / 2,
                width: t.size,
                height: t.size,
                borderRadius: t.size * 0.28,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: t.background,
                boxShadow: "0 22px 44px -12px rgba(12,28,47,0.55)",
              }}
            >
              <svg width={t.size * 0.54} height={t.size * 0.54} viewBox="0 0 24 24" fill="#ffffff">
                <path d={t.path} />
              </svg>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: story ? 40 : 14 }}>
          <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: handleSize, letterSpacing: -handleSize * 0.045, lineHeight: 1.1 }}>{handle}</div>
          <div style={{ display: "flex", marginTop: story ? 22 : 12, gap: story ? 13 : 11, fontSize: story ? 50 : 42, color: c.soft }}>
            Protected by <span style={{ color: c.ink }}>MetaShield</span>
          </div>
        </div>

        {story ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 24, fontSize: 36, color: c.soft }}>
            {["Checked every month by a real team", "Recovery included if it's hacked or suspended"].map((x) => (
              <div key={x} style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <svg width="38" height="38" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6 9 17l-5-5" stroke={`rgb(${c.line})`} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {x}
              </div>
            ))}
          </div>
        ) : null}

        <div
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `2px solid ${c.rule}`,
            paddingTop: story ? 38 : 26,
            fontSize: story ? 34 : 28,
          }}
        >
          <div style={{ display: "flex", color: c.soft }}>Since {opts.since}</div>
          <div style={{ display: "flex" }}>metashield.online</div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts },
  );
}
