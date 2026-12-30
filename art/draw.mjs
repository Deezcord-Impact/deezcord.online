// Draws the street four times, once for each way to see it. Run: node art/draw.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { FAR_WIDTH, WIDTH, antenna, cat, garden, nodes, rider, shapes, wheel } from './street.mjs';

const out = new URL('../site/street/', import.meta.url);
const parts = new URL('../site/parts/', import.meta.url);
mkdirSync(out, { recursive: true });

let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const n = v => String(Math.round(v * 10) / 10);

const GLYPHS = {
  A: [[0, 6, 2, 0, 4, 6], [1, 4, 3, 4]], C: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5]], D: [[0, 0, 0, 6, 2.6, 6, 4, 4.5, 4, 1.5, 2.6, 0, 0, 0]],
  E: [[4, 0, 0, 0, 0, 6, 4, 6], [0, 3, 3, 3]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], I: [[2, 0, 2, 6]], L: [[0, 0, 0, 6, 4, 6]],
  M: [[0, 6, 0, 0, 2, 3, 4, 0, 4, 6]], N: [[0, 6, 0, 0, 4, 6, 4, 0]], O: [[1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0]],
  P: [[0, 6, 0, 0, 3, 0, 4, 1, 4, 2.4, 3, 3.4, 0, 3.4]], R: [[0, 6, 0, 0, 3, 0, 4, 1, 4, 2.2, 3, 3.2, 0, 3.2], [2, 3.2, 4, 6]],
  S: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 2, 1, 3, 3, 3, 4, 4, 4, 5, 3, 6, 1, 6, 0, 5]], T: [[0, 0, 4, 0], [2, 0, 2, 6]], U: [[0, 0, 0, 5, 1, 6, 3, 6, 4, 5, 4, 0]], '-': [[1, 3, 3, 3]],
};

function lettering({ t, x, y, h }) {
  const k = h / 6;
  const left = x - (t.length * 5.6 - 1.6) * k / 2;
  return [...t].flatMap((c, i) => GLYPHS[c].map(g => {
    const p = [];
    for (let j = 0; j < g.length; j += 2) p.push([left + (i * 5.6 + g[j]) * k, y - h / 2 + g[j + 1] * k]);
    return { points: p, closed: false };
  }));
}

function flatten(shape) {
  if (shape.t) return lettering(shape);
  const parts = [];
  let cur;
  let x;
  let y;
  for (const [, c, args] of shape.d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const v = (args.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number);
    const to = (a, b) => cur.points.push([(x = a), (y = b)]);
    if (c === 'M') {
      cur = { points: [], closed: false };
      parts.push(cur);
      to(v[0], v[1]);
      for (let i = 2; i < v.length; i += 2) to(v[i], v[i + 1]);
    } else if (c === 'L') for (let i = 0; i < v.length; i += 2) to(v[i], v[i + 1]);
    else if (c === 'H') to(v[0], y);
    else if (c === 'V') to(x, v[0]);
    else if (c === 'Z') cur.closed = true;
    else {
      const step = c === 'Q' ? 4 : 6;
      for (let i = 0; i < v.length; i += step) {
        const [sx, sy] = [x, y];
        const q = v.slice(i, i + step);
        for (let j = 1; j <= 10; j++) {
          const t = j / 10;
          const u = 1 - t;
          if (step === 4) to(u * u * sx + 2 * u * t * q[0] + t * t * q[2], u * u * sy + 2 * u * t * q[1] + t * t * q[3]);
          else to(u ** 3 * sx + 3 * u * u * t * q[0] + 3 * u * t * t * q[2] + t ** 3 * q[4], u ** 3 * sy + 3 * u * u * t * q[1] + 3 * u * t * t * q[3] + t ** 3 * q[5]);
        }
      }
    }
  }
  return parts;
}

const trace = parts => parts.map(({ points, closed }) => `M${points.map(p => p.map(n).join(' ')).join('L')}${closed ? 'Z' : ''}`).join('');
const svg = (w, h, body, y = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${y} ${w} ${h}" width="${w}" height="${h}">${body}</svg>\n`;

function painted(list, fill, stroke, width) {
  return list.map(s => {
    if (s.line || s.t) return `<path d="${s.t ? trace(flatten(s)) : s.d}" fill="none" stroke="${fill[s.m] ?? stroke}" stroke-width="${s.t ? s.h / 5 : s.line}"/>`;
    return `<path d="${s.d}" fill="${fill[s.m]}"${stroke && fill[s.m] !== fill.walk ? '' : ' stroke="none"'}/>`;
  }).join('');
}

const wrap = (body, stroke, width) => `<g stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;

const enamel = { ink: '#7b3550', wall: '#ffe2c0', wall2: '#fff0d6', stone: '#f1c9bd', stone2: '#fbdccb', roof: '#e8735a', dark: '#8e3f5a', glass: '#9fd8dc', cyan: '#6cc9d6', leaf: '#58b08a', leaf2: '#7cc38f', trunk: '#b9684e', nut: '#8e4a3c', pole: '#a4556a', metal: '#c9b1bd', wood: '#c9774f', red: '#f0644f', yellow: '#ffcf4a', orange: '#ff9a45', white: '#fff6e6', skin: '#d98e66', hair: '#5e2b40', denim: '#6f7fd0', water: '#6cc0cf', steel: '#d8705f', hide: '#8a6a7c', walk: '#e9a98a', wire: '#9c4a5c', cloud: '#ffe3c4', hill: '#f9b08a', hill2: '#f29a7d', block: '#eb8a78', pane: '#ffd39a' };
writeFileSync(new URL('enamel.svg', out), svg(WIDTH, 870, wrap(painted(shapes.near, enamel, '#7b3550'), '#7b3550', 5)));
writeFileSync(new URL('enamel-far.svg', out), svg(FAR_WIDTH, 870, painted(shapes.far, enamel, '')));

const [G, H, Y, C, K] = ['#0c4a35', '#0f6b45', '#ffd119', '#f7f1e1', '#0d1f18'];
const livery = { ink: K, wall: C, wall2: C, stone: C, stone2: '#e9e0c8', roof: G, dark: K, glass: H, cyan: H, leaf: G, leaf2: H, trunk: K, nut: C, pole: K, metal: C, wood: K, red: G, yellow: C, orange: C, white: C, skin: K, hair: G, denim: H, water: H, steel: K, hide: K, walk: K, wire: K, cloud: '#ffe27a', hill: '#f5c000', hill2: '#e5ae00', block: '#d39c00', pane: Y };
writeFileSync(new URL('livery.svg', out), svg(WIDTH, 270, wrap(painted(shapes.near, livery, K).replaceAll('stroke="none"', ''), 'none', 0), 342));
writeFileSync(new URL('livery-far.svg', out), svg(FAR_WIDTH, 270, painted(shapes.far, livery, ''), 342));

function rough({ points, closed }, amp) {
  const p = closed ? [...points, points[0]] : points;
  let d = '';
  let phase = random() * 6;
  p.forEach(([x, y], i) => {
    if (!i) {
      d += `M${n(x + random() * amp)} ${n(y + random() * amp)}`;
      return;
    }
    const [a, b] = p[i - 1];
    const len = Math.hypot(x - a, y - b);
    const steps = Math.max(1, Math.round(len / 34));
    for (let j = 1; j <= steps; j++) {
      phase += 0.9;
      const o = Math.sin(phase) * amp + random() * amp * 0.5;
      const t = j / steps + (j === steps && i === p.length - 1 ? 5 / (len + 1) : 0);
      d += `L${n(a + (x - a) * t + ((y - b) / (len || 1)) * o)} ${n(b + (y - b) * t - ((x - a) / (len || 1)) * o)}`;
    }
  });
  return d;
}

function hatch(parts, gap) {
  const edges = parts.filter(p => p.closed).flatMap(({ points }) => points.map((p, i) => [p, points[(i + 1) % points.length]]));
  if (!edges.length) return '';
  const key = ([x, y]) => x + y;
  const all = edges.flat().map(key);
  let d = '';
  for (let k = Math.min(...all) + gap; k < Math.max(...all); k += gap) {
    const hits = [];
    for (const [p, q] of edges) {
      const [a, b] = [key(p) - k, key(q) - k];
      if (a * b < 0) hits.push(p[0] + ((q[0] - p[0]) * a) / (a - b));
    }
    hits.sort((a, b) => a - b);
    for (let i = 0; i + 1 < hits.length; i += 2) if (hits[i + 1] - hits[i] > 3) d += `M${n(hits[i] + random())} ${n(k - hits[i])}L${n(hits[i + 1] + random())} ${n(k - hits[i + 1])}`;
  }
  return d;
}

const inWindow = s => s.t ? s.y > 330 && s.y < 620 : flatten(s).some(p => p.points.some(([, y]) => y > 336)) && flatten(s).some(p => p.points.some(([, y]) => y < 616));
function inked(list, width, tone, amp, tint = {}) {
  return list.map(s => {
    const parts = flatten(s);
    const paper = s.line || s.t ? '' : `<path d="${s.d}" fill="${tint[s.m] ?? '#f8f7f3'}" stroke="none"/>`;
    const h = s.m === 'dark' || s.m === 'hair' || s.m === 'hide' ? hatch(parts, 9) : s.m === 'leaf' || s.m === 'roof' ? hatch(parts, 21) : '';
    return `${paper}<path d="${parts.map(p => rough(p, amp)).join('')}" stroke-width="${s.t ? 5 : s.line ? Math.min(s.line, 5) : width}"${s.line && tint[s.m] ? ` stroke="${tint[s.m]}"` : ''}/>${h && `<path d="${h}" stroke-width="2"/>`}`;
  }).join('').replace(/^/, `<g fill="none" stroke="${tone}" stroke-linecap="round" stroke-linejoin="round">`) + '</g>';
}

const graph = `<path d="M${nodes.map(p => p.join(' ')).join('L')}" fill="none" stroke="#c32777" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 11"/>${nodes.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 7 : 10}" fill="#c32777"/>`).join('')}`;
for (const k of [1, 2]) {
  seed = k * 991;
  writeFileSync(new URL(`ink-${k}.svg`, out), svg(WIDTH, 270, inked(shapes.near.filter(inWindow), 4, '#10211c', 1.7) + graph, 342));
}
writeFileSync(new URL('ink-far.svg', out), svg(FAR_WIDTH, 270, inked(shapes.far.filter(s => s.m !== 'pane' && inWindow(s)), 3, '#8fa39b', 2.4), 342));

const rect = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
const zigzag = (from, to, step, a, b) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => `${i ? 'L' : 'M'}${from + i * step} ${i % 2 ? b : a}`).join('');
const body = [
  { m: 'wall', d: rect(3, 24, 614, 58) },
  { m: 'wall', d: rect(3, 82, 614, 252) },
  { m: 'dark', d: rect(3, 74, 614, 8) },
  { m: 'wall', d: rect(24, 100, 572, 214) },
  { m: 'wall', d: rect(3, 334, 614, 20) },
  { m: 'ink', d: zigzag(3, 617, 15.35, 336, 352), line: 3 },
  { m: 'wall', d: rect(3, 354, 614, 230) },
  ...Array.from({ length: 13 }, (_, i) => ({ m: i % 3 === 1 ? 'yarn' : 'wall', d: `M${18 + i * 46} 84H${46 + i * 46}L${32 + i * 46} 110Z` })),
];
const ink = '#10211c';
const tint = { sprout: '#12a263', yarn: '#c32777', wood: '#efe6d2' };
const spokes = Array.from({ length: 8 }, (_, i) => [80 + Math.cos((i * Math.PI) / 4) * 56, 80 + Math.sin((i * Math.PI) / 4) * 56]);
const disc = (x, y, r) => `M${x - r} ${y}C${x - r} ${y - r * 0.55} ${x - r * 0.55} ${y - r} ${x} ${y - r}C${x + r * 0.55} ${y - r} ${x + r} ${y - r * 0.55} ${x + r} ${y}C${x + r} ${y + r * 0.55} ${x + r * 0.55} ${y + r} ${x} ${y + r}C${x - r * 0.55} ${y + r} ${x - r} ${y + r * 0.55} ${x - r} ${y}Z`;
const tile = (name, w, h, content) => writeFileSync(new URL(name, parts), svg(w, h, content).replace('<svg ', '<svg preserveAspectRatio="none" '));
seed = 1201;
tile('ink-body.svg', 620, 590, inked(body, 5, ink, 1.6, { yarn: '#c32777' }));
tile('ink-roof.svg', 560, 200, inked(garden, 5, ink, 1.4, tint));
tile('ink-wheel.svg', 160, 160, inked([
  { m: 'hair', d: disc(80, 80, 75) },
  { m: 'wall', d: disc(80, 80, 60) },
  ...spokes.map(([x, y]) => ({ m: 'ink', d: `M80 80L${x} ${y}`, line: 4 })),
], 5, ink, 1.3) + [...spokes, [80, 80]].map(([x, y], i) => `<circle cx="${n(x)}" cy="${n(y)}" r="${i === 8 ? 12 : 8}" fill="#c32777" stroke="${ink}" stroke-width="3"/>`).join(''));
const bulbs = [15, 46, 77, 108].map(x => ({ m: 'wall', d: disc(x, 20, 8) }));
tile('ink-lamps.svg', 124, 32, inked([{ m: 'ink', d: 'M0 10Q31 16 62 10Q93 16 124 10', line: 3 }, ...bulbs], 3, ink, 0.6));
tile('ink-lit.svg', 124, 32, bulbs.map((b, i) => `<path d="${b.d}" fill="${i % 2 ? '#c32777' : '#ffd77a'}"/>`).join(''));
tile('ink-fender.svg', 184, 92, inked([{ m: 'roof', d: 'M4 92C4 42 42 4 92 4C142 4 180 42 180 92H166C166 52 134 20 92 20C50 20 18 52 18 92Z' }], 5, ink, 1.2));

const strides = [0, 1, 2, 3, 4];
const sheet = draw => strides.map(i => `<g transform="translate(${i * 160} 0)">${draw(cat(i))}</g>`).join('');
tile('cat-enamel.svg', 800, 110, sheet(list => wrap(painted(list.map(s => (s.line ? { ...s, line: s.line + 7, m: 'ink' } : s)), { ...enamel, ink: '#1d1430' }), '#1d1430', 5) + wrap(painted(list.filter(s => s.line), { hair: '#3a2f5c', white: '#fff6e6' }), 'none', 0)));
tile('cat-livery.svg', 800, 110, sheet(list => wrap(painted(list, { hair: K, white: C, yellow: Y }).replaceAll('stroke="none"', ''), 'none', 0)));
tile('cat-ink.svg', 800, 110, sheet(list => inked(list.map(s => (s.line ? { ...s, line: 9 } : s)), 4, ink, 1)));

const COL = 7.2;
const ROW = 12.6;
const LAP = 120;
const chars = { off: '  g', wall: '. d', wall2: ': d', stone: ': d', stone2: '. d', roof: '= g', dark: '# d', glass: 'o g', cyan: '~ g', leaf: '% g', leaf2: '" g', trunk: '| g', nut: '@ a', pole: '| w', metal: '# g', wood: '= g', red: '* a', yellow: '+ a', orange: 'O a', white: '. w', skin: '@ w', hair: '# w', denim: 'n d', water: '~ d', steel: '# g', hide: '% d', walk: '_ d', wire: '- d', ink: '- g', cloud: '  d', hill: '. d', hill2: ': d', block: ': d', pane: '. a' };
const soft = ['hill', 'hill2', 'block', 'leaf', 'pane', 'cloud', 'walk'];

const inside = (parts, x, y) => {
  let hit = false;
  for (const { points } of parts) for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [[a, b], [c, d]] = [points[i], points[j]];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
};

function type(cols, rows, top, list, fine = false) {
  const grid = Array.from({ length: rows }, () => Array(cols).fill([' ', '']));
  const put = (c, r, ch, tone) => r >= 0 && r < rows && c >= 0 && c < cols && (grid[r][c] = [ch, tone]);
  for (const s of list) {
    const [ch, , tone] = chars[s.m];
    if (s.t) {
      [...s.t].forEach((c, i) => put(Math.round(s.x / COL - s.t.length) + i * 2, Math.floor((s.y - top) / ROW), c, 'w'));
      continue;
    }
    const parts = flatten(s);
    const xs = parts.flatMap(p => p.points.map(q => q[0]));
    const [lo, hi] = [Math.min(...xs), Math.max(...xs)];
    if (!s.line) for (let r = 0; r < rows; r++) for (let c = Math.floor(lo / COL); c <= hi / COL; c++) if (inside(parts, (c + 0.5) * COL, top + (r + 0.5) * ROW)) put(c, r, ch, tone);
    if (soft.includes(s.m) || (hi - lo < 15 && !fine)) continue;
    const cells = new Map();
    for (const { points, closed } of parts) points.forEach((p, i) => {
      const q = points[i + 1] ?? (closed ? points[0] : p);
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
      const len = Math.hypot(dx, dy);
      const sign = dx < 0 || (dx === 0 && dy < 0) ? -1 : 1;
      for (let t = 0; t < len; t += 2) {
        const row = (p[1] + (dy * t) / len - top) / ROW;
        const id = `${Math.floor((p[0] + (dx * t) / len) / COL)},${Math.floor(row)}`;
        const e = cells.get(id) ?? [0, 0];
        cells.set(id, [e[0] + (sign * dx) / len, e[1] + (sign * dy) / len, row % 1]);
      }
    });
    for (const [id, [dx, dy, low]] of cells) {
      const a = Math.abs(dy) / (Math.abs(dx) + 0.001);
      put(...id.split(',').map(Number), a < 0.45 ? (low > 0.5 ? '_' : '-') : a > 3.2 ? '|' : dx * dy > 0 ? '\\' : '/', tone === 'd' ? 'g' : tone);
    }
  }
  return grid;
}

const pre = (tone, grid, pick, lap = 0) => `<pre class="${tone}">${grid.map(row => [...row, ...row.slice(0, lap)].map(pick).join('').trimEnd()).join('\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</pre>`;
const tones = (grid, lap) => ['d', 'g', 'a', 'w'].map(tone => pre(tone, grid, ([c, k]) => (k === tone ? c : ' '), lap)).join('');
const file = new URL('../site/friends/hyusecs.html', import.meta.url);
const street = type(WIDTH / COL, 20, 352, [...shapes.far, ...shapes.far.map(s => ({ ...s, d: s.d.replace(/([MLQC])([^MLHVQCZ]*)|H([\d.-]+)/g, (_, c, v, h) => (h ? `H${+h + FAR_WIDTH}` : c + v.trim().split(/ +/).map((k, i) => (i % 2 ? k : +k + FAR_WIDTH)).join(' '))) })), ...shapes.near]);
const figure = type(30, 16, 0, rider);
const roof = type(47, 16, 0, antenna, true);
const reel = (steps, cols, rows, draw) => steps.flatMap(i => type(cols, rows, 0, draw(i), true));
const tyre = reel([0, 1, 2, 3, 4, 5], 26, 14, wheel);
const stray = reel(strides, 23, 9, cat);
const between = (html, name, content) => html.replace(new RegExp(`(<!-- ${name} -->)[^]*?(<!-- /${name} -->)`), (_, a, b) => a + content + b);
const mask = grid => pre('k', grid, ([, k]) => (k ? '█' : ' '));
writeFileSync(file, Object.entries({
  street: tones(street, LAP),
  rider: mask(figure) + tones(figure),
  roof: mask(roof) + tones(roof),
  wheel: mask(tyre) + tones(tyre),
  cat: mask(stray) + tones(stray),
}).reduce((html, [name, content]) => between(html, name, content), readFileSync(file, 'utf8')));
