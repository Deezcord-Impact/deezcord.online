// Draws the street once for each way to see it. Run: node art/draw.mjs (bake.mjs makes the paper street)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { board, flavors, mat, outline } from './toy.mjs';
import { FAR_WIDTH, WIDTH, cat, hump, nodes, page, seven, shapes, sun, title } from './street.mjs';
import { SIZE, ahead, back, hull, windows } from './inside.mjs';

const site = new URL('../site/', import.meta.url);
for (const dir of ['street/', 'parts/']) mkdirSync(new URL(dir, site), { recursive: true });

let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
let grain = 10;
const n = v => String(Math.round(v * grain) / grain);

const GLYPHS = {
  A: [[0, 6, 2, 0, 4, 6], [1, 4, 3, 4]], C: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5]], D: [[0, 0, 0, 6, 2.6, 6, 4, 4.5, 4, 1.5, 2.6, 0, 0, 0]],
  E: [[4, 0, 0, 0, 0, 6, 4, 6], [0, 3, 3, 3]], G: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 3, 2.4, 3]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], I: [[2, 0, 2, 6]], L: [[0, 0, 0, 6, 4, 6]],
  M: [[0, 6, 0, 0, 2, 3, 4, 0, 4, 6]], N: [[0, 6, 0, 0, 4, 6, 4, 0]], O: [[1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0]],
  P: [[0, 6, 0, 0, 3, 0, 4, 1, 4, 2.4, 3, 3.4, 0, 3.4]], R: [[0, 6, 0, 0, 3, 0, 4, 1, 4, 2.2, 3, 3.2, 0, 3.2], [2, 3.2, 4, 6]],
  S: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 2, 1, 3, 3, 3, 4, 4, 4, 5, 3, 6, 1, 6, 0, 5]], T: [[0, 0, 4, 0], [2, 0, 2, 6]], U: [[0, 0, 0, 5, 1, 6, 3, 6, 4, 5, 4, 0]], Z: [[0, 0, 4, 0, 0, 6, 4, 6]], '-': [[1, 3, 3, 3]],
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
const save = (name, w, h, body, y = 0) => writeFileSync(new URL(name, site), `<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" viewBox="0 ${y} ${w} ${h}" width="${w}" height="${h}">${body}</svg>\n`);
const steps = [0, 1, 2, 3, 4];
const row = (list, width, draw) => list.map((item, i) => `<g transform="translate(${n(typeof width === 'function' ? width(i) : i * width)} 0)">${draw(item, i)}</g>`).join('');
const NAME = title.reduce((sum, { w }) => sum + w, 0);
const letterAt = i => title.slice(0, i).reduce((sum, { w }) => sum + w, 0);

// Shapes that look the same become one path if nothing between them touches them. The picture stays the same, the page starts faster.
function join(paths) {
  const out = [];
  for (const path of paths) {
    const d = path.match(/ d="([^"]*)"/)[1];
    const look = path.replace(d, '');
    const pad = (path.match(/stroke-width="([\d.]+)"/)?.[1] ?? 10) / 2 + 1;
    const points = flatten({ d }).flatMap(part => part.points);
    const [x, y] = [0, 1].map(i => points.map(p => p[i])).map(v => [Math.min(...v) - pad, Math.max(...v) + pad]);
    const touches = group => group.boxes.some(([a, b]) => a[0] < x[1] && x[0] < a[1] && b[0] < y[1] && y[0] < b[1]);
    const near = group => group.look === look && group.boxes.every(([a]) => Math.max(a[1], x[1]) - Math.min(a[0], x[0]) < 480);
    let i = out.length - 1;
    while (i >= 0 && !touches(out[i]) && !near(out[i])) i--;
    if (i < 0 || touches(out[i])) i = out.push({ look, d: '', boxes: [] }) - 1;
    out[i].d += d;
    out[i].boxes.push([x, y]);
  }
  return out.map(({ look, d }) => look.replace(' d=""', ` d="${d}"`)).join('');
}

// Paint: one even outline, or none for the flat print.
function painted(list, fill, stroke) {
  return join(list.map(s => {
    if (s.line || s.t) return `<path d="${s.t ? trace(flatten(s)) : s.d}" fill="none" stroke="${fill[s.m] ?? stroke}" stroke-width="${s.t ? s.h / 5 : s.line}"/>`;
    return `<path d="${s.d}" fill="${fill[s.m]}"${stroke && fill[s.m] !== fill.walk ? '' : ' stroke="none"'}/>`;
  }));
}
const wrap = (body, stroke, width) => `<g stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;

save('street/enamel-lit.svg', FAR_WIDTH, 870, painted(shapes.far.filter((s, i) => s.m === 'pane' && i * 7 % 5 < 3), { pane: '#ffd873' }, ''));
const cream = { cat: [{ hair: '#3a2f5c', far: '#2a2147', white: '#fff6e6', yellow: '#ffcf4a' }, '#1d1430'] };
const keyed = (list, fill, line, width) => wrap(painted(list.map(s => (s.line ? { ...s, line: s.line + width * 2, m: 'key' } : { ...s, m: 'key' })), { key: line }, line), line, width * 2) + wrap(painted(list, fill, ''), 'none', 0);
save('parts/cat-enamel.svg', 800, 110, row(steps, 160, i => keyed(cat(i), cream.cat[0], cream.cat[1], 3)));

const [G, H, Y, C, K] = ['#0c4a35', '#0f6b45', '#ffd119', '#f7f1e1', '#0d1f18'];
const livery = { ink: K, wall: C, wall2: C, stone: C, stone2: '#e9e0c8', roof: G, dark: K, glass: H, cyan: H, leaf: G, leaf2: H, trunk: '#b88a00', nut: C, pole: '#d9ab00', metal: C, wood: K, red: G, yellow: C, orange: C, white: C, skin: K, hair: G, denim: H, water: H, steel: K, hide: K, walk: K, wire: '#e0b200', cloud: '#ffe27a', hill: '#f5c000', hill2: '#e5ae00', block: '#d39c00', pane: Y };
save('street/livery.svg', WIDTH, 870, wrap(painted(shapes.near, livery, K).replaceAll('stroke="none"', ''), 'none', 0));
save('street/livery-far.svg', FAR_WIDTH, 870, painted(shapes.far, livery, ''));
save('parts/cat-livery.svg', 800, 110, row(steps, 160, i => keyed(cat(i), { hair: K, far: G, white: C, yellow: Y }, C, 3)));
save('parts/sun-livery.svg', 220, 220, `<circle cx="110" cy="110" r="108" fill="${C}"/><circle cx="110" cy="110" r="92" fill="${H}"/><circle cx="110" cy="110" r="84" fill="${C}"/><path d="${seven}" fill="${K}"/>`);
save('parts/name-livery.svg', NAME, 178, row(title, letterAt, ({ outer, d }, i) => `<g transform="translate(6 8)"><g fill="${K}">${Array.from({ length: 14 }, (_, k) => `<path d="${outer}" transform="translate(${n(14.4 - k * 1.03)} ${n(9.6 - k * 0.69)})"/>`).join('')}</g><clipPath id="c${i}"><path d="${d}" clip-rule="evenodd"/></clipPath><path d="${d}" fill="${G}" fill-rule="evenodd" stroke="${C}" stroke-width="9" stroke-linejoin="round" paint-order="stroke"/><g clip-path="url(#c${i})"><g transform="translate(${-letterAt(i) - 6} 0)"><path d="${band(22, 14)}" fill="${C}"/><path d="${band(42, 7)}" fill="${Y}"/></g></g></g>`));
function band(at, wide) {
  const line = o => `C200 ${150 + o} 360 ${20 + o} 560 ${64 + o}S900 ${120 + o} 1110 ${10 + o}`;
  const back = o => `L1110 ${10 + o}C900 ${120 + o} 760 ${108 + o} 560 ${64 + o}S200 ${150 + o} 0 ${120 + o}`;
  return `M0 ${120 + at}${line(at)}${back(at + wide)}Z`;
}

// Ink: every line is drawn again by an unsteady hand.
function rough({ points, closed }, amp, step = 34) {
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
    const parts = Math.max(1, Math.round(len / step));
    for (let j = 1; j <= parts; j++) {
      phase += 0.9;
      const o = Math.sin(phase) * amp + random() * amp * 0.5;
      const t = j / parts + (j === parts && i === p.length - 1 ? 5 / (len + 1) : 0);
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

const gaps = { dark: 9, hair: 9, hide: 9, leaf: 21, roof: 21 };
function inked(list, width, tone, amp, tint = {}, dense = gaps, step, sheet = '#f8f7f3') {
  return wrap(join(list.flatMap(s => {
    const parts = flatten(s);
    const paper = s.line || s.t ? [] : [`<path d="${s.d}" fill="${tint[s.m] ?? sheet}" fill-rule="evenodd" stroke="none"/>`];
    const h = dense[s.m] ? hatch(parts, dense[s.m]) : '';
    return [...paper, `<path d="${parts.map(p => rough(p, amp, step)).join('')}" stroke-width="${s.t ? Math.min(5, s.h / 4) : s.line ? Math.min(s.line, 9) : width}"${s.line && tint[s.m] ? ` stroke="${tint[s.m]}"` : ''}/>`, ...(h ? [`<path d="${h}" stroke-width="2"/>`] : [])];
  })), tone, width).replace('<g ', '<g fill="none" ');
}

const INK = '#10211c';
const PENCIL = '#46655a';
const graph = `<g fill="none" stroke="#c32777" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 11">${nodes.slice(1).map((p, i) => `<path d="M${nodes[i].join(' ')}L${p.join(' ')}"/>`).join('')}</g>${nodes.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 7 : 10}" fill="#c32777"/>`).join('')}`;
grain = 1;
for (const k of [1, 2]) {
  seed = k * 991;
  save(`street/ink-${k}.svg`, WIDTH, 870, inked(shapes.near, 4, PENCIL, 2, {}, { dark: 17, hair: 14, hide: 17, roof: 34 }, 70) + graph);
}
save('street/ink-far.svg', FAR_WIDTH, 870, inked(shapes.far.filter(s => s.m !== 'pane'), 3, '#a9b8b1', 2.6, {}, {}, 90));
grain = 10;

const rect = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
const disc = (x, y, r) => `M${x - r} ${y}C${x - r} ${y - r * 0.55} ${x - r * 0.55} ${y - r} ${x} ${y - r}C${x + r * 0.55} ${y - r} ${x + r} ${y - r * 0.55} ${x + r} ${y}C${x + r} ${y + r * 0.55} ${x + r * 0.55} ${y + r} ${x} ${y + r}C${x - r * 0.55} ${y + r} ${x - r} ${y + r * 0.55} ${x - r} ${y}Z`;
seed = 1201;
save('parts/ink-sun.svg', 220, 220, inked([{ m: 'dark', d: disc(110, 110, 74) }, ...Array.from({ length: 16 }, (_, i) => ({ m: 'ink', line: 5, d: `M${n(110 + Math.cos(i * 0.3927) * 84)} ${n(110 + Math.sin(i * 0.3927) * 84)}L${n(110 + Math.cos(i * 0.3927) * (i % 2 ? 98 : 106))} ${n(110 + Math.sin(i * 0.3927) * (i % 2 ? 98 : 106))}` }))], 5, INK, 1.4, {}, { dark: 15 }));
save('parts/ink-road.svg', 240, 136, inked([{ m: 'ink', line: 6, d: 'M0 5H234' }, { m: 'wall', d: rect(20, 103, 130, 16) }, { m: 'ink', line: 3, d: 'M30 62H74M120 78H190M200 44H222M70 34H96' }], 4, INK, 1.2) + `<path d="M0 16H240V44H0Z" fill="none"/>`);
save('parts/ink-hump.svg', 140, 136, inked(hump.map(s => ({ ...s, m: 'dark' })), 5, INK, 1.2));
save('parts/name-ink.svg', NAME, 178, row(title, letterAt, ({ outer, d }, i) => `<g transform="translate(6 8)">${inked([{ m: 'dark', d: outer.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${+x + 13} ${+y + 9}`) }], 4, INK, 1, {}, { dark: 7 })}${inked([{ m: i % 3 === 1 ? 'mark' : 'wall', d }], 5, INK, 1.6, {}, {})}<g opacity=".999">${inked([{ m: 'mark', d }], 0.001, '#c32777', 1, { mark: 'none' }, { mark: i % 2 ? 11 : 17 })}</g>${inked([{ m: 'mark', d }], 5, INK, 1.8, { mark: 'none' }, {})}</g>`));

// Chalk on red primer: what a jeep looks like before the sign painter comes.
const [PRIMER, CHALK] = ['#8f3f30', '#ffe6d2'];
seed = 77;
grain = 1;
save('street/primer.svg', WIDTH, 870, inked(shapes.near, 4, '#cd8f7a', 1.6, {}, { roof: 40 }, 80, PRIMER));
save('street/primer-far.svg', FAR_WIDTH, 870, inked(shapes.far.filter(s => s.m !== 'pane'), 3, '#b9705d', 2, {}, {}, 90, PRIMER));
grain = 10;
save('parts/name-primer.svg', NAME, 178, row(title, letterAt, ({ outer, d }) => `<g transform="translate(6 8)">${inked([{ m: 'ink', d: outer.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${+x + 12} ${+y + 8}`) }, { m: 'wall', d }], 4, CHALK, 1.2, {}, {}, 34, PRIMER)}</g>`));
save('parts/cat-primer.svg', 800, 110, row(steps, 160, i => inked(cat(i).map(s => (s.line ? { ...s, line: 15 } : s)), 4, CHALK, 0.8, {}, {}, 34, PRIMER) + inked(cat(i).filter(s => s.line), 6, PRIMER, 0.4, {}, {}, 34, PRIMER).replaceAll('stroke-width="9"', 'stroke-width="5"')));

const chalk = (name, w, h, list, x = 0) => save(name, w, h, `<g transform="translate(${x} 0)">${inked(list, 4.5, CHALK, 1.4, {}, { lamp: 14, spring: 9, hub: 11 }, 40, PRIMER)}</g>`);
chalk('parts/tail-chalk.svg', 345, 700, [...outline.tail, { m: 'ink', t: 'AMPING', x: 47, y: 657, h: 12 }], 15);
chalk('parts/peg-chalk.svg', 345, 700, [...outline.peg, { m: 'ink', t: 'README', x: 224, y: 192, h: 17 }, { m: 'ink', line: 4, d: 'M176 222L270 214M178 242L262 235M180 262L270 254' }], 15);
chalk('parts/load-chalk.svg', 560, 200, [...outline.load, { m: 'ink', t: 'POSPORO', x: 139, y: 146, h: 26 }, { m: 'ink', line: 5, d: 'M100 36L102 104M188 30L190 104' }]);
chalk('parts/wheel-primer.svg', 170, 170, [{ m: 'foam', d: disc(85, 85, 78) }, { m: 'foam', d: disc(85, 85, 69) }, { m: 'ink', line: 4, d: 'M22 52C62 74 108 16 146 54M18 80C62 100 112 44 154 78M24 122C64 138 110 96 146 118' }, { m: 'hub', d: disc(85, 85, 24) }]);
save('parts/board.svg', 60, 60, board);
save('parts/mat.svg', 192, 192, mat);
save('parts/flavors.svg', 1760, 140, `<style>.o{fill:none;stroke:#1c2440;stroke-linejoin:round;stroke-linecap:round}</style><pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.7"/></pattern>${flavors}`);

// Stitches: one pixel is one stitch. No two stitches are the same, and the lower thread is darker.
const CLOTH = '#141c17';
const near = (x, y, a, b, c, d) => {
  const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)));
  return Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t);
};
// Seven different stitches are enough for the eye, and the files stay small.
const luck = (x, y, k) => (Math.sin((x * 5 + y * 3) % 7 * 127.1 + k * 74.7) * 43758.5453 % 1 + 1) % 1 - 0.5;
function stitch(x, y, col, row) {
  const [a, b, c, d, r, q] = [0, 1, 2, 3, 4, 5].map(k => luck(col, row, k) * 0.09);
  const over = near(x, y, 0.13 + a, 0.87 + b, 0.87 + c, 0.13 + d) / (0.215 + r / 3);
  const under = near(x, y, 0.13 + q, 0.13 + d, 0.87 + b, 0.87 + a) / (0.205 - r / 3);
  const twist = (t, s) => 0.26 * t * t + (Math.abs(t - 0.36) < 0.1 ? 0.1 : 0) + Math.max(0, s);
  if (over < 1) return { on: Math.min(1, (1 - over) * 4 + 0.35), dark: twist(over, luck(col, row, 6) * 0.18) };
  if (under < 1) return { on: Math.min(1, (1 - under) * 4 + 0.35), dark: twist(under, 0.13 + Math.max(0, 1.5 - over) * 0.55) };
  return { on: 0, dark: 0 };
}
const hole = (x, y) => Math.hypot(x - Math.round(x), y - Math.round(y)) < 0.1;
const hex = v => Math.round(Math.max(0, Math.min(1, v)) * 15).toString(16).repeat(2);

function png(name, w, h, color) {
  const tones = new Map();
  const rows = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const tone = color(x, y) || '#00000000';
    if (!tones.has(tone)) tones.set(tone, tones.size);
    rows[y * (w + 1) + x + 1] = tones.get(tone);
  }
  if (tones.size > 256) throw new Error(`${name} has ${tones.size} colors`);
  const list = [...tones.keys()].map(tone => Buffer.from(tone.slice(1).padEnd(8, 'f'), 'hex'));
  const chunk = (type, data) => {
    const [size, body, sum] = [Buffer.alloc(4), Buffer.concat([Buffer.from(type), Buffer.from(data)]), Buffer.alloc(4)];
    size.writeUInt32BE(data.length);
    sum.writeUInt32BE(crc32(body));
    return Buffer.concat([size, body, sum]);
  };
  const head = Buffer.from([0, 0, 0, 0, 0, 0, 0, 0, 8, 3, 0, 0, 0]);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  writeFileSync(new URL(name, site), Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('PLTE', Buffer.concat(list.map(t => t.subarray(0, 3)))),
    chunk('tRNS', list.map(t => t[3])), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', []),
  ]));
}
// This tile lies on the flat pictures. It shows the cloth between the threads.
png('parts/cloth.png', 128, 128, (x, y) => {
  const [u, v] = [(x + 0.5) / 16, (y + 0.5) / 16];
  if (hole(u, v)) return '#060a08ff';
  const { on, dark } = stitch(u % 1, v % 1, Math.floor(u), Math.floor(v));
  return CLOTH + hex(1 - on * (1 - dark));
});

const crosses = (parts, x, y) => {
  let hit = false;
  for (const { points } of parts) for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [[a, b], [c, d]] = [points[i], points[j]];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
};
const SMALL = { A: '757557', C: '644446', D: '655556', E: '746447', H: '557555', I: '111111', L: '444447', M: '577555', N: '657555', O: '755557', P: '756444', R: '756655', S: '742117', T: '722222', U: '555557', '-': '003000' };
function counted(list, w, h, cell, palette) {
  const [cols, rows] = [Math.round(w / cell), Math.round(h / cell)];
  const grid = Array.from({ length: rows }, () => Array(cols).fill(''));
  for (const s of list) {
    const tone = [s.t && s.m === 'ink' ? '#23352b' : palette[s.m]].flat();
    const put = (r, c) => {
      if (grid[r]?.[c] !== undefined) grid[r][c] = !s.t && tone[2]?.(r, c) ? tone[1] : tone[0];
    };
    if (s.t) {
      const wide = [...s.t].reduce((sum, c) => sum + (c === 'I' ? 2 : 4), -1);
      let at = Math.round(s.x / cell - wide / 2);
      for (const c of s.t) {
        [...SMALL[c]].forEach((bits, r) => [4, 2, 1].forEach((bit, k) => bits & bit && put(Math.round(s.y / cell) - 3 + r, at + k - (c === 'I' ? 2 : 0))));
        at += c === 'I' ? 2 : 4;
      }
      continue;
    }
    const parts = flatten(s);
    if (s.line) {
      const thick = Math.max(1, Math.round(s.line / cell));
      for (const { points, closed } of parts) points.forEach((p, i) => {
        const q = points[i + 1] ?? (closed ? points[0] : p);
        const long = Math.max(1, Math.hypot(q[0] - p[0], q[1] - p[1]));
        for (let t = 0; t <= long; t += 2) for (let k = 0; k < thick * thick; k++) {
          put(...[1, 0].map(axis => Math.floor((p[axis] + ((q[axis] - p[axis]) * t) / long) / cell + (axis ? Math.floor(k / thick) : k % thick) - (thick - 1) / 2)));
        }
      });
      continue;
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (crosses(parts, (c + 0.5) * cell, (r + 0.5) * cell)) put(r, c);
  }
  return grid;
}
const every = (k, m = 0) => (r, c) => (r * 7 + c * 13 + ((r * c) % 5)) % k === m;
const lines = k => r => r % k === 0;
const twill = k => (r, c) => (r + c) % k === 0;
const plaid = (r, c) => ((r >> 1) + (c >> 1)) % 2;
const [LIME, MOSS, PINE, AMBER, HONEY, RUST, BRICK, MILK, SKY] = ['#39d353', '#26a641', '#0e7a34', '#ffbd2e', '#ffd978', '#a86a2c', '#e4573d', '#f6efe0', '#6cc7a5'];
const thread = {
  ink: '#8fae9a', wall: ['#e7dcc3', '#d8caa9', every(7)], wall2: ['#f3ead6', '#e4d7ba', every(6)], stone: ['#c9c2ae', '#b5ad97', every(5)], stone2: ['#ddd5c0', '#cbc1a6', every(5)],
  roof: [MOSS, PINE, lines(2)], dark: '#0b110d', glass: [SKY, '#a4e4c8', twill(5)], cyan: [SKY, '#a4e4c8', twill(4)], leaf: [MOSS, LIME, every(3)], leaf2: [LIME, '#8ce99a', every(4)], trunk: [RUST, '#8a531d', lines(3)],
  nut: '#c98a3a', pole: ['#8b98a0', '#74818a', lines(4)], metal: ['#c5ced3', '#a9b5bb', every(5)], wood: ['#c98a3a', RUST, lines(2)], red: [BRICK, '#c43f29', plaid], yellow: [AMBER, HONEY, every(6)], orange: ['#ff9d2e', AMBER, every(4)],
  white: [MILK, '#dfd5bf', every(6)], skin: '#d59a66', hair: '#4a352c', denim: ['#3f8f86', '#2f736d', twill(3)], water: ['#1f8f8a', '#2fb0a5', (r, c) => r % 3 === 0 && (c + r) % 5 < 3], steel: ['#e2b04a', '#c08e2c', twill(3)],
  hide: ['#7b6a5c', '#927f6f', every(4)], walk: ['#8b8f7f', '#777b6c', every(5)], wire: '#4f6156', cloud: ['#26332b', '#2e3d34', every(5)], hill: ['#1a3d29', '#1f4a30', every(3)], hill2: ['#1f4a30', '#245637', every(3)], block: ['#23482f', '#2a5538', plaid], pane: AMBER,
};
const flat = (name, grid) => png(name, grid[0].length, grid.length, (x, y) => grid[y][x]);
flat('street/cloth.png', counted(shapes.near, WIDTH, 870, 7.5, thread));
flat('street/cloth-far.png', counted(shapes.far, FAR_WIDTH, 870, 7.5, thread));

// A patch: cross-stitches on a cut piece of cloth, with a thick sewn edge.
const shade = (tone, dark) => `#${[1, 3, 5].map(i => Math.round((parseInt(tone.slice(i, i + 2), 16) * (1 - Math.round(dark * 9) / 9)) / 5) * 5).map(v => v.toString(16).padStart(2, '0')).join('')}`;
function rim(parts, x, y) {
  let best = { far: Infinity, along: 0 };
  let sum = 0;
  for (const { points } of parts) points.forEach(([a, b], i) => {
    const [c, d] = points[(i + 1) % points.length];
    const long = Math.hypot(c - a, d - b);
    if (!long) return;
    const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / long ** 2));
    const far = Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t);
    if (far < best.far) best = { far, along: sum + t * long };
    sum += long;
  });
  return best;
}
function patch({ d, cell, edge, thick, tone }) {
  const parts = flatten({ d });
  const [[l, r], [t, b]] = [0, 1].map(i => parts.flatMap(({ points }) => points.map(p => p[i]))).map(v => [Math.min(...v) - thick, Math.max(...v) + thick]);
  return (x, y) => {
    if (x < l || x > r || y < t || y > b) return '';
    const { far, along } = rim(parts, x, y);
    if (far < thick) {
      const t = far / thick;
      return shade(edge, 0.1 + 0.42 * t ** 3 + (Math.abs((along / 3.1) % 1 - 0.5) > 0.36 ? 0.3 : 0));
    }
    if (!crosses(parts, x, y)) return '';
    const [u, v] = [x / cell, y / cell];
    const { on, dark } = stitch(u % 1, v % 1, Math.floor(u) % 8, Math.floor(v) % 8);
    return on > 0.5 ? shade(tone(Math.floor(v), Math.floor(u)), dark) : hole(u, v) ? '#060a08' : CLOTH;
  };
}
const GRID = 178 / 19;
const letters = [];
png('parts/cloth-name.png', Math.round(NAME / GRID * 12), 19 * 12, (px, py) => {
  const [x, y] = [px / 12 * GRID, py / 12 * GRID];
  const i = title.findLastIndex((_, k) => letterAt(k) <= x);
  const at = letterAt(i);
  letters[i] ??= [
    patch({ d: title[i].d, cell: GRID, edge: MILK, thick: 4.4, tone: (r) => (r < 5 ? HONEY : r < 9 ? '#8ce99a' : r < 13 ? LIME : MOSS) }),
    patch({ d: title[i].outer, cell: GRID, edge: PINE, thick: 4.4, tone: () => PINE }),
  ];
  const left = Math.round((at + 7) / GRID * 12) / 12 * GRID;
  return letters[i][0](x - left, y - GRID) || letters[i][1](x - left - 10, y - 18);
});

flat('parts/cloth-sun.png', counted(sun, 220, 220, 7.5, { sun: [AMBER, HONEY, every(4)] }));
flat('parts/cloth-hump.png', counted([...hump.map(s => ({ ...s, m: 'dark' })), { m: 'yellow', d: 'M62 4H80L26 132H8ZM98 4H116L62 132H44Z' }], 144, 144, 7.5, thread));

// The finished pictures of a small thing: each stitch has its own two threads already.
function sewn(name, grids, size) {
  const [rows, cols] = [grids[0].length, grids[0][0].length];
  png(name, cols * size * grids.length, rows * size, (px, py) => {
    const [u, v] = [(px + 0.5) / size, (py + 0.5) / size];
    const tone = grids[Math.floor(u / cols)][Math.floor(v)][Math.floor(u % cols)];
    if (!tone) return '';
    const { on, dark } = stitch(u % 1, v % 1, Math.floor(u) % 8, Math.floor(v) % 8);
    return on > 0.5 ? shade(tone, dark) : CLOTH;
  });
}
const tabby = { hair: ['#f0913a', '#c4631f', (r, c) => c % 4 === 1 && r < 11], far: '#a8521a', white: MILK, yellow: '#1c2a21', key: '#0b110d' };
sewn('parts/cloth-cat.png', steps.map(i => counted([...cat(i).map(s => (s.line ? { ...s, line: 24, m: 'key' } : { ...s, m: 'key' })), ...cat(i)], 160, 110, 6.15, tabby)), 8);

const box = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const layered = (name, w, h, k, list) => png(name, w * k, h * k, (px, py) => {
  for (const at of list) {
    const tone = at((px + 0.5) / k, (py + 0.5) / k);
    if (tone) return tone;
  }
  return '';
});
layered('parts/cloth-mic.png', 120, 216, 2, [
  patch({ d: box(36, 74, 48, 14, 5), cell: 6, edge: AMBER, thick: 4, tone: () => AMBER }),
  patch({ d: disc(60, 42, 36), cell: 6, edge: '#eef3f0', thick: 4.4, tone: (r, c) => (r + c) % 2 ? '#c5ced3' : '#87949b' }),
  patch({ d: box(20, 82, 80, 128, 13), cell: 6, edge: MILK, thick: 5, tone: (r, c) => (r < 17 || c < 5 || c > 14 || r > 31 ? MILK : '#0e4429') }),
]);
const digits = ['010110010010111', '111001011001111'];
layered('parts/cloth-coin.png', 100, 100, 2, [
  patch({ d: disc(50, 50, 43), cell: 6.25, edge: RUST, thick: 6, tone: (r, c) => (digits.some((d, i) => d[(r - 5) * 3 + c - 4 - i * 4] === '1' && c >= 4 + i * 4 && c < 7 + i * 4 && r > 4 && r < 10) ? '#3a2418' : (r + c) % 5 ? AMBER : HONEY) }),
]);

const motif = ['...g......g...', '..gGg....gGg..', '.gGaGg..gGaGg.', 'gGaraGggGaraGg', '.gGaGg..gGaGg.', '..gGg....gGg..', '...g......g...'];
sewn('friends/hyusecs-band.png', [motif.map(row => [...row].map(c => ({ g: PINE, G: LIME, a: HONEY, r: BRICK })[c]))], 8);

// Brands Hatch as a chart for cross-stitch, before and after the lap.
const track = readFileSync(new URL('friends/hyusecs.html', site), 'utf8').match(/points="([^"]*)"/)[1].split(' ').map(Number).reduce((list, v, i) => (i % 2 ? list.at(-1).push(v) : list.push([v]), list), []);
for (const [name, road] of [['track', ['#4a5650', '#404b45', every(4)]], ['lap', [LIME, MOSS, (r, c) => (c * 7 + r * 5) % 3 === 0]]]) {
  png(`friends/hyusecs-${name}.png`, 48, 30, (x, y) => {
    const far = track.map(([a, b]) => Math.hypot(a - x - 0.5, b - y - 0.5));
    const at = far.indexOf(Math.min(...far));
    const [a, b, c] = [-4, 0, 4].map(k => track[(at + k + track.length) % track.length]);
    const bend = Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]));
    if (far[at] < 2.05) return y > 24 && x > 26 && x < 29 ? ((x + y) % 2 ? MILK : '#0b110d') : road[2](y, x) ? road[1] : road[0];
    if (far[at] < 2.95 && bend > 2.4) return (x + y) % 4 < 2 ? BRICK : MILK;
    return every(9)(y, x) ? '#143522' : '';
  });
}

// The inside of the jeep, in four hands. The street in its windows is a second picture, because it moves.
const cabin = {
  ceiling: G, beam: H, trim: C, bulb: Y, canvas: H, tassel: C, post: K, sill: K, back: G, seam: H, seat: H, front: C, stripe: G, floor: K, stud: '#1f3a30', rail: C, strap: C, grip: Y, cord: Y, cord2: K,
  view: Y, hill: '#e9bd00', wire: '#d9ab00', house: C, house2: H, tile: G, pane: K, trunk: K, frond: G, pole: K,
};
const sampler = {
  ceiling: ['#0e4429', '#12502f', (r, c) => (r + c) % 6 === 0 || (r - c + 600) % 6 === 0], beam: MOSS, trim: [PINE, HONEY, (r, c) => (r + c) % 6 < 2 && (r - c + 600) % 6 < 2], bulb: '#ff9d2e', canvas: ['#c98a3a', RUST, twill(4)], tassel: AMBER, post: '#8b98a0', sill: ['#c5ced3', '#a9b5bb', every(5)],
  back: [MOSS, PINE, plaid], seam: LIME, seat: [LIME, MOSS, every(4)], front: [CLOTH, PINE, (r, c) => (r + c) % 4 === 0], stripe: ['#c98a3a', RUST, lines(2)], floor: ['#232c26', '#2b362f', every(5)], stud: '#3d4a42', rail: ['#c5ced3', '#a9b5bb', every(5)], strap: '#8b98a0', grip: AMBER, cord: MILK, cord2: BRICK,
  view: CLOTH, hill: ['#1a3d29', '#1f4a30', every(3)], wire: '#4f6156', house: ['#23482f', '#2a5538', plaid], house2: ['#8b98a0', '#74818a', lines(4)], tile: BRICK, pane: AMBER, trunk: RUST, frond: [MOSS, LIME, every(3)], pole: '#8b98a0',
};
const accents = { seat: '#d9b27a', front: '#d9b27a', frond: '#12a263', tassel: '#c32777', cord: '#c32777', grip: '#c32777', bulb: '#ffbd2e' };
for (const [name, list] of [['hull', hull], ['windows', windows]]) {
  seed = 4021;
  save(`parts/${name}-livery.svg`, SIZE, SIZE, painted(list, cabin, ''));
  save(`parts/${name}-ink.svg`, SIZE, SIZE, inked(list, 4, INK, 1.6, accents, { ceiling: 34, back: 13, floor: 60, house2: 12, tile: 8, pane: 4 }, 60));
  save(`parts/${name}-primer.svg`, SIZE, SIZE, inked(list, 4, CHALK, 1.6, {}, { back: 26, tile: 14 }, 60, PRIMER));
  flat(`parts/${name}-cloth.png`, counted(list, SIZE, SIZE, 7, sampler));
}
seed = 5113;
save('parts/ahead-chalk.svg', SIZE, SIZE, inked(ahead, 2.6, '#cd8f7a', 0.8, {}, { tile: 9 }, 60, PRIMER));
save('parts/back-chalk.svg', SIZE, SIZE, inked([...back, { m: 'ink', line: 5, d: `M${[232, 888].map(x => `${x} 262V852`).join('M')}` }, { m: 'lamp', d: disc(176, 640, 27) }, { m: 'lamp', d: disc(176, 724, 27) }, { m: 'lamp', d: disc(944, 640, 27) }, { m: 'lamp', d: disc(944, 724, 27) }, { m: 'ink', t: 'AMPING', x: 560, y: 933, h: 32 }], 5, CHALK, 1.6, {}, { lamp: 9, tire: 16, flap: 20 }, 50, PRIMER));

// Hyuse on the bench: a microphone that plays a developer, with glasses, a hoodie and a laptop.
const ring = (x, y, r, inner) => disc(x, y, r) + disc(x, y, inner);
const plain = (d, tone, edge, thick = 6, cell = 6) => patch({ d, cell, edge, thick, tone: typeof tone === 'string' ? () => tone : tone });
const [DENIM, FADED, STEEL, IRON] = ['#2f736d', '#3f8f86', '#c5ced3', '#87949b'];
const jeans = (r, c) => ((r + c) % 3 ? FADED : DENIM);
const wool = (r, c) => ((r + c) % 6 ? MILK : '#dfd5bf');
layered('friends/hyusecs-seat.png', 300, 700, 1.5, [
  plain(disc(38, 412, 21), STEEL, '#eef3f0'),
  plain('M54 392L132 372 142 404 60 432Z', wool, '#a89f8a', 5),
  plain('M196 262C232 262 246 296 236 330L206 390C196 404 168 404 160 386L152 372 188 356Z', wool, '#a89f8a', 5),
  plain(disc(152, 378, 20), STEEL, '#eef3f0'),
  plain('M44 268L148 246 176 350 72 374Z', (r, c) => ((r * 3 + c * 5) % 7 < 4 ? [LIME, MOSS, PINE][(r + c * 2) % 3] : '#0e4429'), STEEL, 6.5, 7.5),
  plain('M72 366H214V386H72Z', STEEL, IRON, 5),
  ...[[136, 124, 31], [204, 124, 31]].flatMap(([x, y, r]) => [plain(ring(x, y, r, r - 9), '#1c2a21', '#1c2a21', 5), plain(disc(x - 10, y + 3, 6), '#0b110d', '#0b110d', 7), plain(disc(x, y, r - 8), MILK, MILK, 4)]),
  plain(box(164, 118, 14, 9, 4), '#1c2a21', '#1c2a21'),
  plain('M228 112L266 104 268 114 230 124Z', '#1c2a21', '#1c2a21', 5),
  plain(box(146, 190, 88, 24, 8), AMBER, AMBER, 5),
  plain(disc(188, 108, 88), (r, c) => ((r + c) % 2 ? STEEL : IRON), '#eef3f0', 6.4),
  plain(box(166, 212, 7, 58, 3), AMBER, AMBER, 4),
  plain('M142 214C196 202 262 222 266 306L270 452H136L132 330C130 280 128 236 142 214Z', wool, '#a89f8a'),
  plain('M208 216C254 206 290 230 284 268 276 290 246 282 226 258Z', wool, '#a89f8a', 5),
  plain('M14 646C14 628 40 632 58 624L118 624V694H12Z', BRICK, MILK, 7),
  plain('M118 640V460C118 452 124 450 132 450H262V372H100C58 372 34 396 34 436V640Z', jeans, DENIM, 5.5),
  plain('M2 640C2 626 22 624 40 618H92V682H0Z', '#a93f2d', '#cfc4aa', 6),
  plain('M96 630V440H14V630Z', (r, c) => ((r + c) % 3 ? '#2f736d' : '#255c57'), '#1f4d48', 5),
]);

// Adrian on the bench: the drawing of the bay, with three of the cats in the basket.
const bay = readFileSync(new URL('friends/adifrandev.html', site), 'utf8');
const cutting = (name, x, y, w) => {
  const [, frame, body] = bay.match(new RegExp(`<svg class="${name}" viewBox="([^"]*)"[^>]*>(.*?)</svg>`, 's'));
  const [, , wide, high] = frame.split(' ');
  return `<svg x="${x}" y="${y}" width="${w}" height="${n((w * high) / wide)}" viewBox="${frame}" overflow="visible">${body}</svg>`;
};
const basket = readFileSync(new URL('friends/adifrandev-wicker.svg', site), 'utf8').replace('<svg ', '<svg x="0" y="236" ').replace('width="620" height="340"', 'width="300" height="172"');
save('friends/adifrandev-seat.svg', 380, 600, `<g fill="${INK}"><g transform="translate(300 0) scale(-1 1)">${cutting('rider', 0, 0, 300).replace('<g class="arm">', '<g transform="rotate(-24 176 440)">')}</g>${basket.trim()}${cutting('cat tux', 6, 148, 84)}${cutting('cat wink', 92, 164, 88)}${cutting('cat tall', 188, 92, 104)}</g>`);

// The hand of the visitor, who holds the fare.
seed = 911;
save('parts/hand-chalk.svg', 160, 1200, inked([{ m: 'ink', d: `M52 1220V152${Array.from({ length: 13 }, (_, i) => `L${n(80 - 56 * Math.sin(0.52 + i * 0.437))} ${n(104 + 56 * Math.cos(0.52 + i * 0.437))}`).join('')}L108 152V1220Z` }, { m: 'ink', d: disc(122, 74, 22) }, { m: 'cuff', d: rect(42, 176, 76, 40) }], 4.5, CHALK, 1.4, {}, { cuff: 10 }, 40, PRIMER));

// The book in front of the driver: one page for each hand.
seed = 6007;
save('parts/page-livery.svg', SIZE, SIZE, painted(page, { ...livery, sky: Y, road: K, lane: C, red: G, pole: G, yellow: C }, ''), 110);
save('parts/page-ink.svg', SIZE, SIZE, inked(page, 4, INK, 1.6, { red: '#c32777', yellow: '#ffbd2e', leaf: '#12a263' }, { dark: 12, roof: 13, trunk: 10 }, 60), 110);
save('parts/page-chalk.svg', SIZE, SIZE, inked(page, 4, CHALK, 1.6, {}, { roof: 14, yellow: 12 }, 60, PRIMER), 110);
flat('parts/page-cloth.png', counted(page.filter(s => !s.t).map(s => ({ ...s, y: s.y - 110, d: s.d.replace(/([MLVQC])([^MLHVQCZ]*)/g, (_, c, args) => c + args.trim().split(/[ ,]+/).map((v, i) => (c === 'V' || i % 2 ? v - 110 : v)).join(' ')) })), SIZE, SIZE, 7, { ...thread, sky: CLOTH, road: '#232c26', lane: AMBER }));
