/**
 * Demo art generator for Newsstand. DEMO ONLY.
 *
 * Paints the article illustrations, author monograms, the default Open
 * Graph image, the publisher logo and the favicon as SVG, then rasterises
 * them with sharp (installed with Astro). Colours come straight from
 * src/styles/tokens.css, so the art always matches the palette.
 *
 * Replace the output with your own images; you never need to run this.
 *   npm run art
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const out = (path) => new URL(path, root);

// ── Palette: read OKLCH tokens, convert to sRGB hex ──────────────────────
const tokens = readFileSync(out('src/styles/tokens.css'), 'utf8');

function oklchToHex(L, C, H) {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return (
    '#' +
    rgb
      .map((v) => {
        const c = Math.min(1, Math.max(0, v));
        const e = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
        return Math.round(e * 255).toString(16).padStart(2, '0');
      })
      .join('')
  );
}

function token(name) {
  const match = tokens.match(new RegExp(`--${name}:\\s*oklch\\(([\\d.]+)%\\s+([\\d.]+)\\s+([\\d.]+)\\)`));
  if (!match) throw new Error(`Token --${name} not found as oklch() in tokens.css`);
  return oklchToHex(Number(match[1]) / 100, Number(match[2]), Number(match[3]));
}

const c = {
  paper: token('color-paper'),
  paper2: token('color-paper-2'),
  paper3: token('color-paper-3'),
  rule: token('color-rule'),
  muted: token('color-muted'),
  ink: token('color-ink'),
  red: token('color-accent'),
  mustard: token('color-tab-1'),
  cobalt: token('color-tab-2'),
  green: token('color-tab-3'),
};

// ── Helpers ───────────────────────────────────────────────────────────────
function rng(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const n = (v) => Number(v.toFixed(1));

/**
 * Halftone screen: a rotated grid of dots whose area follows `field(u, v)`,
 * where u, v run 0–1 across the box. This is the print texture throughout.
 */
function halftone({ x = 0, y = 0, w, h, cell = 18, angle = 45, max = 0.62, field, fill, clip }) {
  const rad = (angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const reach = Math.hypot(w, h) / 2 + cell;
  let dots = '';
  for (let v = -reach; v <= reach; v += cell) {
    for (let u = -reach; u <= reach; u += cell) {
      const px = cx + u * cos - v * sin;
      const py = cy + u * sin + v * cos;
      if (px < x - cell || px > x + w + cell || py < y - cell || py > y + h + cell) continue;
      const t = clamp01(field((px - x) / w, (py - y) / h));
      const r = cell * max * Math.sqrt(t);
      if (r < 0.45) continue;
      dots += `<circle cx="${n(px)}" cy="${n(py)}" r="${r.toFixed(2)}"/>`;
    }
  }
  return `<g fill="${fill}"${clip ? ` clip-path="url(#${clip})"` : ''}>${dots}</g>`;
}

const linear = (dx, dy, from = 0, to = 1) => (u, v) => {
  const t = (u - 0.5) * dx + (v - 0.5) * dy + 0.5;
  return from + (to - from) * t;
};
const radial = (cu, cv, radius, inner = 1, outer = 0) => (u, v) => {
  const d = Math.hypot(u - cu, v - cv) / radius;
  return d >= 1 ? outer : inner + (outer - inner) * d;
};

const svg = (w, h, body, defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
  (defs ? `<defs>${defs}</defs>` : '') +
  body +
  `</svg>`;

/** Rasterise, add a faint paper grain, write the file. */
async function render(markup, file, { w, h, format = 'jpg', grain = true }) {
  let image = sharp(Buffer.from(markup));
  if (grain) {
    const noise = await sharp({
      create: { width: w, height: h, channels: 3, background: '#808080', noise: { type: 'gaussian', mean: 128, sigma: 28 } },
    })
      .greyscale()
      .linear(0.22, 128 * 0.78)
      .png()
      .toBuffer();
    image = sharp(await image.png().toBuffer()).composite([{ input: noise, blend: 'soft-light' }]);
  }
  const target = out(file);
  mkdirSync(new URL('./', target), { recursive: true });
  if (format === 'jpg') await image.jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(fileURLToPath(target));
  else await image.png({ compressionLevel: 9, palette: !grain }).toFile(fileURLToPath(target));
  console.log('wrote', file);
}

// ── Article illustrations (1600 × 1000) ────────────────────────────────────
const W = 1600;
const H = 1000;

const art = {
  // A projector beam crossing a dark booth toward a screen.
  'last-projectionist-at-the-orpheum': () => {
    const beam = 'M 330 430 L 1600 120 L 1600 900 Z';
    const reel = (cx, cy, r) => {
      let holes = '';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        holes += `<circle cx="${n(cx + Math.cos(a) * r * 0.55)}" cy="${n(cy + Math.sin(a) * r * 0.55)}" r="${n(r * 0.2)}" fill="${c.ink}"/>`;
      }
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c.paper2}"/><circle cx="${cx}" cy="${cy}" r="${n(r * 0.12)}" fill="${c.ink}"/>${holes}`;
    };
    return svg(
      W,
      H,
      `<rect width="${W}" height="${H}" fill="${c.ink}"/>
       <path d="${beam}" fill="${c.red}"/>
       ${halftone({ w: W, h: H, cell: 20, angle: 30, field: (u, v) => 0.95 - u * 0.75 + Math.abs(v - 0.5) * 0.2, fill: c.paper, clip: 'beam' })}
       <rect x="1380" y="210" width="220" height="600" fill="${c.paper}"/>
       ${halftone({ x: 1380, y: 210, w: 220, h: 600, cell: 14, angle: 15, field: linear(-1, 0, 0.1, 0.7), fill: c.mustard })}
       <rect x="120" y="360" width="250" height="150" fill="${c.paper3}"/>
       <rect x="120" y="500" width="250" height="26" fill="${c.mustard}"/>
       <circle cx="345" cy="432" r="48" fill="${c.ink}"/><circle cx="345" cy="432" r="30" fill="${c.mustard}"/>
       ${reel(190, 225, 135)}${reel(430, 200, 105)}
       <rect x="150" y="526" width="40" height="330" fill="${c.paper3}"/><rect x="300" y="526" width="40" height="330" fill="${c.paper3}"/>
       <rect x="90" y="856" width="310" height="24" fill="${c.paper3}"/>`,
      `<clipPath id="beam"><path d="${beam}"/></clipPath>`,
    );
  },

  // Four silos; the choir's sound rings out from their feet.
  'choir-in-the-grain-elevator': () => {
    let silos = '';
    const xs = [250, 520, 790, 1060];
    xs.forEach((x, i) => {
      const top = 260 + (i % 2) * 70;
      silos += `<path d="M ${x} 1000 V ${top + 110} A 110 110 0 0 1 ${x + 220} ${top + 110} V 1000 Z" fill="${i === 2 ? c.ink : c.mustard}"/>`;
      silos += `<rect x="${x + 96}" y="${top + 150}" width="28" height="${700 - top}" fill="${i === 2 ? c.mustard : c.ink}"/>`;
    });
    let arcs = '';
    for (let i = 0; i < 7; i++) {
      const r = 220 + i * 120;
      arcs += `<circle cx="1300" cy="1000" r="${r}" fill="none" stroke="${c.red}" stroke-width="${i % 2 ? 10 : 22}"/>`;
    }
    return svg(
      W,
      H,
      `<rect width="${W}" height="${H}" fill="${c.paper}"/>
       ${halftone({ w: W, h: 620, cell: 22, angle: 45, field: linear(0, -1, 0, 0.85), fill: c.cobalt })}
       <g clip-path="url(#ground)">${arcs}</g>
       ${silos}
       <rect x="0" y="930" width="${W}" height="70" fill="${c.ink}"/>`,
      `<clipPath id="ground"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath>`,
    );
  },

  // A tilted stack of photocopied zines, one stapled spine on top.
  'zine-library-above-the-laundromat': () => {
    const sheets = [
      { x: 360, y: 250, w: 520, h: 680, r: -11, f: c.cobalt },
      { x: 520, y: 210, w: 520, h: 680, r: 7, f: c.green },
      { x: 700, y: 180, w: 520, h: 680, r: -4, f: c.mustard },
      { x: 860, y: 230, w: 520, h: 680, r: 10, f: c.paper },
    ];
    let stack = '';
    sheets.forEach((s, i) => {
      const cx = s.x + s.w / 2;
      const cy = s.y + s.h / 2;
      stack += `<g transform="rotate(${s.r} ${cx} ${cy})">`;
      stack += `<rect x="${s.x + 18}" y="${s.y + 22}" width="${s.w}" height="${s.h}" fill="${c.ink}"/>`;
      stack += `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="${s.f}"/>`;
      if (i === sheets.length - 1) {
        stack += halftone({ x: s.x + 60, y: s.y + 80, w: 400, h: 300, cell: 16, angle: 20, field: radial(0.4, 0.45, 0.6, 1, 0), fill: c.ink });
        stack += `<rect x="${s.x + 60}" y="${s.y + 430}" width="400" height="34" fill="${c.red}"/>`;
        stack += `<rect x="${s.x + 60}" y="${s.y + 490}" width="300" height="14" fill="${c.ink}"/><rect x="${s.x + 60}" y="${s.y + 520}" width="340" height="14" fill="${c.ink}"/><rect x="${s.x + 60}" y="${s.y + 550}" width="260" height="14" fill="${c.ink}"/>`;
        stack += `<rect x="${s.x - 6}" y="${s.y + 150}" width="20" height="60" fill="${c.muted}"/><rect x="${s.x - 6}" y="${s.y + 470}" width="20" height="60" fill="${c.muted}"/>`;
      }
      stack += `</g>`;
    });
    return svg(
      W,
      H,
      `<rect width="${W}" height="${H}" fill="${c.paper2}"/>
       ${halftone({ w: W, h: H, cell: 26, angle: 45, field: radial(0.5, 0.95, 0.9, 0.7, 0), fill: c.rule })}
       ${stack}`,
    );
  },

  // A record and its sleeve, the grooves picked out in hairlines.
  'what-the-record-shops-are-playing': () => {
    let grooves = '';
    for (let r = 200; r < 430; r += 14) grooves += `<circle cx="980" cy="500" r="${r}" fill="none" stroke="${c.muted}" stroke-width="2" opacity="0.55"/>`;
    return svg(
      W,
      H,
      `<rect width="${W}" height="${H}" fill="${c.paper}"/>
       <rect x="200" y="120" width="760" height="760" fill="${c.green}"/>
       ${halftone({ x: 200, y: 120, w: 760, h: 760, cell: 18, angle: 45, field: linear(1, 1, 0.05, 0.9), fill: c.ink })}
       <rect x="260" y="180" width="300" height="40" fill="${c.paper}"/>
       <circle cx="980" cy="500" r="450" fill="${c.ink}"/>
       ${grooves}
       <circle cx="980" cy="500" r="160" fill="${c.red}"/>
       <rect x="890" y="455" width="180" height="16" fill="${c.paper}"/>
       <rect x="910" y="530" width="140" height="10" fill="${c.paper}"/>
       <circle cx="980" cy="500" r="16" fill="${c.paper}"/>`,
    );
  },

  // Bent tube lettering-without-letters: one continuous neon line.
  'the-neon-benders-of-mill-street': () => {
    const path = 'M 230 700 C 230 380 520 300 600 520 S 900 760 960 470 S 1240 180 1370 420';
    return svg(
      W,
      H,
      `<rect width="${W}" height="${H}" fill="${c.ink}"/>
       ${halftone({ w: W, h: H, cell: 18, angle: 45, field: (u, v) => 0.75 - Math.abs(v - 0.55 + 0.25 * Math.sin(u * 6)) * 2.2, fill: c.red })}
       <path d="${path}" fill="none" stroke="${c.red}" stroke-width="62" stroke-linecap="round"/>
       <path d="${path}" fill="none" stroke="${c.paper}" stroke-width="16" stroke-linecap="round"/>
       <path d="M 1370 420 L 1370 900" stroke="${c.muted}" stroke-width="8"/>
       <path d="M 230 700 L 230 900" stroke="${c.muted}" stroke-width="8"/>
       <rect x="160" y="900" width="1290" height="20" fill="${c.muted}"/>
       <circle cx="230" cy="700" r="30" fill="${c.mustard}"/><circle cx="1370" cy="420" r="30" fill="${c.mustard}"/>`,
    );
  },

  // A cog, a wrench handle and loose screws on the bench.
  'repair-cafe-fixes-what-manufacturers-wont': () => {
    const cx = 760;
    const cy = 520;
    let teeth = '';
    for (let i = 0; i < 12; i++) teeth += `<rect x="${cx - 46}" y="${cy - 400}" width="92" height="140" fill="${c.cobalt}" transform="rotate(${i * 30} ${cx} ${cy})"/>`;
    const screw = (x, y, a) =>
      `<g transform="rotate(${a} ${x} ${y})"><circle cx="${x}" cy="${y}" r="46" fill="${c.ink}"/><rect x="${x - 34}" y="${y - 7}" width="68" height="14" fill="${c.paper}"/></g>`;
    return svg(
      W,
      H,
      `<rect width="${W}" height="${H}" fill="${c.paper}"/>
       ${halftone({ w: W, h: H, cell: 24, angle: 45, field: linear(0, 1, 0, 0.5), fill: c.rule })}
       ${teeth}
       <circle cx="${cx}" cy="${cy}" r="300" fill="${c.cobalt}"/>
       ${halftone({ x: cx - 300, y: cy - 300, w: 600, h: 600, cell: 16, angle: 30, field: radial(0.3, 0.3, 0.9, 0.9, 0), fill: c.paper, clip: 'hub' })}
       <circle cx="${cx}" cy="${cy}" r="110" fill="${c.paper}"/>
       <g transform="rotate(-32 1000 560)"><rect x="560" y="520" width="900" height="84" fill="${c.red}"/><circle cx="1460" cy="562" r="96" fill="${c.red}"/><rect x="1440" y="530" width="120" height="64" fill="${c.paper}"/></g>
       ${screw(260, 820, 20)}${screw(1330, 230, -15)}${screw(1420, 860, 60)}`,
      `<clipPath id="hub"><circle cx="${cx}" cy="${cy}" r="300"/></clipPath>`,
    );
  },

  // Rooftop antennas linked into a mesh at dusk.
  'mesh-network-kept-brannock-online': () => {
    const roofs = [
      [0, 640, 240], [240, 700, 180], [420, 560, 220], [640, 680, 160], [800, 600, 240], [1040, 720, 170], [1210, 580, 200], [1410, 660, 190],
    ];
    const nodes = roofs.map(([x, y, w], i) => [x + w / 2, y - 120 - (i % 3) * 40]);
    let links = '';
    const pairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [0, 2], [2, 4], [4, 6], [1, 3], [3, 5], [5, 7], [2, 6]];
    for (const [a, b] of pairs) links += `<line x1="${n(nodes[a][0])}" y1="${n(nodes[a][1])}" x2="${n(nodes[b][0])}" y2="${n(nodes[b][1])}" stroke="${c.red}" stroke-width="8"/>`;
    let city = '';
    roofs.forEach(([x, y, w], i) => {
      const [nx, ny] = nodes[i];
      city += `<rect x="${x}" y="${y}" width="${w}" height="${H - y}" fill="${c.ink}"/>`;
      city += `<rect x="${nx - 4}" y="${ny}" width="8" height="${y - ny}" fill="${c.ink}"/>`;
      for (let wy = y + 50; wy < H - 40; wy += 90) city += `<rect x="${x + 30}" y="${wy}" width="${w - 60}" height="26" fill="${i % 2 ? c.mustard : c.paper3}" opacity="${(i + wy) % 3 ? 1 : 0.35}"/>`;
    });
    let dots = '';
    nodes.forEach(([x, y]) => (dots += `<circle cx="${n(x)}" cy="${n(y)}" r="26" fill="${c.paper}"/><circle cx="${n(x)}" cy="${n(y)}" r="11" fill="${c.red}"/>`));
    return svg(
      W,
      H,
      `<rect width="${W}" height="${H}" fill="${c.cobalt}"/>
       ${halftone({ w: W, h: H, cell: 20, angle: 45, field: linear(0, -1, -0.1, 1), fill: c.ink })}
       <circle cx="1280" cy="200" r="90" fill="${c.mustard}"/>
       ${links}${city}${dots}`,
    );
  },

  // Bands of river water with sensor buoys riding them.
  'sensors-that-watch-the-tamsin': () => {
    const wave = (y0, amp, phase, fill) => {
      let d = `M 0 ${y0}`;
      for (let x = 0; x <= W; x += 20) d += ` L ${x} ${n(y0 + Math.sin(x / 140 + phase) * amp)}`;
      return `<path d="${d} L ${W} ${H} L 0 ${H} Z" fill="${fill}"/>`;
    };
    const buoy = (x, y) =>
      `<rect x="${x - 5}" y="${y - 250}" width="10" height="210" fill="${c.ink}"/><circle cx="${x}" cy="${y - 256}" r="16" fill="${c.ink}"/><path d="M ${x - 85} ${y - 50} h 170 l -24 100 h -122 Z" fill="${c.red}"/><rect x="${x - 85}" y="${y - 50}" width="170" height="26" fill="${c.paper}"/>`;
    const y1 = (x) => 470 + Math.sin(x / 140 + 0.4) * 34;
    return svg(
      W,
      H,
      `<rect width="${W}" height="${H}" fill="${c.paper}"/>
       ${halftone({ w: W, h: 520, cell: 22, angle: 45, field: radial(0.78, 0.25, 0.55, 0.9, 0), fill: c.mustard })}
       ${wave(470, 34, 0.4, c.green)}
       ${halftone({ y: 430, w: W, h: 570, cell: 18, angle: 30, field: linear(0, 1, 0, 0.8), fill: c.ink, clip: 'river' })}
       ${wave(650, 40, 2.1, c.cobalt)}
       ${wave(820, 30, 4.2, c.ink)}
       ${buoy(420, y1(420))}${buoy(1080, y1(1080))}`,
      `<clipPath id="river"><path d="${(() => {
        let d = `M 0 470`;
        for (let x = 0; x <= W; x += 20) d += ` L ${x} ${n(y1(x))}`;
        return `${d} L ${W} ${H} L 0 ${H} Z`;
      })()}"/></clipPath>`,
    );
  },

  // A transit-map route through the night, one lit stop.
  'night-bus-that-maps-the-valley': () => {
    const route = 'M -40 760 H 360 L 560 560 H 980 L 1180 360 H 1640';
    const stops = [[180, 760], [460, 660], [700, 560], [980, 560], [1180, 360], [1440, 360]];
    let s = '';
    stops.forEach(([x, y], i) => (s += `<circle cx="${x}" cy="${y}" r="34" fill="${c.paper}" stroke="${c.ink}" stroke-width="14"/>${i === 3 ? `<circle cx="${x}" cy="${y}" r="16" fill="${c.red}"/>` : ''}`));
    return svg(
      W,
      H,
      `<rect width="${W}" height="${H}" fill="${c.ink}"/>
       ${halftone({ w: W, h: H, cell: 18, angle: 45, field: radial(0.61, 0.56, 0.45, 0.85, 0), fill: c.mustard })}
       <path d="M -40 860 H 420 L 620 660 H 1640" fill="none" stroke="${c.green}" stroke-width="26" stroke-linejoin="round"/>
       <path d="${route}" fill="none" stroke="${c.mustard}" stroke-width="54" stroke-linejoin="round"/>
       ${s}
       <rect x="1180" y="640" width="260" height="120" fill="${c.red}"/>
       <rect x="1200" y="660" width="70" height="44" fill="${c.paper}"/><rect x="1290" y="660" width="70" height="44" fill="${c.paper}"/>
       <circle cx="1230" cy="770" r="26" fill="${c.paper3}"/><circle cx="1390" cy="770" r="26" fill="${c.paper3}"/>`,
    );
  },

  // A row of storefronts; the anchor's footprint is left as a void.
  'when-the-anchor-store-leaves': () => {
    let shops = '';
    for (let i = 0; i < 6; i++) {
      const x = 120 + i * 150;
      shops += `<rect x="${x}" y="420" width="130" height="380" fill="${i === 2 ? c.green : i === 4 ? c.cobalt : c.paper3}"/>`;
      shops += `<rect x="${x + 20}" y="460" width="90" height="140" fill="${c.paper}"/>`;
      shops += `<rect x="${x}" y="400" width="130" height="24" fill="${c.ink}"/>`;
    }
    return svg(
      W,
      H,
      `<rect width="${W}" height="${H}" fill="${c.paper}"/>
       <rect x="80" y="360" width="1440" height="40" fill="${c.ink}"/>
       ${shops}
       <rect x="1040" y="420" width="460" height="380" fill="${c.paper2}"/>
       ${halftone({ x: 1040, y: 420, w: 460, h: 380, cell: 16, angle: 45, field: linear(-1, 1, 0.1, 0.75), fill: c.red })}
       <rect x="1040" y="420" width="460" height="380" fill="none" stroke="${c.red}" stroke-width="12" stroke-dasharray="36 22"/>
       <rect x="0" y="800" width="${W}" height="200" fill="${c.ink}"/>
       ${halftone({ y: 800, w: W, h: 200, cell: 20, angle: 0, field: linear(0, -1, 0.1, 0.5), fill: c.muted })}
       <rect x="160" y="880" width="120" height="16" fill="${c.paper}"/><rect x="420" y="880" width="120" height="16" fill="${c.paper}"/><rect x="680" y="880" width="120" height="16" fill="${c.paper}"/><rect x="940" y="880" width="120" height="16" fill="${c.paper}"/><rect x="1200" y="880" width="120" height="16" fill="${c.paper}"/>`,
    );
  },

  // Fibonacci squares winding into a shell: slow, deliberate growth.
  'in-praise-of-the-slow-website': () => {
    const fills = [c.mustard, c.cobalt, c.paper2, c.green, c.red, c.paper2, c.ink, c.mustard];
    const k = Math.min(W / 34, H / 21) * 0.92;
    const ox = (W - 34 * k) / 2;
    const oy = (H - 21 * k) / 2;
    // Remaining rectangle; each square is cut from its left, top, right, bottom in turn.
    let [rx, ry, rw, rh] = [0, 0, 34, 21];
    let squares = '';
    let arcs = '';
    [21, 13, 8, 5, 3, 2, 1, 1].forEach((s, i) => {
      let x;
      let y;
      const dir = i % 4;
      if (dir === 0) [x, y, rx, rw] = [rx, ry, rx + s, rw - s];
      else if (dir === 1) [x, y, ry, rh] = [rx, ry, ry + s, rh - s];
      else if (dir === 2) [x, y, rw] = [rx + rw - s, ry, rw - s];
      else [x, y, rh] = [rx, ry + rh - s, rh - s];
      const [fx, fy, tx, ty] = [
        [x, y + s, x + s, y],
        [x, y, x + s, y + s],
        [x + s, y, x, y + s],
        [x + s, y + s, x, y],
      ][dir];
      const p = (v, o) => n(o + v * k);
      squares += `<rect x="${p(x, ox)}" y="${p(y, oy)}" width="${n(s * k)}" height="${n(s * k)}" fill="${fills[i]}" stroke="${c.ink}" stroke-width="6"/>`;
      arcs += `<path d="M ${p(fx, ox)} ${p(fy, oy)} A ${n(s * k)} ${n(s * k)} 0 0 1 ${p(tx, ox)} ${p(ty, oy)}" fill="none" stroke="${c.ink}" stroke-width="14" stroke-linecap="round"/>`;
    });
    return svg(
      W,
      H,
      `<rect width="${W}" height="${H}" fill="${c.paper}"/>
       ${halftone({ w: W, h: H, cell: 22, angle: 45, field: radial(0.5, 0.5, 0.75, 0, 0.55), fill: c.rule })}
       ${squares}
       ${halftone({ x: ox, y: oy, w: 21 * k, h: 21 * k, cell: 16, angle: 45, field: radial(1, 1, 1.2, 0.7, 0), fill: c.ink, clip: 'big' })}
       ${arcs}`,
      `<clipPath id="big"><rect x="${n(ox)}" y="${n(oy)}" width="${n(21 * k)}" height="${n(21 * k)}"/></clipPath>`,
    );
  },

  // Plan view of a plain square: paving, trees, one bench.
  'the-case-for-a-boring-town-square': () => {
    let paving = '';
    for (let x = 0; x <= W; x += 80) paving += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="${c.rule}" stroke-width="3"/>`;
    for (let y = 0; y <= H; y += 80) paving += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${c.rule}" stroke-width="3"/>`;
    let trees = '';
    const rand = rng(7);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) {
        if ((i === 1 || i === 2) && j === 1) continue;
        const x = 360 + i * 300;
        const y = 220 + j * 280;
        const r = 92 + rand() * 18;
        trees += `<circle cx="${x}" cy="${y}" r="${n(r)}" fill="${c.green}"/>`;
        trees += halftone({ x: x - r, y: y - r, w: r * 2, h: r * 2, cell: 12, angle: 45, field: radial(0.3, 0.3, 1, 0, 0.9), fill: c.ink, clip: `t${i}${j}` });
      }
    }
    let clips = '';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) clips += `<clipPath id="t${i}${j}"><circle cx="${360 + i * 300}" cy="${220 + j * 280}" r="100"/></clipPath>`;
    return svg(
      W,
      H,
      `<rect width="${W}" height="${H}" fill="${c.paper3}"/>
       ${paving}
       <rect x="560" y="400" width="480" height="200" fill="${c.paper}"/>
       <path d="M 0 1000 L 1600 0" stroke="${c.paper}" stroke-width="56"/>
       ${trees}
       <rect x="700" y="482" width="200" height="36" fill="${c.red}"/>
       <rect x="710" y="518" width="14" height="22" fill="${c.ink}"/><rect x="876" y="518" width="14" height="22" fill="${c.ink}"/>`,
      clips,
    );
  },
};

// ── Author monograms (400 × 400), letters built from shapes ────────────────
const A = 400;
const avatars = {
  'odile-marsh': () =>
    svg(
      A,
      A,
      `<rect width="${A}" height="${A}" fill="${c.mustard}"/>
       ${halftone({ w: A, h: A, cell: 12, angle: 45, field: linear(1, 1, -0.4, 0.9), fill: c.red })}
       <circle cx="200" cy="200" r="118" fill="none" stroke="${c.ink}" stroke-width="64"/>`,
    ),
  'teo-brannigan': () =>
    svg(
      A,
      A,
      `<rect width="${A}" height="${A}" fill="${c.cobalt}"/>
       ${halftone({ w: A, h: A, cell: 12, angle: 30, field: radial(0.85, 0.85, 0.8, 0.9, 0), fill: c.ink })}
       <rect x="88" y="86" width="224" height="62" fill="${c.paper}"/>
       <rect x="169" y="86" width="62" height="228" fill="${c.paper}"/>`,
    ),
  'priya-ravindran': () =>
    svg(
      A,
      A,
      `<rect width="${A}" height="${A}" fill="${c.paper2}"/>
       ${halftone({ w: A, h: A, cell: 12, angle: 45, field: linear(-1, 1, -0.3, 0.8), fill: c.green })}
       <rect x="112" y="80" width="62" height="240" fill="${c.ink}"/>
       <path d="M 143 80 H 220 A 74 74 0 0 1 220 228 H 143" fill="none" stroke="${c.ink}" stroke-width="62"/>
       <circle cx="226" cy="154" r="16" fill="${c.red}"/>`,
    ),
  'calum-whitlow': () =>
    svg(
      A,
      A,
      `<rect width="${A}" height="${A}" fill="${c.green}"/>
       ${halftone({ w: A, h: A, cell: 12, angle: 45, field: radial(0.15, 0.15, 0.9, 0.85, 0), fill: c.ink })}
       <path d="M 285 118 A 112 112 0 1 0 285 282" fill="none" stroke="${c.paper}" stroke-width="64"/>
       <rect x="300" y="182" width="36" height="36" fill="${c.red}"/>`,
    ),
};

// ── Default Open Graph image (1200 × 630): no text, so it suits any site ───
function ogImage() {
  const w = 1200;
  const h = 630;
  let grid = '';
  for (let i = 1; i < 12; i++) grid += `<line x1="${i * 100}" y1="0" x2="${i * 100}" y2="${h}" stroke="${c.muted}" stroke-width="1" opacity="0.5"/>`;
  return svg(
    w,
    h,
    `<rect width="${w}" height="${h}" fill="${c.ink}"/>
     ${grid}
     <circle cx="820" cy="315" r="250" fill="${c.red}"/>
     ${halftone({ x: 570, y: 65, w: 500, h: 500, cell: 18, angle: 45, field: radial(0.35, 0.3, 0.95, 0.72, 0), fill: c.paper, clip: 'disc' })}
     <rect x="100" y="100" width="300" height="72" fill="${c.paper}"/>
     <rect x="100" y="210" width="200" height="22" fill="${c.mustard}"/>
     <rect x="100" y="250" width="160" height="22" fill="${c.cobalt}"/>
     <rect x="100" y="290" width="120" height="22" fill="${c.green}"/>
     <rect x="100" y="458" width="300" height="10" fill="${c.paper}"/>
     <rect x="100" y="486" width="240" height="10" fill="${c.paper}"/>
     <rect x="100" y="514" width="270" height="10" fill="${c.paper}"/>`,
    `<clipPath id="disc"><circle cx="820" cy="315" r="250"/></clipPath>`,
  );
}

// ── Mark: ink page, red department tab, three cover lines ──────────────────
function mark(size) {
  const s = size / 32;
  return svg(
    size,
    size,
    `<rect width="${size}" height="${size}" fill="${c.ink}"/>
     <rect x="${5 * s}" y="${5 * s}" width="${12 * s}" height="${7 * s}" fill="${c.red}"/>
     <rect x="${5 * s}" y="${16 * s}" width="${22 * s}" height="${3 * s}" fill="${c.paper}"/>
     <rect x="${5 * s}" y="${21.5 * s}" width="${16 * s}" height="${3 * s}" fill="${c.paper}"/>`,
  );
}

// ── Run ───────────────────────────────────────────────────────────────────
for (const [slug, draw] of Object.entries(art)) await render(draw(), `src/assets/art/${slug}.jpg`, { w: W, h: H });
for (const [id, draw] of Object.entries(avatars)) await render(draw(), `src/assets/authors/${id}.png`, { w: A, h: A, format: 'png', grain: false });
await render(ogImage(), 'public/og-default.png', { w: 1200, h: 630, format: 'png', grain: false });
await render(mark(512), 'public/logo.png', { w: 512, h: 512, format: 'png', grain: false });
writeFileSync(out('public/favicon.svg'), mark(32) + '\n');
console.log('wrote public/favicon.svg');
