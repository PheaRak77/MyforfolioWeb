import { useEffect, useRef, useState } from "react";
import VerifiedBadge from "./VerifiedBadge";
import { useTheme } from "../context/ThemeContext";

const VERTEX_SHADER_SRC = `
  attribute vec2 aPos;
  attribute vec2 aUv;
  attribute vec3 aDent;

  varying vec2 vUv;
  varying vec3 vDent;

  void main() {
    vUv = aUv;
    vDent = aDent;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SRC = `
  precision mediump float;

  uniform sampler2D uTex;
  uniform vec2 uTexelSize;
  uniform vec2 uLightShift;
  uniform float uIsDark;

  varying vec2 vUv;
  varying vec3 vDent;

  float sampleAlpha(vec2 uv) {
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
    return texture2D(uTex, uv).a;
  }

  void main() {
    vec4 data = texture2D(uTex, vUv);
    float alpha = data.a;

    // Soft 3D contact shadow that stretches & wobbles along with the jelly mesh
    vec2 shadowOffset = vec2(uTexelSize.x * 3.0, uTexelSize.y * 8.5);
    vec2 blurStep = uTexelSize * 4.5;
    vec2 sUv = vUv - shadowOffset;

    float sh = sampleAlpha(sUv) * 0.34;
    sh += sampleAlpha(sUv + vec2(blurStep.x, 0.0)) * 0.165;
    sh += sampleAlpha(sUv - vec2(blurStep.x, 0.0)) * 0.165;
    sh += sampleAlpha(sUv + vec2(0.0, blurStep.y)) * 0.165;
    sh += sampleAlpha(sUv - vec2(0.0, blurStep.y)) * 0.165;

    float shadowStrength = mix(0.24, 0.62, uIsDark);
    float shadowA = sh * shadowStrength;
    vec3 shadowCol = mix(vec3(0.07, 0.11, 0.32), vec3(0.01, 0.02, 0.09), uIsDark);

    if (alpha <= 0.004) {
      if (shadowA <= 0.003) discard;
      gl_FragColor = vec4(shadowCol * shadowA, shadowA);
      return;
    }

    // Reconstruct inflated pillow normal + live interactive poke/squish dent normal
    vec2 baseN = data.rg * 2.0 - 1.0;
    float height = data.b;

    vec2 perturbedXY = baseN + vDent.xy * 0.95;
    float nz = sqrt(max(0.08, 1.0 - min(0.92, dot(perturbedXY, perturbedXY))));
    vec3 N = normalize(vec3(perturbedXY, nz));

    // Studio 3-point glossy vinyl/jelly lighting (matching React Bits Elastic Mesh)
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 L1 = normalize(vec3(-0.46 + uLightShift.x * 0.28, 0.64 + uLightShift.y * 0.24, 0.86));
    vec3 L2 = normalize(vec3(0.58, -0.52, 0.56));
    vec3 L3 = normalize(vec3(-0.15, -0.82, 0.45));

    // Wrapped diffuse for plump balloon volume
    float diff1 = max(dot(N, L1), 0.0);
    float wrapDiff = clamp(dot(N, L1) * 0.62 + 0.38, 0.0, 1.0);
    float fillDiff = max(dot(N, L2), 0.0);
    float bounceDiff = max(dot(N, L3), 0.0);

    // Dual-lobe glossy specular (crisp wet highlight + broad silicone sheen)
    vec3 H1 = normalize(L1 + V);
    float specSharp = pow(max(dot(N, H1), 0.0), 42.0);
    float specBroad = pow(max(dot(N, H1), 0.0), 10.0);

    vec3 H2 = normalize(L2 + V);
    float specRim = pow(max(dot(N, H2), 0.0), 18.0);

    // Fresnel edge curve + puffed thickness occlusion
    float fresnel = pow(1.0 - max(N.z, 0.0), 2.4);
    float domeAO = mix(0.58, 1.0, smoothstep(0.0, 0.42, height));

    // Cobalt / Royal Indigo-Blue inflatable palette (vibrant on both dark & light themes)
    vec3 deepEdge = vec3(0.075, 0.125, 0.58);
    vec3 midBody  = vec3(0.195, 0.315, 0.965);
    vec3 crownCol = vec3(0.355, 0.505, 1.00);

    vec3 baseCol = mix(deepEdge, midBody, smoothstep(0.06, 0.58, height));
    baseCol = mix(baseCol, crownCol, smoothstep(0.55, 1.0, height) * 0.52);

    vec3 col = baseCol * (0.44 + 0.72 * wrapDiff) * domeAO;

    // Subtle royal-blue rim & bottom fill bounce so rounded bottom feels plush
    col += vec3(0.18, 0.30, 0.95) * fillDiff * 0.22;
    col += vec3(0.14, 0.24, 0.85) * bounceDiff * 0.12;
    col += vec3(0.32, 0.48, 1.00) * fresnel * 0.28;

    // Crisp glossy wet highlights along upper-left inflated ridge
    col += vec3(0.68, 0.80, 1.00) * specBroad * 0.28;
    col += vec3(0.92, 0.96, 1.00) * specSharp * 0.88;
    col += vec3(0.45, 0.62, 1.00) * specRim * 0.16;

    // Subtle subsurface glow when pressed/squished inward
    float pressGlow = clamp(-vDent.z * 0.25, 0.0, 0.18);
    col += vec3(0.28, 0.48, 1.00) * pressGlow;

    // Slightly darken outermost anti-aliased edge for crisp balloon bevel
    float rimDark = mix(0.84, 1.0, smoothstep(0.0, 0.18, height));
    col *= rimDark;

    // Premultiplied alpha composite: glossy letter OVER soft contact shadow
    vec3 outRgb = col * alpha + shadowCol * shadowA * (1.0 - alpha);
    float outA = alpha + shadowA * (1.0 - alpha);
    gl_FragColor = vec4(outRgb, outA);
  }
`;

const INF = 1e12;

/**
 * Exact O(n) 1D squared Euclidean Distance Transform (Felzenszwalb & Huttenlocher).
 */
function edt1d(f, n, out, v, z) {
  let k = 0;
  v[0] = 0;
  z[0] = -INF;
  z[1] = INF;

  for (let q = 1; q < n; q += 1) {
    let s =
      (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k -= 1;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k += 1;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF;
  }

  k = 0;
  for (let q = 0; q < n; q += 1) {
    while (z[k + 1] < q) k += 1;
    const dx = q - v[k];
    out[q] = dx * dx + f[v[k]];
  }
}

/**
 * Exact O(W*H) 2D Euclidean Distance Transform from binary seeds.
 */
function computeInsideEDT(alphaBytes, w, h) {
  const size = w * h;
  const grid = new Float32Array(size);
  for (let i = 0; i < size; i += 1) {
    // Outside pixels (alpha < 128) are 0-distance boundary seeds
    grid[i] = alphaBytes[i * 4 + 3] >= 128 ? INF : 0;
  }

  const maxDim = Math.max(w, h);
  const f = new Float32Array(maxDim);
  const out = new Float32Array(maxDim);
  const v = new Int32Array(maxDim);
  const z = new Float32Array(maxDim + 1);

  // Transform columns
  for (let x = 0; x < w; x += 1) {
    for (let y = 0; y < h; y += 1) {
      f[y] = grid[y * w + x];
    }
    edt1d(f, h, out, v, z);
    for (let y = 0; y < h; y += 1) {
      grid[y * w + x] = out[y];
    }
  }

  // Transform rows
  for (let y = 0; y < h; y += 1) {
    const rowOff = y * w;
    for (let x = 0; x < w; x += 1) {
      f[x] = grid[rowOff + x];
    }
    edt1d(f, w, out, v, z);
    for (let x = 0; x < w; x += 1) {
      grid[rowOff + x] = Math.sqrt(out[x]);
    }
  }

  return grid;
}

/**
 * Separable 5-tap Gaussian blur to round the medial axis into a smooth pillow dome.
 */
function smoothHeightfield(src, w, h, passes = 3) {
  let a = src;
  let b = new Float32Array(w * h);

  for (let p = 0; p < passes; p += 1) {
    // Horizontal pass
    for (let y = 0; y < h; y += 1) {
      const row = y * w;
      for (let x = 0; x < w; x += 1) {
        const xm2 = x > 1 ? x - 2 : 0;
        const xm1 = x > 0 ? x - 1 : 0;
        const xp1 = x + 1 < w ? x + 1 : w - 1;
        const xp2 = x + 2 < w ? x + 2 : w - 1;
        b[row + x] =
          a[row + xm2] * 0.06 +
          a[row + xm1] * 0.24 +
          a[row + x] * 0.4 +
          a[row + xp1] * 0.24 +
          a[row + xp2] * 0.06;
      }
    }
    // Vertical pass
    for (let y = 0; y < h; y += 1) {
      const ym2 = (y > 1 ? y - 2 : 0) * w;
      const ym1 = (y > 0 ? y - 1 : 0) * w;
      const y0 = y * w;
      const yp1 = (y + 1 < h ? y + 1 : h - 1) * w;
      const yp2 = (y + 2 < h ? y + 2 : h - 1) * w;
      for (let x = 0; x < w; x += 1) {
        a[y0 + x] =
          b[ym2 + x] * 0.06 +
          b[ym1 + x] * 0.24 +
          b[y0 + x] * 0.4 +
          b[yp1 + x] * 0.24 +
          b[yp2 + x] * 0.06;
      }
    }
  }

  return a;
}

/**
 * Renders the text into an offscreen 2D canvas and builds an inflated 3D pillow
 * heightfield + normal map RGBA byte buffer for the WebGL shader.
 */
function buildInflatedTextTexture({
  text,
  cssW,
  cssH,
  padX,
  padY,
  fontSize,
  fontFamily,
  isCompact,
}) {
  const totalCssW = cssW + padX * 2;
  const totalCssH = cssH + padY * 2;

  const dpr = Math.min(window.devicePixelRatio || 1, isCompact ? 1.75 : 2);
  const maxTexW = isCompact ? 840 : 1280;
  const scale = Math.min(dpr, maxTexW / Math.max(totalCssW, 1));

  const texW = Math.max(64, Math.round(totalCssW * scale));
  const texH = Math.max(48, Math.round(totalCssH * scale));

  const offscreen = document.createElement("canvas");
  offscreen.width = texW;
  offscreen.height = texH;
  const ctx = offscreen.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  let drawFontSize = fontSize * scale;
  const weight = "700";
  const fontSpec = (sz) => `${weight} ${sz}px ${fontFamily}`;

  ctx.font = fontSpec(drawFontSize);
  if ("letterSpacing" in ctx) {
    ctx.letterSpacing = `${(-0.02 * drawFontSize).toFixed(2)}px`;
  }
  const measured = ctx.measureText(text).width;
  const availableTextW = Math.max(32, cssW * scale * 0.985);
  if (measured > availableTextW && measured > 0) {
    drawFontSize *= availableTextW / measured;
    ctx.font = fontSpec(drawFontSize);
    if ("letterSpacing" in ctx) {
      ctx.letterSpacing = `${(-0.02 * drawFontSize).toFixed(2)}px`;
    }
  }

  ctx.clearRect(0, 0, texW, texH);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#ffffff";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // Subtle rounded stroke gives balloon-like plump tips without closing letter counters
  ctx.lineWidth = Math.max(1.2, drawFontSize * 0.026);

  const cx = texW * 0.5;
  const cy = texH * 0.5 + drawFontSize * 0.03;
  ctx.strokeText(text, cx, cy);
  ctx.fillText(text, cx, cy);

  const imgData = ctx.getImageData(0, 0, texW, texH).data;
  const distInside = computeInsideEDT(imgData, texW, texH);

  let maxDist = 0;
  const totalPixels = texW * texH;
  for (let i = 0; i < totalPixels; i += 1) {
    if (distInside[i] > maxDist) maxDist = distInside[i];
  }

  const inflateRadius = Math.max(3.5, maxDist * 0.92);
  const rawHeight = new Float32Array(totalPixels);

  for (let i = 0; i < totalPixels; i += 1) {
    const a = imgData[i * 4 + 3] / 255;
    if (a <= 0.01) {
      rawHeight[i] = 0;
      continue;
    }
    const d = Math.max(0, distInside[i] - (1 - a) * 0.5);
    const u = Math.min(1, d / inflateRadius);
    // Super-elliptical pillow dome: steep glossy edges, plush rounded crest
    rawHeight[i] = Math.pow(1 - Math.pow(1 - u, 2.25), 0.52);
  }

  const smoothPasses = Math.max(2, Math.min(4, Math.round(inflateRadius * 0.32)));
  const height = smoothHeightfield(rawHeight, texW, texH, smoothPasses);

  const rgba = new Uint8Array(totalPixels * 4);
  const slopeScale = Math.max(1.2, inflateRadius * 0.24);

  for (let y = 0; y < texH; y += 1) {
    const ym1 = y > 0 ? y - 1 : 0;
    const yp1 = y + 1 < texH ? y + 1 : texH - 1;
    for (let x = 0; x < texW; x += 1) {
      const xm1 = x > 0 ? x - 1 : 0;
      const xp1 = x + 1 < texW ? x + 1 : texW - 1;

      const tl = height[ym1 * texW + xm1];
      const tm = height[ym1 * texW + x];
      const tr = height[ym1 * texW + xp1];
      const ml = height[y * texW + xm1];
      const mr = height[y * texW + xp1];
      const bl = height[yp1 * texW + xm1];
      const bm = height[yp1 * texW + x];
      const br = height[yp1 * texW + xp1];

      const gx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * 0.25 * slopeScale;
      const gy = (bl + 2 * bm + br - (tl + 2 * tm + tr)) * 0.25 * slopeScale;

      // Image +Y points down, 3D normal +Y points up -> ny = +gy, nx = -gx
      let nx = -gx;
      let ny = gy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;

      const idx = y * texW + x;
      const p4 = idx * 4;
      rgba[p4] = Math.max(0, Math.min(255, Math.round((nx * 0.5 + 0.5) * 255)));
      rgba[p4 + 1] = Math.max(0, Math.min(255, Math.round((ny * 0.5 + 0.5) * 255)));
      rgba[p4 + 2] = Math.max(0, Math.min(255, Math.round(Math.min(1, height[idx]) * 255)));
      rgba[p4 + 3] = imgData[p4 + 3];
    }
  }

  return { rgba, texW, texH };
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

/**
 * Interactive Elastic Mesh Hero Name (inspired by React Bits Elastic Mesh).
 * - Inflates "Yorn Pheareak" into a glossy, puffy 3D jelly mesh via WebGL + EDT heightfield.
 * - Press, poke, hover, and drag/stretch letters like soft elastic jelly with real-time
 *   spring-mass physics and dynamic lighting dimples across Desktop, iPad, Tablet & Smartphone.
 * - Auto-sleeps GPU loop when idle or scrolled off-screen; graceful glossy CSS fallback.
 */
export default function HeroName3D({ name = "Yorn Pheareak" }) {
  const { isDark } = useTheme();
  const isDarkRef = useRef(isDark);

  const sizerRef = useRef(null);
  const canvasRef = useRef(null);
  const renderOnceRef = useRef(null);

  const [webglReady, setWebglReady] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    isDarkRef.current = isDark;
    const id = window.requestAnimationFrame(() => {
      renderOnceRef.current?.();
    });
    return () => window.cancelAnimationFrame(id);
  }, [isDark]);

  useEffect(() => {
    const sizer = sizerRef.current;
    const canvas = canvasRef.current;
    if (!sizer || !canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });

    if (!gl) {
      setFallbackActive(true);
      return;
    }

    const program = createProgram(gl, VERTEX_SHADER_SRC, FRAGMENT_SHADER_SRC);
    if (!program) {
      setFallbackActive(true);
      return;
    }

    gl.useProgram(program);

    const locPos = gl.getAttribLocation(program, "aPos");
    const locUv = gl.getAttribLocation(program, "aUv");
    const locDent = gl.getAttribLocation(program, "aDent");
    const locTex = gl.getUniformLocation(program, "uTex");
    const locTexelSize = gl.getUniformLocation(program, "uTexelSize");
    const locLightShift = gl.getUniformLocation(program, "uLightShift");
    const locIsDark = gl.getUniformLocation(program, "uIsDark");

    const isCompact =
      window.innerWidth <= 768 ||
      window.matchMedia?.("(pointer: coarse)")?.matches ||
      false;
    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || false;

    const COLS = isCompact ? 34 : 48;
    const ROWS = isCompact ? 12 : 16;
    const VERT_COUNT = (COLS + 1) * (ROWS + 1);

    // Build static UV + index buffers
    const uvs = new Float32Array(VERT_COUNT * 2);
    const baseClip = new Float32Array(VERT_COUNT * 2);
    for (let j = 0; j <= ROWS; j += 1) {
      const v = j / ROWS;
      const by = 1 - 2 * v;
      for (let i = 0; i <= COLS; i += 1) {
        const u = i / COLS;
        const bx = 2 * u - 1;
        const idx = (j * (COLS + 1) + i) * 2;
        uvs[idx] = u;
        uvs[idx + 1] = v;
        baseClip[idx] = bx;
        baseClip[idx + 1] = by;
      }
    }

    const indices = new Uint16Array(COLS * ROWS * 6);
    let ptr = 0;
    for (let j = 0; j < ROWS; j += 1) {
      for (let i = 0; i < COLS; i += 1) {
        const a = j * (COLS + 1) + i;
        const b = a + 1;
        const c = a + (COLS + 1);
        const d = c + 1;
        indices[ptr++] = a;
        indices[ptr++] = b;
        indices[ptr++] = c;
        indices[ptr++] = b;
        indices[ptr++] = d;
        indices[ptr++] = c;
      }
    }

    const posData = new Float32Array(VERT_COUNT * 2);
    const dentData = new Float32Array(VERT_COUNT * 3);

    const dx = new Float32Array(VERT_COUNT);
    const dy = new Float32Array(VERT_COUNT);
    const dz = new Float32Array(VERT_COUNT);
    const vx = new Float32Array(VERT_COUNT);
    const vy = new Float32Array(VERT_COUNT);
    const vz = new Float32Array(VERT_COUNT);

    const posBuffer = gl.createBuffer();
    const uvBuffer = gl.createBuffer();
    const dentBuffer = gl.createBuffer();
    const indexBuffer = gl.createBuffer();
    const texture = gl.createTexture();

    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    const metrics = {
      cssW: 320,
      cssH: 64,
      padX: 28,
      padY: 22,
      totalW: 376,
      totalH: 108,
      texW: 376,
      texH: 108,
      fontSize: 56,
      hasTexture: false,
    };

    const pointer = {
      down: false,
      activeId: null,
      hovering: false,
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      downX: 0,
      downY: 0,
      lightX: 0,
      lightY: 0,
      targetLightX: 0,
      targetLightY: 0,
    };

    let rafId = 0;
    let lastTime = 0;
    let isVisible = true;
    let destroyed = false;
    let contextLost = false;
    let didEntranceWave = false;

    const uploadTextureFromSizer = () => {
      if (destroyed || contextLost) return;
      const rect = sizer.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 14) return;

      const computed = window.getComputedStyle(sizer);
      const fontSize = parseFloat(computed.fontSize) || 56;
      const fontFamily =
        computed.fontFamily || '"Poppins", system-ui, -apple-system, sans-serif';

      const padX = Math.max(18, Math.round(fontSize * 0.44));
      const padY = Math.max(16, Math.round(fontSize * 0.4));
      const totalW = Math.ceil(rect.width + padX * 2);
      const totalH = Math.ceil(rect.height + padY * 2);

      metrics.cssW = rect.width;
      metrics.cssH = rect.height;
      metrics.padX = padX;
      metrics.padY = padY;
      metrics.totalW = totalW;
      metrics.totalH = totalH;
      metrics.fontSize = fontSize;

      canvas.style.left = `${-padX}px`;
      canvas.style.top = `${-padY}px`;
      canvas.style.width = `${totalW}px`;
      canvas.style.height = `${totalH}px`;

      const dpr = Math.min(window.devicePixelRatio || 1, isCompact ? 1.75 : 2);
      const backingW = Math.max(64, Math.round(totalW * dpr));
      const backingH = Math.max(48, Math.round(totalH * dpr));
      if (canvas.width !== backingW || canvas.height !== backingH) {
        canvas.width = backingW;
        canvas.height = backingH;
      }

      const built = buildInflatedTextTexture({
        text: name,
        cssW: rect.width,
        cssH: rect.height,
        padX,
        padY,
        fontSize,
        fontFamily,
        isCompact,
      });
      if (!built) return;

      metrics.texW = built.texW;
      metrics.texH = built.texH;
      metrics.hasTexture = true;

      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        built.texW,
        built.texH,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        built.rgba,
      );

      setWebglReady(true);

      // Gentle playful jelly wave on first paint so visitors feel it's interactive
      if (!didEntranceWave && !prefersReducedMotion) {
        didEntranceWave = true;
        for (let j = 0; j <= ROWS; j += 1) {
          for (let i = 0; i <= COLS; i += 1) {
            const idx = j * (COLS + 1) + i;
            const u = i / COLS;
            const wave = Math.sin(u * Math.PI * 2.5);
            vy[idx] += wave * 42;
            vz[idx] -= Math.sin(u * Math.PI) * 1.6;
          }
        }
        wakeLoop();
      } else {
        drawFrame();
      }
    };

    const applyPokeImpulse = (px, py, strength = 1) => {
      if (prefersReducedMotion) return;
      const radius = Math.max(44, metrics.fontSize * 1.12);
      const r2 = radius * radius;
      const w = metrics.totalW;
      const h = metrics.totalH;

      for (let j = 0; j <= ROWS; j += 1) {
        const y0 = (j / ROWS) * h;
        const ry = y0 - py;
        for (let i = 0; i <= COLS; i += 1) {
          const x0 = (i / COLS) * w;
          const rx = x0 - px;
          const dist2 = rx * rx + ry * ry;
          if (dist2 > r2 * 2.4) continue;

          const falloff = Math.exp(-dist2 / (r2 * 0.48));
          const idx = j * (COLS + 1) + i;
          const dist = Math.sqrt(dist2) + 0.001;

          // Volume-preserving radial outward squish + inward dimple
          const push = falloff * (1 - Math.exp(-dist2 / (r2 * 0.14))) * 155 * strength;
          vx[idx] += (rx / dist) * push;
          vy[idx] += (ry / dist) * push;
          vz[idx] -= falloff * 11.5 * strength;
        }
      }
      wakeLoop();
    };

    const applyStretchDrag = (px, py, moveX, moveY, isPressed) => {
      if (prefersReducedMotion) return;
      if (isPressed) {
        // Pinch-and-hold stretching is handled continuously in stepPhysics via kGrab;
        // add a gentle drag ripple along the pointer path for extra jelly responsiveness.
        wakeLoop();
        return;
      }

      const radius = Math.max(46, metrics.fontSize * 0.92);
      const r2 = radius * radius;
      const w = metrics.totalW;
      const h = metrics.totalH;

      for (let j = 0; j <= ROWS; j += 1) {
        const y0 = (j / ROWS) * h;
        const ry = y0 - py;
        for (let i = 0; i <= COLS; i += 1) {
          const x0 = (i / COLS) * w;
          const rx = x0 - px;
          const dist2 = rx * rx + ry * ry;
          if (dist2 > r2 * 2.5) continue;

          const falloff = Math.exp(-dist2 / (r2 * 0.52));
          const idx = j * (COLS + 1) + i;

          // Subtle hover squish & elastic ripple
          vx[idx] += moveX * falloff * 7.5;
          vy[idx] += moveY * falloff * 7.5;
          vz[idx] -= falloff * 0.9;
        }
      }
      wakeLoop();
    };

    const stepPhysics = (dt) => {
      const subSteps = 2;
      const hdt = dt / subSteps;
      const kHome = 215;
      const kNeighbor = 96;
      const damping = 8.2;
      const dampFactor = Math.exp(-damping * hdt);
      const maxPullX = metrics.padX * 0.88;
      const maxPullY = metrics.padY * 0.88;
      const stride = COLS + 1;

      const grabActive = pointer.down && !prefersReducedMotion;
      const grabRadius = Math.max(48, metrics.fontSize * 1.18);
      const grabR2 = grabRadius * grabRadius;
      const pullTargetX = Math.max(
        -maxPullX,
        Math.min(maxPullX, (pointer.x - pointer.downX) * 0.85),
      );
      const pullTargetY = Math.max(
        -maxPullY,
        Math.min(maxPullY, (pointer.y - pointer.downY) * 0.85),
      );

      for (let step = 0; step < subSteps; step += 1) {
        // Compute neighbor spring forces & interactive pinch-pull force
        for (let j = 0; j <= ROWS; j += 1) {
          const y0 = (j / ROWS) * metrics.totalH;
          const gy = y0 - pointer.downY;
          for (let i = 0; i <= COLS; i += 1) {
            const idx = j * stride + i;
            let fx = -kHome * dx[idx];
            let fy = -kHome * dy[idx];
            let fz = -kHome * 1.15 * dz[idx];

            if (grabActive) {
              const x0 = (i / COLS) * metrics.totalW;
              const gx = x0 - pointer.downX;
              const dist2 = gx * gx + gy * gy;
              if (dist2 < grabR2 * 2.6) {
                const falloff = Math.exp(-dist2 / (grabR2 * 0.45));
                const kGrab = 420 * falloff;
                fx += kGrab * (pullTargetX * falloff - dx[idx]);
                fy += kGrab * (pullTargetY * falloff - dy[idx]);
                fz += kGrab * (-0.95 * falloff - dz[idx]);
              }
            }

            if (i > 0) {
              const l = idx - 1;
              fx += kNeighbor * (dx[l] - dx[idx]);
              fy += kNeighbor * (dy[l] - dy[idx]);
              fz += kNeighbor * 0.8 * (dz[l] - dz[idx]);
            }
            if (i < COLS) {
              const r = idx + 1;
              fx += kNeighbor * (dx[r] - dx[idx]);
              fy += kNeighbor * (dy[r] - dy[idx]);
              fz += kNeighbor * 0.8 * (dz[r] - dz[idx]);
            }
            if (j > 0) {
              const u = idx - stride;
              fx += kNeighbor * (dx[u] - dx[idx]);
              fy += kNeighbor * (dy[u] - dy[idx]);
              fz += kNeighbor * 0.8 * (dz[u] - dz[idx]);
            }
            if (j < ROWS) {
              const d = idx + stride;
              fx += kNeighbor * (dx[d] - dx[idx]);
              fy += kNeighbor * (dy[d] - dy[idx]);
              fz += kNeighbor * 0.8 * (dz[d] - dz[idx]);
            }

            vx[idx] = (vx[idx] + fx * hdt) * dampFactor;
            vy[idx] = (vy[idx] + fy * hdt) * dampFactor;
            vz[idx] = (vz[idx] + fz * hdt) * dampFactor;
          }
        }

        // Integrate positions (pin outer boundary row/col to 0 so edges never tear)
        for (let j = 1; j < ROWS; j += 1) {
          for (let i = 1; i < COLS; i += 1) {
            const idx = j * stride + i;
            dx[idx] = Math.max(-maxPullX, Math.min(maxPullX, dx[idx] + vx[idx] * hdt));
            dy[idx] = Math.max(-maxPullY, Math.min(maxPullY, dy[idx] + vy[idx] * hdt));
            dz[idx] = Math.max(-1.4, Math.min(1.4, dz[idx] + vz[idx] * hdt));
          }
        }
      }

      // Smooth glossy specular light shift toward pointer
      const lightBlend = 1 - Math.exp(-10 * dt);
      pointer.lightX += (pointer.targetLightX - pointer.lightX) * lightBlend;
      pointer.lightY += (pointer.targetLightY - pointer.lightY) * lightBlend;

      // Check remaining kinetic/potential energy so loop auto-sleeps when settled
      let energy =
        Math.abs(pointer.targetLightX - pointer.lightX) +
        Math.abs(pointer.targetLightY - pointer.lightY);
      for (let i = 0; i < VERT_COUNT; i += 1) {
        const e =
          Math.abs(dx[i]) +
          Math.abs(dy[i]) +
          Math.abs(dz[i]) * 8 +
          Math.abs(vx[i]) * 0.05 +
          Math.abs(vy[i]) * 0.05 +
          Math.abs(vz[i]) * 0.3;
        if (e > energy) energy = e;
      }
      return energy;
    };

    const drawFrame = () => {
      if (destroyed || contextLost || !metrics.hasTexture) return;

      const invW = 2 / Math.max(metrics.totalW, 1);
      const invH = 2 / Math.max(metrics.totalH, 1);
      const stride = COLS + 1;

      for (let j = 0; j <= ROWS; j += 1) {
        for (let i = 0; i <= COLS; i += 1) {
          const idx = j * stride + i;
          const p2 = idx * 2;
          const p3 = idx * 3;

          posData[p2] = baseClip[p2] + dx[idx] * invW;
          posData[p2 + 1] = baseClip[p2 + 1] - dy[idx] * invH;

          // Surface dent normal gradient from neighbor z-displacements
          const zL = i > 0 ? dz[idx - 1] : dz[idx];
          const zR = i < COLS ? dz[idx + 1] : dz[idx];
          const zU = j > 0 ? dz[idx - stride] : dz[idx];
          const zD = j < ROWS ? dz[idx + stride] : dz[idx];

          dentData[p3] = -(zR - zL) * 0.85;
          dentData[p3 + 1] = (zD - zU) * 0.85;
          dentData[p3 + 2] = dz[idx];
        }
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, posData, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(locPos);
      gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
      gl.enableVertexAttribArray(locUv);
      gl.vertexAttribPointer(locUv, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, dentBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, dentData, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(locDent);
      gl.vertexAttribPointer(locDent, 3, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(locTex, 0);
      gl.uniform2f(locTexelSize, 1 / metrics.texW, 1 / metrics.texH);
      gl.uniform2f(locLightShift, pointer.lightX, pointer.lightY);
      gl.uniform1f(locIsDark, isDarkRef.current ? 1.0 : 0.0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    };

    const tick = (now) => {
      rafId = 0;
      if (destroyed || !isVisible || document.hidden || contextLost) return;

      const dt = lastTime ? Math.min(0.032, Math.max(0.004, (now - lastTime) / 1000)) : 0.016;
      lastTime = now;

      const energy = stepPhysics(dt);
      drawFrame();

      if (pointer.down || energy > 0.015) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        lastTime = 0;
      }
    };

    function wakeLoop() {
      if (destroyed || !isVisible || document.hidden || contextLost) return;
      if (!rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    }

    renderOnceRef.current = () => {
      drawFrame();
    };

    // Pointer coordinate helper relative to canvas
    const toLocal = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        nx: ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1,
        ny: -(((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1),
      };
    };

    const handlePointerDown = (e) => {
      const pt = toLocal(e);
      pointer.down = true;
      pointer.activeId = e.pointerId;
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.prevX = pt.x;
      pointer.prevY = pt.y;
      pointer.downX = pt.x;
      pointer.downY = pt.y;
      pointer.targetLightX = pt.nx;
      pointer.targetLightY = pt.ny;

      // Desktop mouse captures pointer so drag-stretching stays smooth even outside bounds.
      // Touch uses pan-y so vertical page scrolling on phones/tablets is never trapped.
      if (e.pointerType === "mouse") {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }

      applyPokeImpulse(pt.x, pt.y, e.pointerType === "touch" ? 1.15 : 1.0);
    };

    const handlePointerMove = (e) => {
      const pt = toLocal(e);
      const isPressed = pointer.down && pointer.activeId === e.pointerId;

      if (!isPressed && e.pointerType === "touch") return;

      const moveX = pointer.hovering || isPressed ? pt.x - pointer.prevX : 0;
      const moveY = pointer.hovering || isPressed ? pt.y - pointer.prevY : 0;

      pointer.hovering = true;
      pointer.prevX = pt.x;
      pointer.prevY = pt.y;
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.targetLightX = Math.max(-1, Math.min(1, pt.nx));
      pointer.targetLightY = Math.max(-1, Math.min(1, pt.ny));

      if (Math.abs(moveX) > 0.1 || Math.abs(moveY) > 0.1) {
        applyStretchDrag(pt.x, pt.y, moveX, moveY, isPressed);
      } else if (isPressed) {
        wakeLoop();
      }
    };

    const handlePointerUp = (e) => {
      if (pointer.activeId === e.pointerId) {
        pointer.down = false;
        pointer.activeId = null;
        if (e.pointerType === "mouse") {
          try {
            if (canvas.hasPointerCapture(e.pointerId)) {
              canvas.releasePointerCapture(e.pointerId);
            }
          } catch {
            // ignore
          }
        }
        wakeLoop();
      }
    };

    const handlePointerLeave = () => {
      pointer.hovering = false;
      if (!pointer.down) {
        pointer.targetLightX = 0;
        pointer.targetLightY = 0;
        wakeLoop();
      }
    };

    const handleContextLost = (e) => {
      e.preventDefault();
      contextLost = true;
      setFallbackActive(true);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleContextRestored = () => {
      contextLost = false;
      uploadTextureFromSizer();
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && isVisible && !contextLost) {
        drawFrame();
      }
    };

    canvas.addEventListener("pointerdown", handlePointerDown, { passive: true });
    canvas.addEventListener("pointermove", handlePointerMove, { passive: true });
    canvas.addEventListener("pointerup", handlePointerUp, { passive: true });
    canvas.addEventListener("pointercancel", handlePointerUp, { passive: true });
    canvas.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let resizeTimer = null;
    const scheduleRebuild = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(uploadTextureFromSizer, 90);
    };

    const ro = new ResizeObserver(scheduleRebuild);
    ro.observe(sizer);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) {
          drawFrame();
        } else if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: "120px" },
    );
    io.observe(sizer);

    // Initial texture build + rebuild once Poppins finishes loading
    uploadTextureFromSizer();
    let fontCancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!fontCancelled && !destroyed) {
          uploadTextureFromSizer();
        }
      });
    }

    return () => {
      destroyed = true;
      fontCancelled = true;
      renderOnceRef.current = null;
      window.clearTimeout(resizeTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerUp);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      gl.deleteTexture(texture);
      gl.deleteBuffer(posBuffer);
      gl.deleteBuffer(uvBuffer);
      gl.deleteBuffer(dentBuffer);
      gl.deleteBuffer(indexBuffer);
      gl.deleteProgram(program);
    };
  }, [name]);

  const textSizeClass =
    "font-extrabold text-[clamp(2.45rem,10.4vw,4.25rem)] sm:text-[4.875rem] md:text-[5.175rem] lg:text-[clamp(4.625rem,6.4vw,5.375rem)] xl:text-[6.075rem] tracking-tight leading-[1.08] whitespace-nowrap";

  return (
    <span className="relative inline-flex items-center gap-2 sm:gap-3.5 xl:gap-4 mt-2 sm:mt-3 flex-nowrap max-w-full justify-center lg:justify-start select-none">
      {/* Soft GPU-free radial cobalt/indigo glow behind the inflated elastic name */}
      <span
        aria-hidden="true"
        className="absolute -inset-x-6 -inset-y-4 rounded-3xl -z-20 pointer-events-none"
        style={{
          background:
            "radial-gradient(closest-side, rgba(79, 108, 255, 0.24), rgba(59, 130, 246, 0.08) 58%, transparent 100%)",
        }}
      />

      <span className="relative inline-block">
        {/* Semantic accessible text & exact responsive layout sizer */}
        <span
          ref={sizerRef}
          className={`relative block ${textSizeClass} ${
            webglReady && !fallbackActive
              ? "opacity-0 pointer-events-none"
              : "elastic-name-fallback"
          }`}
        >
          {name}
        </span>

        {/* Interactive WebGL Inflated Elastic Mesh Canvas */}
        {!fallbackActive && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            title="Press, poke, and stretch"
            style={{ touchAction: "pan-y" }}
            className={`absolute z-10 cursor-grab active:cursor-grabbing select-none transition-opacity duration-300 ${
              webglReady ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
      </span>

      <span className="inline-flex flex-shrink-0 relative z-20 pointer-events-none">
        <VerifiedBadge
          size="2xl"
          className="inline-block flex-shrink-0 !w-8 !h-8 !min-w-[32px] sm:!w-12 sm:!h-12 sm:!min-w-[48px] lg:!w-[52px] lg:!h-[52px] lg:!min-w-[52px] xl:!w-[60px] xl:!h-[60px] xl:!min-w-[60px] drop-shadow-[0_0_14px_rgba(56,189,248,0.65)]"
        />
      </span>
    </span>
  );
}
