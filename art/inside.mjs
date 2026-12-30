// The inside of the jeep, seen from the back door. Each friend has one part of it, and the next part fits in the hole.
// A point is [x, y, depth]. x and y go from -1 to 1 between the walls. Depth 0 = the near edge, 1 = the edge of the next part.
export const SIZE = 1120;
export const HOLE = 0.64;

const n = v => Math.round(v * 10) / 10;
export const at = ([x, y, t]) => {
  const k = 500 * HOLE ** t;
  return [n(SIZE / 2 + x * k), n(SIZE / 2 + y * k)];
};
let layer;
const add = (m, ...points) => layer.push({ m, d: `M${points.map(p => at(p).join(' ')).join('L')}Z` });
const pair = (m, ...points) => {
  add(m, ...points.map(([x, y, t]) => [-x, y, t]));
  add(m, ...points);
};
const wall = (m, top, foot, a, b, x = 1) => pair(m, [x, top, a], [x, top, b], [x, foot, b], [x, foot, a]);
const every = (step, run, from = 0, to = 1) => {
  for (let t = from; t < to - 0.001; t += step) run(t);
};
export const roof = x => -0.8 - 0.2 * Math.cos((x * Math.PI) / 2);
const steps = Array.from({ length: 13 }, (_, i) => i / 6 - 1);
const arch = (m, a, b) => add(m, ...steps.map(x => [x, roof(x), a]), ...steps.toReversed().map(x => [x, roof(x), b]));

// The hull is a little deeper than the hole, so that no gap opens when the parts move sideways.
export const hull = layer = [];
const FAR = 1.08;
arch('ceiling', 0, FAR);
for (const t of [0.3, 0.66]) arch('beam', t, t + 0.05);
wall('trim', -0.8, -0.68, 0, FAR);
every(1 / 9, t => pair('bulb', [1, -0.77, t + 0.055], [1, -0.74, t + 0.085], [1, -0.71, t + 0.055], [1, -0.74, t + 0.025]));
wall('canvas', -0.68, -0.57, 0, FAR);
every(1 / 9, t => pair('tassel', [1, -0.57, t], [1, -0.57, t + 1 / 9], [1, -0.46, t + 1 / 18]));
wall('post', -0.68, 0.04, 0, 0.035);
wall('post', -0.68, 0.04, 0.965, FAR);
wall('sill', 0.04, 0.1, 0, FAR);
wall('back', 0.1, 0.46, 0, FAR);
every(1 / 7, t => wall('seam', 0.12, 0.44, t + 0.07, t + 0.085));
pair('seat', [1, 0.46, 0], [1, 0.46, FAR], [0.52, 0.46, FAR], [0.52, 0.46, 0]);
wall('front', 0.46, 0.92, 0, FAR, 0.52);
every(0.2, t => pair('stripe', [0.52, 0.52, t], [0.52, 0.52, t + 0.1], [0.52, 0.86, t + 0.2], [0.52, 0.86, t + 0.1]));
add('floor', [-0.52, 0.92, 0], [0.52, 0.92, 0], [0.52, 0.92, FAR], [-0.52, 0.92, FAR]);
every(0.25, t => [-0.3, 0, 0.3].forEach(x => add('stud', [x - 0.09, 0.92, t + 0.12], [x, 0.92, t + 0.21], [x + 0.09, 0.92, t + 0.12], [x, 0.92, t + 0.03])));
pair('rail', [0.42, -0.8, 0], [0.45, -0.8, 0], [0.45, -0.8, FAR], [0.42, -0.8, FAR]);
for (const t of [0.14, 0.46, 0.8]) {
  wall('strap', -0.8, -0.68, t, t + 0.04, 0.435);
  wall('grip', -0.68, -0.6, t - 0.04, t + 0.08, 0.435);
}
every(1 / 7, t => [0, 1].forEach(k => add(k ? 'cord2' : 'cord', ...[[-0.022, 0], [0.022, 0], [0.022, 1], [-0.022, 1]].map(([x, s]) => [x, -0.95, t + (k + s) / 14]))));

// The street in the windows. It repeats at each full depth, so it can come nearer for ever.
export const windows = layer = [];
wall('view', -0.68, 0.04, 0, 2.1);
for (const o of [0, 1]) {
  wall('hill', -0.14, 0.04, o, o + 1.1);
  pair('wire', [1, -0.5, o], [1, -0.44, o + 0.5], [1, -0.5, o + 1], [1, -0.488, o + 1], [1, -0.428, o + 0.5], [1, -0.488, o]);
  for (const [a, b, h, m] of [[0.03, 0.2, -0.24, 'house'], [0.22, 0.38, -0.4, 'house2'], [0.7, 0.88, -0.3, 'house']]) {
    wall(m, h, 0.04, o + a, o + b);
    pair('tile', [1, h, o + a - 0.02], [1, h - 0.1, o + (a + b) / 2], [1, h, o + b + 0.02]);
    for (const [c, d] of [[0.18, 0.42], [0.58, 0.82]]) wall('pane', h + 0.08, h + 0.18, o + a + (b - a) * c, o + a + (b - a) * d);
  }
  pair('trunk', [1, 0.04, o + 0.52], [1, -0.4, o + 0.55], [1, -0.4, o + 0.57], [1, 0.04, o + 0.55]);
  for (const [dt, dy] of [[-0.15, 0.03], [-0.11, -0.12], [0.03, -0.16], [0.14, -0.09], [0.16, 0.05], [-0.08, 0.13]]) pair('frond', [1, -0.38, o + 0.56], [1, -0.43 + dy * 0.7, o + 0.56 + dt * 0.55], [1, -0.4 + dy, o + 0.56 + dt], [1, -0.36 + dy * 0.5, o + 0.56 + dt * 0.5]);
  wall('pole', -0.62, 0.04, o + 0.95, o + 0.965);
}

// The street in front of the jeep. It repeats at each full depth too.
export const ahead = layer = [];
const GROUND = 0.42;
add('ground', [-9, GROUND, -3], [9, GROUND, -3], [9, GROUND, 9], [-9, GROUND, 9]);
add('road', [-0.7, GROUND, -3], [0.7, GROUND, -3], [0.7, GROUND, 9], [-0.7, GROUND, 9]);
for (let t = -2.45; t < 0; t += 0.5) add('lane', [-0.025, GROUND, t], [0.025, GROUND, t], [0.025, GROUND, t + 0.3], [-0.025, GROUND, t + 0.3]);
const sag = x => -0.92 + 0.12 * (1 - x * x);
const across = (m, top, foot, x, a, b) => pair(m, [x, top, a], [x, top, b], [x, foot, b], [x, foot, a]);
for (let o = 7; o >= 0; o--) {
  for (const k of [0.55, 0.05]) add('lane', [-0.025, GROUND, o + k], [0.025, GROUND, o + k], [0.025, GROUND, o + k + 0.3], [-0.025, GROUND, o + k + 0.3]);
  for (const [a, b, h, m] of [[0.7, 0.98, -0.5, 'house'], [0.4, 0.66, -0.78, 'house2'], [0.02, 0.34, -0.42, 'house']]) {
    across(m, h, GROUND, 1.05, o + a, o + b);
    pair('tile', [1.05, h, o + a - 0.02], [1.05, h - 0.16, o + (a + b) / 2], [1.05, h, o + b + 0.02]);
    for (const top of m === 'house2' ? [0.12, 0.42] : [0.14]) for (const [c, d] of [[0.16, 0.42], [0.58, 0.84]]) across('pane', h + top, h + top + 0.2, 1.05, o + a + (b - a) * c, o + a + (b - a) * d);
  }
  add('line', ...steps.map(x => [x * 1.05, sag(x), o + 0.5]), ...steps.toReversed().map(x => [x * 1.05, sag(x) + 0.012, o + 0.5]));
  for (let i = 0; i < 14; i++) add(`flag${i % 3}`, ...[[0.06, 0], [0.94, 0], [0.5, 0.13]].map(([k, y]) => [((i + k) / 7 - 1) * 1.05, sag((i + k) / 7 - 1) + y, o + 0.5]));
  pair('trunk', [0.88, GROUND, o + 0.03], [0.86, -0.5, o + 0.02], [0.89, -0.5, o + 0.02], [0.92, GROUND, o + 0.03]);
  for (const [dx, dy] of [[-0.24, 0.1], [-0.2, -0.08], [-0.05, -0.17], [0.13, -0.14], [0.25, 0], [0.2, 0.16]]) pair('frond', [0.87, -0.47, o + 0.02], [0.87 + dx * 0.55, -0.55 + dy * 0.5, o + 0.02], [0.87 + dx, -0.5 + dy, o + 0.02], [0.87 + dx * 0.5, -0.44 + dy * 0.6, o + 0.02]);
}

// The back of the jeep. The toy and the chalk drawing use the same outlines.
export const curve = (k, y = 0) => steps.map(x => [560 + 500 * k * x, 560 + 500 * (k * roof(x) + y)].map(n).join(' ')).join('L');
const box = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
const both = (m, d) => [{ m, d }, { m, d: d.replace(/([ML])(-?[\d.]+) |H(-?[\d.]+)/g, (_, c, x, h) => (c ? `${c}${1120 - x} ` : `H${1120 - h}`)) }];
export const back = [
  ...both('tire', 'M196 860H306V1086H196Z'),
  { m: 'body', d: `M${curve(0.88)}L1000 930H120Z` },
  { m: 'gutter', d: `M${curve(0.93)}L${curve(0.88).split('L').reverse().join('L')}Z` },
  { m: 'plate', d: box(300, 134, 520, 92) },
  ...both('can', box(240, 707, 154, 148)),
  { m: 'step', d: 'M150 858H970Q984 858 984 872Q984 886 970 886H150Q136 886 136 872Q136 858 150 858Z' },
  { m: 'bumper', d: box(96, 902, 928, 62) },
  ...both('flap', 'M184 964H318L312 1062H190Z'),
];
