/** Liberty 레이어는 유지하고 색만 바꾼다. 다크는 차가운 차콜, 라이트는 DS 쿨 그레이. */

const HEX = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;
const RGB = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i;
const HSL = /^hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%(?:\s*,\s*([\d.]+))?\s*\)$/i;

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) {
    return [0, 0, l];
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === R) {
    h = ((G - B) / d + (G < B ? 6 : 0)) / 6;
  } else if (max === G) {
    h = ((B - R) / d + 2) / 6;
  } else {
    h = ((R - G) / d + 4) / 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let T = t;
    if (T < 0) {
      T += 1;
    }
    if (T > 1) {
      T -= 1;
    }
    if (T < 1 / 6) {
      return p + (q - p) * 6 * T;
    }
    if (T < 1 / 2) {
      return q;
    }
    if (T < 2 / 3) {
      return p + (q - p) * (2 / 3 - T) * 6;
    }
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function parseColor(input: string): { r: number; g: number; b: number; a: number } | null {
  const hex = HEX.exec(input);
  if (hex) {
    let s = hex[1];
    if (s.length === 3 || s.length === 4) {
      s = [...s].map((c) => c + c).join('');
    }
    return {
      r: parseInt(s.slice(0, 2), 16),
      g: parseInt(s.slice(2, 4), 16),
      b: parseInt(s.slice(4, 6), 16),
      a: s.length === 8 ? parseInt(s.slice(6, 8), 16) / 255 : 1,
    };
  }
  const rgb = RGB.exec(input);
  if (rgb) {
    return {
      r: Number(rgb[1]),
      g: Number(rgb[2]),
      b: Number(rgb[3]),
      a: rgb[4] === undefined ? 1 : Number(rgb[4]),
    };
  }
  const hsl = HSL.exec(input);
  if (hsl) {
    const [r, g, b] = hslToRgb(Number(hsl[1]) / 360, Number(hsl[2]) / 100, Number(hsl[3]) / 100);
    return { r, g, b, a: hsl[4] === undefined ? 1 : Number(hsl[4]) };
  }
  return null;
}

function formatColor(r: number, g: number, b: number, a: number): string {
  const R = Math.max(0, Math.min(255, r));
  const G = Math.max(0, Math.min(255, g));
  const B = Math.max(0, Math.min(255, b));
  if (a < 1) {
    return `rgba(${R},${G},${B},${a})`;
  }
  return `#${[R, G, B].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Apple Maps 다크: 차가운 차콜 지면, 네이비 물, 저채도 숲. 웜 베이지를 뒤집지 않는다. */
function toAppleDarkColor(color: string): string {
  const parsed = parseColor(color);
  if (!parsed) {
    return color;
  }
  const [h, s, l] = rgbToHsl(parsed.r, parsed.g, parsed.b);
  const hue = h * 360;
  const isGreen = hue >= 70 && hue <= 165;
  const isBlue = hue > 165 && hue < 255;
  const isWarm = hue < 65 || hue > 320;

  let nh = 225 / 360;
  let ns = 0.05;
  let nl: number;

  if (l < 0.42) {
    // 원래 어두운 색 = 라벨·외곽선 → 차가운 밝은 회색
    ns = 0.03;
    nl = 0.86 - l * 0.15;
  } else if (isGreen && s > 0.12) {
    nh = 148 / 360;
    ns = 0.16;
    nl = 0.17;
  } else if (isBlue && s > 0.1) {
    nh = 212 / 360;
    ns = 0.28;
    nl = 0.14;
  } else if (isWarm && s > 0.35 && l < 0.75) {
    // 채도 있는 액센트(도로 하이라이트 등)는 색만 죽여 유지
    nh = h;
    ns = s * 0.45;
    nl = 0.32;
  } else {
    // 지면·건물·도로: 쿨 차콜. 원래 밝을수록 더 어둡게
    ns = 0.045;
    nl = 0.11 + (1 - l) * 0.28;
  }

  const [r, g, b] = hslToRgb(nh, ns, nl);
  return formatColor(r, g, b, parsed.a);
}

function walk(
  value: unknown,
  paint: (color: string) => string,
  outline: string,
): unknown {
  if (typeof value === 'string') {
    return HEX.test(value) || RGB.test(value) || HSL.test(value) ? paint(value) : value;
  }
  if (Array.isArray(value)) {
    return value.map((child) => walk(child, paint, outline));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      out[key] = key.startsWith('hillshade-')
        ? child
        : key === 'fill-outline-color'
          ? outline
          : walk(child, paint, outline);
    }
    return out;
  }
  return value;
}

function isRoadLineLayer(layer: Record<string, unknown>): boolean {
  if (layer.type !== 'line') {
    return false;
  }
  const id = String(layer.id ?? '').toLowerCase();
  const src = String(layer['source-layer'] ?? '').toLowerCase();
  if (id.includes('rail') || src === 'waterway') {
    return false;
  }
  return src === 'transportation' || /^(road|tunnel|bridge)_/.test(id);
}

function roadLineTargetLight(id: string): number {
  if (id.includes('casing')) {
    return 0.26;
  }
  if (/motorway|trunk|primary|secondary|tertiary/.test(id)) {
    return 0.4;
  }
  return 0.34;
}

function liftRoadLineColor(color: string, id: string): string {
  const parsed = parseColor(color);
  if (!parsed) {
    return color;
  }
  const [h, s, l] = rgbToHsl(parsed.r, parsed.g, parsed.b);
  const target = roadLineTargetLight(id);
  if (l >= target) {
    return color;
  }
  const [r, g, b] = hslToRgb(h, s, target);
  return formatColor(r, g, b, parsed.a);
}

function liftRoadLayers(style: unknown): unknown {
  if (!style || typeof style !== 'object' || !('layers' in style)) {
    return style;
  }
  const layers = (style as { layers: unknown }).layers;
  if (!Array.isArray(layers)) {
    return style;
  }
  for (const layer of layers) {
    if (!layer || typeof layer !== 'object') {
      continue;
    }
    const rec = layer as Record<string, unknown>;
    if (!isRoadLineLayer(rec)) {
      continue;
    }
    const paint = rec.paint;
    if (!paint || typeof paint !== 'object') {
      continue;
    }
    const lineColor = (paint as { 'line-color'?: unknown })['line-color'];
    if (typeof lineColor === 'string') {
      (paint as { 'line-color': string })['line-color'] = liftRoadLineColor(
        lineColor,
        String(rec.id ?? ''),
      );
    }
  }
  return style;
}

export function toDarkMapStyle(style: unknown): unknown {
  return liftRoadLayers(walk(structuredClone(style), toAppleDarkColor, '#59616b'));
}

/** 라이트 DS. 지면 base, 건물·골목 elevated, 간선은 primary, 물은 blue. */
const Light = {
  land: '#f1f3f5',
  card: '#ffffff',
  lineStrong: '#ced4da',
  muted: '#adb5bd',
  label: '#212529',
  labelNeutral: '#495057',
  labelAlt: '#868e96',
  water: '#c8dfff',
  waterMid: '#7ab5ff',
  waterDeep: '#26539c',
  road: '#a0c8ff',
  roadStrong: '#4c9fff',
  park: '#cfe3d6',
  parkDeep: '#8fb59a',
} as const;

function withAlpha(hex: string, alpha: number): string {
  const parsed = parseColor(hex);
  if (!parsed) return hex;
  return formatColor(parsed.r, parsed.g, parsed.b, alpha);
}

/** OSM 웜 베이지를 쿨 그레이로 내린다. 채도 높은 노랑·주황 도로는 primary로 식힌다. */
function toDsLightColor(color: string): string {
  const parsed = parseColor(color);
  if (!parsed) return color;
  const [h, s, l] = rgbToHsl(parsed.r, parsed.g, parsed.b);
  const hue = h * 360;
  const tone = (hex: string) => withAlpha(hex, parsed.a);
  const isGreen = hue >= 70 && hue <= 165 && s > 0.12;
  const isBlue = hue > 165 && hue < 260 && s > 0.12;
  const isWarm = hue < 70 || hue > 320;

  if (l > 0.97 && s < 0.08) return tone(Light.card);
  if (isGreen) return tone(l < 0.62 ? Light.parkDeep : Light.park);
  if (isBlue) {
    if (l < 0.45) return tone(Light.waterDeep);
    if (l < 0.7) return tone(Light.waterMid);
    return tone(Light.water);
  }
  if (!isWarm && s < 0.1) {
    if (l < 0.22) return tone(Light.label);
    if (l < 0.42) return tone(Light.labelNeutral);
    if (l < 0.6) return tone(Light.labelAlt);
    if (l < 0.82) return tone(Light.lineStrong);
    return tone(Light.land);
  }
  if (isWarm && s >= 0.6 && l < 0.93) return tone(l < 0.72 ? Light.roadStrong : Light.road);
  if (l >= 0.91) return tone(Light.land);
  if (l < 0.4) return tone(Light.label);
  if (l < 0.55) return tone(Light.labelNeutral);
  if (l >= 0.72 && s >= 0.2 && s < 0.6) return tone(Light.card);
  if (l >= 0.82 && s < 0.2) return tone(Light.card);
  if (l < 0.7) return tone(Light.muted);
  if (l < 0.91) return tone(Light.lineStrong);
  return tone(Light.land);
}

export function toLightMapStyle(style: unknown): unknown {
  return walk(structuredClone(style), toDsLightColor, Light.lineStrong);
}
