// Draws the street four times, once for each way to see it. Run: node art/draw.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { FAR_WIDTH, WIDTH, cat, hump, nodes, seven, shapes, sun, title, wheel } from './street.mjs';

const site = new URL('../site/', import.meta.url);
for (const dir of ['street/', 'parts/']) mkdirSync(new URL(dir, site), { recursive: true });

let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
let grain = 10;
const n = v => String(Math.round(v * grain) / grain);

const GLYPHS = {
  A: [[0, 6, 2, 0, 4, 6], [1, 4, 3, 4]], C: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5]], D: [[0, 0, 0, 6, 2.6, 6, 4, 4.5, 4, 1.5, 2.6, 0, 0, 0]],
  E: [[4, 0, 0, 0, 0, 6, 4, 6], [0, 3, 3, 3]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], I: [[2, 0, 2, 6]], L: [[0, 0, 0, 6, 4, 6]],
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
const wave = 'M-5 92C20 74 34 104 60 90S104 72 130 92V160H-5Z';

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

// Paint: enamel has one even outline, the flat print has none.
function painted(list, fill, stroke) {
  return join(list.map(s => {
    if (s.line || s.t) return `<path d="${s.t ? trace(flatten(s)) : s.d}" fill="none" stroke="${fill[s.m] ?? stroke}" stroke-width="${s.t ? s.h / 5 : s.line}"/>`;
    return `<path d="${s.d}" fill="${fill[s.m]}"${stroke && fill[s.m] !== fill.walk ? '' : ' stroke="none"'}/>`;
  }));
}
const wrap = (body, stroke, width) => `<g stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;

const enamel = { ink: '#7b3550', wall: '#ffe2c0', wall2: '#fff0d6', stone: '#f1c9bd', stone2: '#fbdccb', roof: '#e8735a', dark: '#8e3f5a', glass: '#9fd8dc', cyan: '#6cc9d6', leaf: '#58b08a', leaf2: '#7cc38f', trunk: '#b9684e', nut: '#8e4a3c', pole: '#a4556a', metal: '#c9b1bd', wood: '#c9774f', red: '#f0644f', yellow: '#ffcf4a', orange: '#ff9a45', white: '#fff6e6', skin: '#d98e66', hair: '#5e2b40', denim: '#6f7fd0', water: '#6cc0cf', steel: '#d8705f', hide: '#8a6a7c', walk: '#e9a98a', wire: '#9c4a5c', cloud: '#ffe3c4', hill: '#f9b08a', hill2: '#f29a7d', block: '#eb8a78', pane: '#ffd39a' };
save('street/enamel.svg', WIDTH, 870, wrap(painted(shapes.near, enamel, '#7b3550'), '#7b3550', 5));
save('street/enamel-far.svg', FAR_WIDTH, 870, painted(shapes.far, enamel, ''));
save('street/enamel-lit.svg', FAR_WIDTH, 870, painted(shapes.far.filter((s, i) => s.m === 'pane' && i * 7 % 5 < 3), { pane: '#ffd873' }, ''));
const cream = { cat: [{ hair: '#3a2f5c', far: '#2a2147', white: '#fff6e6', yellow: '#ffcf4a' }, '#1d1430'] };
const keyed = (list, fill, line, width) => wrap(painted(list.map(s => (s.line ? { ...s, line: s.line + width * 2, m: 'key' } : { ...s, m: 'key' })), { key: line }, line), line, width * 2) + wrap(painted(list, fill, ''), 'none', 0);
save('parts/cat-enamel.svg', 800, 110, row(steps, 160, i => keyed(cat(i), cream.cat[0], cream.cat[1], 3)));
const faces = [['#ffd21f', '#ff8a00'], ['#fffaf0', '#ffd3bd'], ['#ff4b33', '#c9152b'], ['#35d0f5', '#1177c9'], ['#fffaf0', '#ffd3bd'], ['#ffd21f', '#ff8a00'], ['#35d0f5', '#1177c9'], ['#ff4b33', '#c9152b']];
const DARK = '#1d1430';
save('parts/name-enamel.svg', NAME, 178, row(title, letterAt, ({ outer, d }, i) => `<g transform="translate(6 8)" stroke-linejoin="round"><g fill="${DARK}" stroke="${DARK}" stroke-width="7">${[5, 4, 3, 2, 1].map(k => `<path d="${outer}" transform="translate(${k * 2.5} ${k * 2})"/>`).join('')}</g><path d="${d}" fill="${faces[i][0]}" fill-rule="evenodd" stroke="${DARK}" stroke-width="7" paint-order="stroke"/><clipPath id="c${i}"><path d="${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#c${i})"><path d="${wave}" fill="${faces[i][1]}"/><path d="${outer}" transform="translate(6.5 6.5)" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="3.2"/></g></g>`));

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
    return [...paper, `<path d="${parts.map(p => rough(p, amp, step)).join('')}" stroke-width="${s.t ? 5 : s.line ? Math.min(s.line, 9) : width}"${s.line && tint[s.m] ? ` stroke="${tint[s.m]}"` : ''}/>`, ...(h ? [`<path d="${h}" stroke-width="2"/>`] : [])];
  })), tone, width).replace('<g ', '<g fill="none" ');
}

const INK = '#10211c';
const PENCIL = '#5b7a6e';
const graph = `<g fill="none" stroke="#c32777" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 11">${nodes.slice(1).map((p, i) => `<path d="M${nodes[i].join(' ')}L${p.join(' ')}"/>`).join('')}</g>${nodes.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 7 : 10}" fill="#c32777"/>`).join('')}`;
grain = 1;
for (const k of [1, 2]) {
  seed = k * 991;
  save(`street/ink-${k}.svg`, WIDTH, 870, inked(shapes.near, 4, PENCIL, 2, {}, { dark: 17, hair: 14, hide: 17, roof: 34 }, 70) + graph);
}
save('street/ink-far.svg', FAR_WIDTH, 870, inked(shapes.far.filter(s => s.m !== 'pane'), 3, '#c3cec8', 2.6, {}, {}, 90));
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
save('street/primer.svg', WIDTH, 870, inked(shapes.near, 4, '#e9b8a2', 1.6, {}, { roof: 40 }, 80, PRIMER));
save('street/primer-far.svg', FAR_WIDTH, 870, inked(shapes.far.filter(s => s.m !== 'pane'), 3, '#b9705d', 2, {}, {}, 90, PRIMER));
grain = 10;
save('parts/name-primer.svg', NAME, 178, row(title, letterAt, ({ outer, d }) => `<g transform="translate(6 8)">${inked([{ m: 'ink', d: outer.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${+x + 12} ${+y + 8}`) }, { m: 'wall', d }], 4, CHALK, 1.2, {}, {}, 34, PRIMER)}</g>`));
save('parts/cat-primer.svg', 800, 110, row(steps, 160, i => inked(cat(i).map(s => (s.line ? { ...s, line: 15 } : s)), 4, CHALK, 0.8, {}, {}, 34, PRIMER) + inked(cat(i).filter(s => s.line), 6, PRIMER, 0.4, {}, {}, 34, PRIMER).replaceAll('stroke-width="9"', 'stroke-width="5"')));

// Text: a terminal grid. Solid colour comes from half cells, the pattern from characters.
// The characters are strokes in a cell of 12 x 21, because the text layout of 12000 characters makes the page start late.
const CHARS = {
  '"': [3.8, 1.8, 'v6m4.4-6v6'], '|': [6, -0.2, 'v18.8'], '-': [2.8, 9.8, 'h6.4'], _: [1.2, 18, 'h9.6'], '=': [1.6, 7.3, 'h8.8m-8.8 5h8.8'], '+': [6, 5, 'v9.6m-4.8-4.8h9.6'],
  '/': [10, -0.2, 'l-8 18.8'], '\\': [2, -0.2, 'l8 18.8'], '~': [2.2, 11.6, 'c.3-4.6 3-3.2 4.1-2s3.4 2.2 3.6-2.2'], '%': [10.2, 1.8, 'l-8.4 14.6'], '#': [4, 1.8, 'l-1.2 14.6m6.4-14.6l-1.2 14.6m-7-10.8h10.6m-11.2 6.8h10.6'],
  '*': [6, 5, 'v4.6m-4.6-1.6l4.6 1.6l4.6-1.6m-7.5 5.8l2.9-4.2l2.9 4.2'], o: [6, 6.5, 'c-4.5 0-4.5 8.9 0 8.9s4.5-8.9 0-8.9z'], n: [2.7, 16.4, 'v-11.2m0 4.6c.8-4.4 6.6-4.4 6.6.2v6.4'], '@': [8.4, 13, 'c-3.4 1.6-5-4.4-1.6-4.6h1.8v4.6c2.6.6 2.6-8.6-2.4-8.6-6.4 0-6 12.4 1.4 11.6'],
};
for (const [c, lines] of Object.entries(GLYPHS).filter(([c]) => !CHARS[c])) {
  const points = lines.map(line => line.flatMap((v, i) => (i % 2 ? [] : [[2.4 + v * 1.8, 3 + line[i + 1] * 2.05]])));
  let [x, y] = points[0][0];
  CHARS[c] = [x, y, points.map((line, k) => line.map(([a, b], i) => {
    const step = `${i ? 'l' : 'm'}${n(a - x)} ${n(b - y)}`;
    [x, y] = [a, b];
    return k || i ? step : '';
  }).join('')).join('')];
}
const DOTS = { '.': [[6, 14.7]], ':': [[6, 7.1], [6, 14.7]], '%': [[2.2, 5], [9.8, 13.2]] };
const [G0, G1, G2, G3, G4, AM, WH] = ['#0e2a1a', '#0e4429', '#006d32', '#26a641', '#39d353', '#ffbd2e', '#ffffff'];
const BG = '#0c0c0c';
const term = {
  hill: ['.', '#1d4a2e', '#0d1c14'], hill2: [':', '#1f5a35', '#10271a'], block: ['.', '#1f6b3b', '#123420'], pane: ['', '', '#8a6a1f'], cloud: ['-', '#4d4d4d', '#1a1a1a'],
  wall: ['.', G2, '#1c1c1c'], wall2: [':', G2, '#1f1f1f'], stone: [':', G3, '#242424'], stone2: ['.', G3, '#2b2b2b'], roof: ['=', G4, G2], dark: ['', '', '#050505'], glass: ['o', G4, G1], cyan: ['~', '#d6ffe0', G3],
  leaf: ['%', G4, G2], leaf2: ['"', G4, G1], trunk: ['|', AM, '#6b4c0d'], nut: ['@', AM, '#4a350a'], pole: ['|', '#bdbdbd', '#4a4a4a'], metal: ['#', WH, '#6e6e6e'], wood: ['=', AM, '#7a570f'],
  red: ['*', '#3a2a00', AM], yellow: ['+', '#5a4000', '#ffd978'], orange: ['o', '#3a2a00', AM], white: ['.', '#8f8f8f', '#e8e8e8'], skin: ['', '', '#c98f3a'], hair: ['', '', '#3a3a3a'], far: ['', '', '#2a2a2a'], denim: ['n', G4, G1],
  water: ['~', G4, '#0b3b2e'], steel: ['#', '#fff2cf', '#b9861d'], hide: ['%', '#d0d0d0', '#5a5a5a'], walk: ['_', '#8f8f8f', '#2f2f2f'], ink: ['', '#0c0c0c', '#8f8f8f'], wire: ['', '#7d7d7d', ''], key: ['', '', BG], sun: ['o', '#6b4c0d', AM], hump: ['/', '#3a2a00', AM],
};

const crosses = (parts, x, y) => {
  let hit = false;
  for (const { points } of parts) for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [[a, b], [c, d]] = [points[i], points[j]];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
};

function typed(list, { cols, rows, w = 12, h = 21, top = 0, palette = term }) {
  const half = Array.from({ length: rows * 2 }, () => Array(cols * 2).fill(null));
  const over = new Map();
  for (const s of list) {
    const [, tone, solid] = palette[s.m];
    if (s.t) {
      [...s.t].forEach((c, i) => over.set(`${Math.floor((s.y - top) / h)},${Math.round(s.x / w - s.t.length) + i * 2}`, [c, s.m === 'white' ? WH : '#0c0c0c']));
      continue;
    }
    const parts = flatten(s);
    if (s.line) {
      for (const { points, closed } of parts) points.forEach((p, i) => {
        const q = points[i + 1] ?? (closed ? points[0] : p);
        const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
        const len = Math.hypot(dx, dy);
        const slope = Math.abs(dy / h) / (Math.abs(dx / w) + 0.001);
        for (let t = 0; t < len; t += 2) {
          const [x, y] = [p[0] + (dx * t) / len, (p[1] + (dy * t) / len - top) / h];
          if (s.line > w * 0.7) {
            const [r, c] = [Math.floor(y * 2), Math.floor((x * 2) / w)];
            if (half[r]?.[c] !== undefined) half[r][c] = s.m;
          } else over.set(`${Math.floor(y)},${Math.floor(x / w)}`, [slope < 0.35 ? (y % 1 > 0.6 ? '_' : y % 1 < 0.25 ? '"' : '-') : slope > 2.6 ? '|' : dx * dy > 0 ? '\\' : '/', solid && s.m !== 'wire' ? solid : tone]);
        }
      });
      continue;
    }
    const xs = parts.flatMap(p => p.points.map(q => q[0]));
    const [lo, hi] = [Math.max(0, Math.floor((Math.min(...xs) * 2) / w)), Math.min(cols * 2 - 1, Math.ceil((Math.max(...xs) * 2) / w))];
    for (let r = 0; r < rows * 2; r++) for (let c = lo; c <= hi; c++) if (crosses(parts, ((c + 0.5) * w) / 2, top + ((r + 0.5) * h) / 2)) {
      half[r][c] = s.m;
      over.delete(`${r >> 1},${c >> 1}`);
    }
  }
  const [solids, marks, dots] = [{}, {}, {}];
  const put = (group, tone, c, d) => ((group[`${tone} ${c >> 5}`] ??= []).push(d));
  half.forEach((line, r) => {
    for (let c = 0; c < line.length; c++) {
      if (!line[c]) continue;
      let end = c;
      while (palette[line[end + 1]]?.[2] === palette[line[c]][2]) end++;
      put(solids, palette[line[c]][2], c >> 1, `M${c * 6} ${top + r * 10.5 + 5.25}h${(end - c + 1) * 6}`);
      c = end;
    }
  });
  for (let r = 0; r < rows; r++) {
    const cells = Array.from({ length: cols }, (_, c) => {
      const o = over.get(`${r},${c}`);
      if (o) return o;
      const m = half[r * 2][c * 2];
      if (!m || !palette[m][0] || [half[r * 2][c * 2 + 1], half[r * 2 + 1][c * 2], half[r * 2 + 1][c * 2 + 1]].some(k => k !== m)) return null;
      return [palette[m][0], palette[m][1]];
    });
    cells.forEach((cell, c) => {
      if (!cell) return;
      const [char, tone] = cell;
      if (!CHARS[char] && !DOTS[char]) throw new Error(`no drawing for ${char}`);
      if (CHARS[char]) put(marks, tone, c, `M${n(c * 12 + CHARS[char][0])} ${n(top + r * 21 + CHARS[char][1])}${CHARS[char][2]}`);
      const same = i => cells[i]?.[0] === char && cells[i][1] === tone && i >> 5 === c >> 5;
      if (!DOTS[char] || same(c - 1)) return;
      let end = c;
      while (same(end + 1)) end++;
      for (const [x, y] of DOTS[char]) put(dots, tone, c, `M${c * 12 + x} ${n(top + r * 21 + y)}h${(end - c) * 12 + 0.1}`);
    });
  }
  const drawn = group => Object.entries(group).map(([key, d]) => `<path stroke="${key.split(' ')[0]}" d="${d.join('')}"/>`).join('');
  return `<g fill="none"${w === 12 ? '' : ` transform="scale(${(w / 12).toFixed(5)})"`}><g stroke-width="10.5" shape-rendering="crispEdges">${drawn(solids)}</g><g stroke-width="2.5">${drawn(marks)}</g><g stroke-width="3.7" stroke-linecap="round" stroke-dasharray="0 12">${drawn(dots)}</g></g>`;
}

save('street/text.svg', WIDTH, 882, typed(shapes.near, { cols: 480, rows: 42, top: -12 }), -12);
save('street/text-far.svg', FAR_WIDTH, 882, typed(shapes.far, { cols: 240, rows: 42, top: -12 }), -12);
save('parts/text-sun.svg', 216, 210, typed(sun, { cols: 18, rows: 10 }));
save('parts/text-cat.svg', 840, 112, row(steps, 168, i => typed(cat(i).map(s => (s.line ? { ...s, line: s.line + 3 } : s)), { cols: 21, rows: 8, w: 8, h: 14, palette: { hair: [':', '#6b4c0d', AM], far: ['', '', '#9c6f14'], white: ['', '', WH], yellow: ['', '', BG] } })));
save('parts/text-wheel.svg', 1152, 182, row([0, 1, 2, 3, 4, 5], 192, i => typed(wheel(i), { cols: 24, rows: 13, w: 8, h: 14, palette: { yellow: ['=', '#6b4c0d', AM], dark: ['%', G2, '#122b1b'], off: ['.', G3, G0], orange: ['*', '#0b3d1a', G4] } })));
save('parts/text-hump.svg', 144, 147, typed(hump, { cols: 12, rows: 7 }));
const K1 = 210 / 178;
const moved = (d, x, y) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${(+a + x) * K1} ${(+b + y) * K1}`).replace(/([HV])(-?[\d.]+)/g, (_, c, v) => `${c}${(+v + (c === 'H' ? x : y)) * K1}`);
save('parts/text-name.svg', NAME * K1, 210, row(title, i => letterAt(i) * K1, ({ name, outer, d, w }) => typed([
  { m: 'shade', d: moved(outer, 18, 18) },
  { m: 'face', d: moved(d, 6, 8) },
  { m: 'low', d: moved(`${d}`, 6, 8) },
], { cols: Math.floor((w * K1) / 12), rows: 10, palette: { shade: [':', G2, G1], face: [name, '#0b3d1a', G4], low: [name, '#0b3d1a', G4] } })));
