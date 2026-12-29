// The hero shield: a small WebGL scene with no 3D library behind it.
// Loaded on demand by Shield3D.tsx. Colours are the sky, ink and signal
// tokens from site-theme.css, as linear-ish RGB.

export type OrbitNode = { el: HTMLElement; ring: 0 | 1; phase: number };

const VERT = `
attribute vec3 p; attribute vec3 n; attribute float k;
uniform mat3 R; uniform vec2 S; uniform float D;
varying vec3 vN, vP, vO; varying float vK;
void main(){
  vec3 q = R * p; float w = (D - q.z) / D;
  vN = R * n; vP = q; vO = p; vK = k;
  gl_Position = vec4(q.xy * S, -q.z / 60.0 * w, w);
}`;

const FRAG = `
precision highp float;
varying vec3 vN, vP, vO; varying float vK;
uniform float T, D;
float seg(vec2 p, vec2 a, vec2 b){
  vec2 u = p - a, v = b - a;
  return length(u - v * clamp(dot(u, v) / dot(v, v), 0.0, 1.0));
}
float tick(vec2 p){
  return min(seg(p, vec2(-3.1, -0.3), vec2(-0.9, -2.6)), seg(p, vec2(-0.9, -2.6), vec2(3.4, 2.4)));
}
float box(vec3 r, vec3 d, float a, float b){ return smoothstep(a, b, dot(r, normalize(d))); }
vec3 env(vec3 r){
  vec3 c = mix(vec3(0.10, 0.36, 0.62), vec3(0.80, 0.93, 1.0), smoothstep(-0.7, 0.9, r.y));
  c += vec3(1.0) * box(r, vec3(-0.6, 0.75, 0.55), 0.80, 0.93) * 1.1;
  c += vec3(0.85, 0.95, 1.0) * box(r, vec3(0.9, 0.35, 0.35), 0.88, 0.97) * 0.7;
  c += vec3(1.0, 0.52, 0.26) * box(r, vec3(0.75, -0.65, 0.3), 0.80, 0.98) * 0.95;
  return c;
}
void main(){
  vec3 V = normalize(vec3(0.0, 0.0, D) - vP);
  if (vK > 0.5) {
    float depth = smoothstep(-14.0, 14.0, vP.z);
    gl_FragColor = vec4(mix(vec3(0.62, 0.83, 0.98), vec3(0.18, 0.61, 0.92), depth), 1.0) * mix(0.35, 0.95, depth);
    return;
  }
  vec3 N = normalize(vN);
  float front = step(0.0, vO.z);
  float d = tick(vec2(vO.x * mix(-1.0, 1.0, front), vO.y));
  float mark = 1.0 - smoothstep(0.80, 0.90, d);
  float edge = smoothstep(0.62, 0.80, d) * mark;
  N = normalize(N + edge * vec3(0.0, 0.5, 0.0));

  float f = 0.05 + 0.95 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
  vec3 refl = env(reflect(-V, N));
  vec3 thru = env(refract(-V, N, 0.72));
  float dif = max(dot(N, normalize(vec3(-0.4, 0.8, 0.65))), 0.0);

  vec3 glass = mix(vec3(0.05, 0.36, 0.70), vec3(0.36, 0.74, 0.99), smoothstep(-9.0, 9.0, vO.y + vO.x * 0.4));
  vec3 c = glass * (0.50 + 0.55 * dif) + thru * vec3(0.10, 0.20, 0.27);
  c = mix(c, refl, clamp(f + 0.10, 0.0, 1.0));

  float sweep = vO.x * 0.55 + vO.y - (mod(T * 7.0, 44.0) - 14.0);
  c += vec3(0.55, 0.80, 1.0) * exp(-sweep * sweep * 0.55) * 0.42;

  vec3 white = vec3(0.90, 0.96, 1.0) * (0.72 + 0.34 * dif) + refl * 0.08;
  c = mix(c, white, mark);
  c *= 1.0 - 0.28 * smoothstep(0.90, 1.7, d) * (1.0 - smoothstep(1.7, 2.6, d)) * (1.0 - mark) * 0.6;
  gl_FragColor = vec4(c, 1.0);
}`;

type Vec3 = [number, number, number];

function outline(count: number): [number, number][] {
  // Right half of the logo shield, sampled finely, then mirrored.
  const right: [number, number][] = [];
  const quad = (a: number[], b: number[], c: number[]) => {
    for (let i = 0; i < 40; i++) {
      const t = i / 40, u = 1 - t;
      right.push([0, 1].map((k) => u * u * a[k] + 2 * u * t * b[k] + t * t * c[k]) as [number, number]);
    }
  };
  quad([0, 9.6], [3.6, 7.5], [8, 6.9]);
  quad([8, 6.9], [8.3, 3.2], [8, 0]);
  quad([8, 0], [7.4, -6.6], [0, -10]);
  const pts = [...right, ...right.slice(1).reverse().map(([x, y]) => [-x, y] as [number, number])];

  // Even spacing by arc length, then a light smooth to round the corners.
  const len = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1], b = pts[i % pts.length];
    len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  let out: [number, number][] = [];
  for (let i = 0, j = 0; i < count; i++) {
    const target = (i / count) * len[pts.length];
    while (len[j + 1] < target) j++;
    const t = (target - len[j]) / (len[j + 1] - len[j] || 1);
    const a = pts[j], b = pts[(j + 1) % pts.length];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  for (let pass = 0; pass < 5; pass++) {
    out = out.map((p, i) => {
      const a = out[(i + count - 1) % count], b = out[(i + 1) % count];
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
    });
  }
  return out;
}

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

const RING = 13.6;
// Orbit planes: tilt about X, then about Z.
const TILTS: [number, number][] = [
  [1.22, 0.36],
  [1.34, -0.46],
];

function onRing(ring: number, a: number, r = RING): Vec3 {
  const [tx, tz] = TILTS[ring];
  const x = Math.cos(a) * r, y0 = Math.sin(a) * r;
  const y = y0 * Math.cos(tx), z = y0 * Math.sin(tx);
  return [x * Math.cos(tz) - y * Math.sin(tz), x * Math.sin(tz) + y * Math.cos(tz), z];
}

function buildMesh() {
  const data: number[] = [];
  const index: number[] = [];
  const grid = (rows: number, cols: number, kind: number, at: (r: number, c: number) => Vec3) => {
    const base = data.length / 7;
    const P: Vec3[][] = [];
    for (let r = 0; r < rows; r++) P.push(Array.from({ length: cols }, (_, c) => at(r, c)));
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const du = sub(P[r][(c + 1) % cols], P[r][(c + cols - 1) % cols]);
        const dv = sub(P[Math.min(r + 1, rows - 1)][c], P[Math.max(r - 1, 0)][c]);
        data.push(...P[r][c], ...unit(cross(dv, du)), kind);
      }
    for (let r = 0; r < rows - 1; r++)
      for (let c = 0; c < cols; c++) {
        const a = base + r * cols + c, b = base + r * cols + ((c + 1) % cols);
        index.push(a, a + cols, b, b, a + cols, b + cols);
      }
  };

  // Cross-section from the centre of the front face to the rim: [scale, z].
  const front: [number, number][] = [];
  for (let i = 0; i <= 10; i++) {
    const s = 0.0005 + (i / 10) * 0.7595;
    front.push([s, 1.25 + 0.55 * (1 - (s / 0.76) ** 2)]);
  }
  front.push([0.775, 1.24], [0.79, 1.4], [0.81, 1.72], [0.835, 1.86], [0.87, 1.88], [0.91, 1.8], [0.945, 1.6], [0.975, 1.25], [0.992, 0.8], [1, 0.3]);
  const profile = [...front, ...front.map(([s, z]) => [s, -z] as [number, number]).reverse()];
  const N = 144;
  const edge = outline(N);
  grid(profile.length, N, 0, (r, c) => {
    // Outline runs clockwise; go the other way so normals face out.
    const [x, y] = edge[(N - c) % N];
    return [x * profile[r][0], y * profile[r][0], profile[r][1]];
  });

  for (let ring = 0; ring < 2; ring++)
    grid(7, 128, 1, (r, c) => {
      const a = (c / 128) * Math.PI * 2, b = (r / 6) * Math.PI * 2;
      const p = onRing(ring, a, RING + Math.cos(b) * 0.055);
      return [p[0], p[1] + Math.sin(b) * 0.055, p[2]];
    });

  return { data: new Float32Array(data), index: new Uint16Array(index) };
}

/** Starts the scene. Returns a cleanup function, or null without WebGL. */
export function startShield(
  canvas: HTMLCanvasElement,
  nodes: OrbitNode[],
  onReady: () => void,
): (() => void) | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, powerPreference: "low-power" });
  if (!gl) return null;

  const program = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const mesh = buildMesh();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
  let offset = 0;
  for (const [name, size] of [["p", 3], ["n", 3], ["k", 1]] as const) {
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 28, offset);
    offset += size * 4;
  }
  gl.enable(gl.DEPTH_TEST);
  const u = (name: string) => gl.getUniformLocation(program, name);
  const uR = u("R"), uS = u("S"), uD = u("D"), uT = u("T");

  const D = 52; // camera distance
  const VIEW = 15.8; // half-width of the scene in model units
  gl.uniform1f(uD, D);

  let size = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  const resize = () => {
    size = canvas.clientWidth;
    canvas.width = canvas.height = Math.round(size * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uS, 1 / VIEW, 1 / VIEW);
  };

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let yaw = 0, pitch = 0, aimYaw = 0, aimPitch = 0;
  let frame = 0, last = 0, time = 0, slow = 0, frames = 0, skip = false, half = false;

  const draw = () => {
    yaw += (aimYaw - yaw) * 0.06;
    pitch += (aimPitch - pitch) * 0.06;
    const ry = -0.42 + Math.sin(time * 0.55) * 0.34 + yaw;
    const rx = 0.1 + Math.sin(time * 0.4) * 0.05 + pitch;
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    // R = Rx * Ry, column-major
    const R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
    gl.uniformMatrix3fv(uR, false, R);
    gl.uniform1f(uT, time);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0);

    for (const { el, ring, phase } of nodes) {
      const p = onRing(ring, phase + time * 0.18);
      const x = R[0] * p[0] + R[3] * p[1] + R[6] * p[2];
      const y = R[1] * p[0] + R[4] * p[1] + R[7] * p[2];
      const z = R[2] * p[0] + R[5] * p[1] + R[8] * p[2];
      const w = (D - z) / D;
      const px = (x / w / VIEW) * (size / 2), py = (-y / w / VIEW) * (size / 2);
      const near = (z + RING) / (2 * RING);
      el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) scale(${(0.66 + near * 0.42).toFixed(3)})`;
      el.style.zIndex = z > 0 ? "2" : "0";
      el.style.opacity = (0.55 + near * 0.45).toFixed(2);
    }
  };

  const loop = (now: number) => {
    const dt = Math.min(now - last, 100);
    last = now;
    time += dt / 1000;
    skip = half && !skip;
    if (!skip) draw();
    // Only a run of slow frames counts: a passing hiccup is forgiven. A weak
    // GPU gets fewer pixels, then half the frames. It never stops moving.
    if (++frames > 10) slow = dt > 45 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24) {
      slow = 0;
      if (dpr > 1) {
        dpr = 1;
        resize();
      } else half = true;
    }
    frame = requestAnimationFrame(loop);
  };
  let visible = false;
  const sync = () => {
    const run = visible && !document.hidden && !still;
    if (run && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    aimYaw = (e.clientX / window.innerWidth - 0.5) * 0.5;
    aimPitch = (e.clientY / window.innerHeight - 0.5) * 0.28;
  };
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const ro = new ResizeObserver(() => {
    resize();
    draw();
  });
  resize();
  draw();
  io.observe(canvas);
  ro.observe(canvas);
  document.addEventListener("visibilitychange", sync);
  if (!still) window.addEventListener("pointermove", onPointer, { passive: true });
  onReady();

  return () => {
    cancelAnimationFrame(frame);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("pointermove", onPointer);
    for (const { el } of nodes) el.style.transform = el.style.opacity = el.style.zIndex = "";
  };
}
