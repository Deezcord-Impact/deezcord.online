import { createTimeline, createTimer, utils } from '../vendor/anime.esm.min.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const [PAPER, INK, PENCIL, MAGENTA, LEAF] = ['#f8f7f3', '#10211c', '#46645a', '#c32777', '#12a263'];
const { clamp, lerp } = utils;

// Road crossings. x: -1 to 0 is the street left of the bay, 0 to 1 the bay, 1 to 2 the street right of it. y: from the top of the jeep, in u.
const HEART = [[.05, 20], [.265, 23.2], [.735, 20.4], [.955, 18], [.17, 36], [.85, 36.5]];
const WIDE = {
  nodes: [...HEART, [-.1, 8], [-.27, 14], [-.4, 7], [-.6, 11.5], [-.83, 7], [-1.06, 14], [1.12, 11], [1.28, 7.5], [1.47, 13], [1.68, 8], [1.86, 13], [2.06, 7], [.2, 8], [.84, 8]],
  loose: [[-1.05, -3], [-.5, -4], [.1, -3], [.5, -5], [.9, -3], [1.5, -4], [2.05, -3], [-1.05, 29], [-.5, 27], [0, 50], [.36, 49], [.7, 50], [1, 47], [1.5, 28], [2.05, 29], [.02, 34], [.98, 32]],
  roads: [[6, 0], [7, 0], [7, 6], [8, 6], [9, 7], [10, 8], [10, 9], [11, 9], [18, 6], [18, 0], [3, 12], [3, 19], [19, 12], [12, 13], [12, 14], [13, 15], [14, 16], [14, 15], [15, 17], [16, 17]],
  routes: [[11, 9, 7, 0, 1, 2, 3, 12, 14, 16, 17], [10, 8, 6, 0, 1, 2, 3, 12, 13, 15, 17], [11, 9, 7, 0, 4, 5, 3, 12, 14, 16, 17], [10, 8, 6, 18, 0, 4, 5, 3, 19, 12, 13, 15, 17]],
};
const TALL = {
  nodes: [...HEART, [.03, 6], [.24, 2], [.1, -6], [.38, -4], [0, -14], [.32, -15], [.97, 6], [.76, 2], [.9, -6], [.62, -4], [1, -14], [.68, -15]],
  loose: [[-.1, -28], [.5, -28], [1.1, -28], [0, 50], [.36, 49], [.7, 50], [1, 47], [-.4, 12], [1.4, 12], [.02, 34], [.98, 32]],
  roads: [[0, 6], [0, 7], [6, 8], [7, 8], [7, 9], [8, 10], [8, 11], [9, 11], [10, 11], [3, 12], [3, 13], [12, 14], [13, 14], [13, 15], [14, 16], [14, 17], [15, 17], [16, 17]],
  routes: [[10, 8, 6, 0, 1, 2, 3, 12, 14, 16], [11, 9, 7, 0, 1, 2, 3, 13, 15, 17], [11, 8, 6, 0, 4, 5, 3, 12, 14, 17], [10, 11, 9, 7, 0, 4, 5, 3, 13, 15, 17, 16]],
};
const [NECK, DETOUR] = [[1, 2], [[0, 4], [4, 5], [5, 3]]];

const between = ([a, b], [c, d], t) => [lerp(a, c, t), lerp(b, d, t)];
const curve = ({ a, m, b }, t) => between(between(a, m, t), between(m, b, t), t);
const far = ([a, b], [c, d]) => Math.hypot(c - a, d - b);
const side = ([a, b], [c, d], [e, f]) => Math.sign((c - a) * (f - b) - (d - b) * (e - a));
const cross = (a, b, c, d) => ![c, d].some(p => p === a || p === b) && side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);

function plan({ nodes, loose, roads, routes }, place) {
  const at = nodes.map(place);
  const edge = ([i, j], k) => {
    const [a, b] = [at[i], at[j]];
    const bend = (((k * 37) % 11) - 5) * 0.022;
    return { i, j, a, b, m: [(a[0] + b[0]) / 2 + (b[1] - a[1]) * bend, (a[1] + b[1]) / 2 - (b[0] - a[0]) * bend] };
  };
  const main = [[0, 1], NECK, [2, 3], ...roads].map(edge);
  const extra = DETOUR.map(edge);
  const reach = at.map((_, i) => (i ? Infinity : 0));
  for (const _ of at) for (const { i, j, a, b } of main) for (const [p, q] of [[i, j], [j, i]]) reach[q] = Math.min(reach[q], reach[p] + far(a, b));
  const end = Math.max(...reach.filter(isFinite));
  for (const e of [...main]) if (reach[e.j] < reach[e.i]) [e.i, e.j, e.a, e.b] = [e.j, e.i, e.b, e.a];
  const all = [...at, ...loose.map(place)];
  const mesh = main.map(({ a, b }) => [a, b]);
  const rest = all.flatMap((a, i) => all.slice(i + 1).map(b => [a, b])).sort((p, q) => far(...p) - far(...q));
  for (const [a, b] of rest) if (!mesh.some(([c, d]) => cross(a, b, c, d) || (a === c && b === d) || (a === d && b === c))) mesh.push([a, b]);
  return {
    main, extra, mesh,
    at: at.map((p, i) => ({ p, when: isFinite(reach[i]) ? reach[i] / end : 0, late: i === 4 || i === 5 })),
    when: main.map(e => reach[e.i] / end),
    routes: routes.map((stops) => {
      const way = [];
      let [neck, last] = [0, null];
      stops.slice(1).forEach((to, k) => {
        const from = stops[k];
        if (from === NECK[0]) neck = way.length / 2;
        const e = [...main, ...extra].find(({ i, j }) => (i === from && j === to) || (i === to && j === from));
        const steps = Math.max(2, Math.round(far(e.a, e.b) * 2));
        for (let s = 0; s < steps; s++) way.push(last = curve(e, e.i === from ? s / steps : 1 - s / steps));
      });
      return { way, neck };
    }),
  };
}

export default function adrian(bay, road, on, stage) {
  const web = $('.web', bay);
  const pen = web.getContext('2d');
  const s = { thread: 0, roads: 0, mesh: 0, run: 0, jam: 0, detour: 0, grow: 0, wave: 0, look: 0 };
  let [net, size] = [null, ''];

  function lay() {
    const { u, vw, vh } = road;
    const next = `${u} ${vw} ${vh}`;
    if (size === next) return;
    size = next;
    const dpr = Math.min(devicePixelRatio, 1.5);
    const [w, h, wide] = [web.offsetWidth, web.offsetHeight, bay.offsetWidth / u];
    const margin = (w / u - wide) / 2;
    [web.width, web.height] = [w * dpr, h * dpr];
    net = { ...plan(vw < vh ? TALL : WIDE, ([x, y]) => [x < 0 ? x * margin : x > 1 ? wide + (x - 1) * margin : x * wide, y]), wide, box: [u * dpr, margin * u * dpr, (h / u - 86.4) * u * dpr] };
  }

  const line = (color, width, draw) => {
    pen.beginPath();
    draw();
    [pen.strokeStyle, pen.lineWidth] = [color, width];
    pen.stroke();
  };
  const trace = (e, t) => {
    if (t <= 0) return;
    pen.moveTo(...e.a);
    pen.quadraticCurveTo(...between(e.a, e.m, t), ...curve(e, t));
  };
  const spot = ([x, y], r) => {
    pen.moveTo(x + r, y);
    pen.arc(x, y, r, 0, 7);
  };

  function draw() {
    lay();
    const [k, x, y] = net.box;
    const { main, extra, mesh, at, when, routes, wide } = net;
    const time = road.twos / 12;
    const shake = road.twos % 4 < 2 ? 0.09 : -0.09;
    if (!s.thread && net.clean) return;
    net.clean = !s.thread;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, web.width, web.height);
    if (net.clean) return;
    pen.setTransform(k, 0, 0, k, x + shake * k, y - shake * k);
    pen.lineCap = pen.lineJoin = 'round';
    pen.globalAlpha = 0.55;
    line(PENCIL, 0.16, () => mesh.slice(0, Math.ceil(mesh.length * s.mesh)).forEach(([a, b]) => { pen.moveTo(...a); pen.lineTo(...b); }));
    pen.globalAlpha = 1;
    const grown = (i, lag) => clamp((s.roads * 1.4 - when[i] - lag) / 0.25, 0, 1);
    const each = lag => () => main.forEach((e, i) => i !== 1 && trace(e, grown(i, lag)));
    const second = () => extra.forEach((e, i) => trace(e, clamp(s.detour * 3 - i, 0, 1)));
    const neck = main[1];
    line(INK, 1.9, each(0.15));
    line(s.jam > 0.05 ? MAGENTA : INK, 1.3 + s.jam * (1.6 + Math.sin(time * 7) * 0.22), () => trace(neck, grown(1, 0.15)));
    line(LEAF, 2.1, second);
    line(PAPER, 1.25, () => { each(0.15)(); second(); });
    line(s.jam > 0.05 ? '#f3bcd7' : PAPER, 0.7 + s.jam * 0.5, () => trace(neck, grown(1, 0.15)));
    pen.globalAlpha = 1 - s.run;
    line(MAGENTA, 0.42, () => { each(0)(); trace(neck, grown(1, 0)); });
    pen.globalAlpha = 1;
    const cord = [[7, 84], [.6, 70], [3.6, 44], at[0].p];
    line(MAGENTA, 0.5, () => {
      pen.moveTo(...cord[0]);
      const [ab, bc, cd] = [0, 1, 2].map(i => between(cord[i], cord[i + 1], s.thread));
      pen.bezierCurveTo(...ab, ...between(ab, bc, s.thread), ...between(between(ab, bc, s.thread), between(bc, cd, s.thread), s.thread));
    });

    pen.fillStyle = MAGENTA;
    routes.forEach(({ way, neck: gate }, r) => {
      const long = way.length / 2;
      pen.globalAlpha = r < 2 ? s.run : clamp(s.detour * 4 - 3, 0, 1);
      pen.beginPath();
      for (let n = 0; n < long / 2.4; n++) {
        let go = (time * 7 + n * 2.4 + r * 1.2) % long;
        const wait = gate - go;
        const queue = r < 2 && wait > 0 ? s.jam : 0;
        if (queue) go = gate - lerp(wait, 30 * (1 - Math.exp(-wait / 72)), queue);
        const here = way[Math.floor(go * 2)];
        const next = way[Math.min(way.length - 1, Math.floor(go * 2) + 1)];
        const step = far(here, next) || 1;
        const lane = (((n * 3) % 5) - 2) * queue * Math.min(1, wait / 7) * 0.95;
        spot([here[0] + ((next[1] - here[1]) / step) * lane, here[1] - ((next[0] - here[0]) / step) * lane], 0.66);
      }
      pen.fill();
    });
    pen.globalAlpha = 1;

    at.forEach(({ p, when: w, late }, i) => {
      const big = late ? clamp(s.detour * 4 - 1, 0, 1) : clamp((s.roads * 1.4 - w) / 0.1, 0, 1);
      if (!big) return;
      pen.beginPath();
      spot(p, (NECK.includes(i) ? 1.25 + s.jam * 0.5 : 1.25) * big);
      pen.fillStyle = PAPER;
      pen.fill();
      [pen.strokeStyle, pen.lineWidth] = [NECK.includes(i) && s.jam > 0.05 ? MAGENTA : INK, 0.42];
      pen.stroke();
      const leaf = clamp(s.grow * 2.2 - (i / at.length) * 1.2, 0, 1) * Math.min(1.05, (p[1] + net.box[2] / k) / 7.4);
      if (!leaf || i === 1) return;
      pen.save();
      pen.translate(p[0], p[1] - 0.9);
      pen.rotate(Math.sin(time * 2 + i) * 0.09);
      pen.scale(leaf, leaf);
      line(INK, 0.4, () => { pen.moveTo(0, 0); pen.quadraticCurveTo(-0.3, -1.8, 0, -3.6); });
      pen.beginPath();
      for (const m of [-1, 1]) {
        pen.moveTo(0, -3.4);
        pen.bezierCurveTo(m * 0.6, -5.2, m * 2.2, -5.9, m * 3.2, -4.9);
        pen.bezierCurveTo(m * 2.7, -3.1, m * 1.2, -2.8, 0, -3.4);
      }
      pen.fillStyle = LEAF;
      pen.fill();
      [pen.strokeStyle, pen.lineWidth] = [INK, 0.34];
      pen.stroke();
      pen.restore();
    });
    pen.font = '2.9px Bricolage';
    pen.textAlign = 'center';
    const note = (text, color, alpha, px, py, tilt) => {
      if (alpha <= 0) return;
      pen.save();
      pen.globalAlpha = alpha;
      pen.translate(px, py);
      pen.rotate(tilt);
      [pen.strokeStyle, pen.lineWidth, pen.fillStyle] = [PAPER, 1.4, color];
      pen.strokeText(text, 0, 0);
      pen.fillText(text, 0, 0);
      pen.restore();
    };
    note('bottleneck', MAGENTA, s.jam * 2 - 1, wide * 0.48, 19.6, -0.06);
  }

  const cats = $$('.cat', bay).map(el => ({ el, head: $('.head', el), pupils: $$('.pupil', el), x: +el.style.getPropertyValue('--x'), turn: 0, nod: 0 }));
  const [arm, hand, cheek, ears, hair, paw, tail, nap, bow, trail, wicker] = ['.arm', '.hand', '.cheek', '.ears', '.hair', '.pat', '.tail', '.nap', '.bow', '.trail i', '.hoop i'].map(q => $(q, bay));
  const me = { look: 0, up: 0 };
  const eye = { x: 0, y: 0, until: 0 };
  on(stage, 'pointermove', ({ clientX, clientY }) => Object.assign(eye, { x: clientX, y: clientY, until: road.twos + 36 }));

  const put = (el, value) => el.at !== value && (el.style.transform = el.at = value);
  const n = value => value.toFixed(1);

  function tick() {
    const { u, twos, drive } = road;
    const box = bay.getBoundingClientRect();
    const awake = twos < eye.until;
    const playing = s.thread > 0 && s.grow < 1;
    const [tx, ty] = awake ? [(eye.x - box.left) / box.width, (eye.y - box.top) / u] : playing ? [0.5 + s.look * 0.7, 20] : [NaN, 0];
    const near = awake && Math.abs(tx - 0.44) < 0.9;
    for (const cat of cats) {
      if (Math.abs(box.left + cat.x * box.width - road.vw / 2) > road.vw / 2 + 8 * u) continue;
      const [turn, nod] = Number.isNaN(tx) ? [0, 0] : [clamp((tx - cat.x) * 2.2, -1, 1), clamp((ty - 48) / 26, -1, 1)];
      cat.turn += (turn - cat.turn) * 0.4;
      cat.nod += (nod - cat.nod) * 0.4;
      put(cat.head, `translate(${n(cat.turn * 11)}px, ${n(cat.nod * 7)}px) rotate(${n(cat.turn * 11)}deg)`);
      for (const pupil of cat.pupils) put(pupil, `translate(${n(cat.turn * 7)}px, ${n(cat.nod * 5)}px)`);
    }
    const look = Number.isNaN(tx) ? 0 : clamp((tx - 0.44) * 2.4, -1, 1);
    me.look += (look - me.look) * 0.34;
    me.up += ((near || s.wave > 0.5 ? 1 : 0) - me.up) * 0.36;
    put(cheek, `translate(${n(me.look * 34)}px, 0)`);
    put(ears, `translate(${n(me.look * -16)}px, 0)`);
    put(hair, `translate(${n(me.look * -8)}px, 0)`);
    put(arm, `rotate(${n((me.up - 1) * 150 + me.up * Math.sin(twos * 0.8) * 5)}deg)`);
    put(hand, `rotate(${n(me.up * Math.sin(twos * 0.8 - 0.7) * 16)}deg)`);
    const pat = twos % 34 < 12 ? Math.sin(twos * 1.05) : 0;
    put(paw, `rotate(${n(-pat * 13)}deg)`);
    put(tail, `rotate(${n(Math.sin(twos * 0.3) * 9)}deg)`);
    put(bow, `rotate(${n(pat * 2.5)}deg)`);
    put(wicker, twos % 4 < 2 ? 'none' : 'translateX(-50%)');
    nap.style.scale = `1 ${(1 + Math.sin(twos * 0.18) * 0.02).toFixed(3)}`;
    trail.style.transform = `translate3d(${((drive % 48) - 48) * u}px, 0, 0)`;
    draw();
  }

  const act = createTimeline({ autoplay: false, defaults: { ease: 'linear' } })
    .add(s, { wave: [0, 1], duration: 1 }, 2)
    .add(s, { thread: [0, 1], duration: 12 }, 2)
    .add($$('.strip', bay), { opacity: [1, 0.18], duration: 18 }, 6)
    .add(s, { roads: [0, 1], duration: 24 }, 12)
    .add(s, { mesh: [0, 1], duration: 20 }, 16)
    .add(s, { look: [-1, -0.2], duration: 30 }, 6)
    .add(s, { wave: 0, duration: 1 }, 32)
    .add(s, { run: [0, 1], duration: 7 }, 33)
    .add(s, { jam: [0, 1], duration: 10, ease: 'inOut(2)' }, 38)
    .add(s, { detour: [0, 1], duration: 10 }, 60)
    .add(s, { look: 1, duration: 30 }, 60)
    .add(s, { jam: 0, duration: 10, ease: 'inOut(2)' }, 67)
    .add(s, { grow: [0, 1], duration: 20 }, 70)
    .add(s, { wave: 1, duration: 1 }, 86)
    .add($$('.strip', bay), { opacity: 0.6, duration: 12 }, 88);
  return { loops: [createTimer({ autoplay: false, frameRate: 12, onUpdate: tick })], act, reach: 0.14 };
}
