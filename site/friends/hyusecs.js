import { createTimeline, createTimer, utils } from '../vendor/anime.esm.min.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const wrap = (value, loop) => ((value % loop) + loop) % loop;
const GREENS = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'];
const [COLS, ROWS, GENES, CARS, WIDE] = [48, 30, 32, 18, 32];

const sizes = new Map();
const box = canvas => sizes.get(canvas) ?? sizes.set(canvas, [canvas.clientWidth, canvas.clientHeight]).get(canvas);

function sharp(canvas, pen, w, h) {
  const scale = Math.min(devicePixelRatio, 2);
  const [width, height] = box(canvas).map(side => Math.round(side * scale));
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  pen.setTransform(width / w, 0, 0, height / h, 0, 0);
  pen.clearRect(0, 0, w, h);
}
const write = (el, text) => el.textContent === text || (el.textContent = text);
const square = (pen, x, y, color) => {
  pen.fillStyle = color;
  pen.fillRect(x + 0.07, y + 0.07, 0.86, 0.86);
};

// The genetic algorithm. A car is a list of speeds; too fast for a bend is a crash.
// The two best cars drive again. The others get a mix of their speeds, and slow down where the parent crashed.
export function train(points) {
  const N = points.length;
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grip = points.map((p, i) => {
    const [a, b] = [points[wrap(i - 3, N)], points[(i + 3) % N]];
    const turn = Math.atan2(b.y - p.y, b.x - p.x) - Math.atan2(p.y - a.y, p.x - a.x);
    return Math.min(3.2, 0.62 / (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) + 0.06));
  });
  const generations = [];
  let genes = Array.from({ length: CARS }, () => Array.from({ length: GENES }, () => 0.9 + random() * 1.6));
  while (generations.length < 40) {
    const cars = genes.map((speeds, i) => {
      const path = [0];
      let out = false;
      while (!out && path.at(-1) < N) {
        const at = path.at(-1);
        const pace = speeds[Math.floor((at / N) * GENES)];
        out = pace > grip[Math.floor(at)];
        path.push(at + pace);
      }
      return { speeds, path, out, at: Math.min(path.at(-1), N), lane: i % 4 };
    }).sort((a, b) => a.out - b.out || b.at - a.at || a.path.length - b.path.length);
    generations.push(cars);
    if (!cars[0].out) break;
    genes = cars.map((_, i) => {
      const [a, b] = [cars[i % 4], cars[Math.floor(random() * 4)]];
      const crash = (a.at / N) * GENES;
      if (i < 2) return a.speeds;
      return a.speeds.map((speed, g) => {
        if (Math.abs(g - crash) < 2) return Math.max(0.35, speed * (1 - random() * 0.6));
        return random() < 0.8 ? speed : b.speeds[g];
      });
    });
  }
  return generations;
}

export default function hyuse(bay, road, on, stage) {
  sizes.clear();
  const [heat, grid, straight, board, sign, best, level] = ['.heat', '.cars', '.straight', '.pitwall', '.gen', '.best', '.level'].map(s => $(s, bay));
  const [ink, pen, chalk] = [heat, grid, straight].map(canvas => canvas.getContext('2d'));
  const points = [...$('.circuit polygon', bay).points].map(({ x, y }) => ({ x, y }));
  const N = points.length;
  const generations = train(points);
  const last = generations.length - 1;
  const spots = points.map((p, i) => {
    const [a, b] = [points[wrap(i - 1, N)], points[(i + 1) % N]];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    const [dx, dy] = [(b.x - a.x) / long, (b.y - a.y) / long];
    return { dx, dy, lanes: [-1.5, -0.5, 0.5, 1.5].map(l => [Math.floor(p.x - dy * l), Math.floor(p.y + dx * l)]) };
  });
  const spot = (at, lane) => spots[wrap(Math.floor(at), N)].lanes[lane];
  const line = (x, y) => y > 24 && x > 26 && x < 29;
  const asphalt = Array.from({ length: COLS * ROWS }, (_, i) => {
    const [x, y] = [i % COLS, Math.floor(i / COLS)];
    const far = points.map(p => (p.x - x - 0.5) ** 2 + (p.y - y - 0.5) ** 2);
    const near = Math.min(...far);
    return { x, y, near, at: far.indexOf(near) };
  }).filter(({ x, y, near }) => near < 2.05 ** 2 && !line(x, y));

  const lesson = { t: 0 };
  let [gen, tick, rest, lit, noise, beat] = [0, 0, 0, 0, 0, 0];
  let junk = [];
  let crowd = [];

  function paint() {
    sharp(heat, ink, COLS, ROWS);
    crowd = points.map((_, i) => (gen ? generations[gen - 1].filter(({ at }) => at > i).length / CARS : 0));
    const visits = {};
    ink.font = '700 1.5px Mono';
    generations.slice(0, gen).flat().forEach(({ at, lane }) => {
      for (let i = 0; i < at; i++) {
        const [x, y] = spot(i, lane);
        if (line(x, y)) continue;
        visits[y * COLS + x] = (visits[y * COLS + x] ?? 0) + 1;
      }
    });
    for (const [i, count] of Object.entries(visits)) square(ink, i % COLS, Math.floor(i / COLS), GREENS[Math.min(4, Math.ceil(Math.log2(count + 1) / 1.5))]);
    generations.slice(Math.max(0, gen - 6), gen).forEach((cars, age, { length }) => cars.forEach(({ at, lane, out }) => {
      if (!out) return;
      for (let i = 1; i < 3; i++) square(ink, ...spot(at - i, lane), '#0c0c0c');
      const { dx, dy } = spots[wrap(Math.floor(at), N)];
      const [x, y] = spot(at, lane);
      ink.fillStyle = age > length - 3 ? '#ffbd2e' : '#8a6417';
      ink.fillText('x', x + Math.round(dx * 2), y + 1 + Math.round(dy * 2));
    }));
  }
  const light = (from, to) => asphalt.filter(({ at }) => at >= from && at < to).forEach(({ x, y }) => {
    ink.clearRect(x, y, 1, 1);
    square(ink, x, y, GREENS[(x * 7 + y * 5) % 3 ? 4 : 3]);
  });

  // On the road the lap is a straight line. It starts at the right side of the screen and ends at the left side.
  const across = (k, at, size) => utils.snap((box(straight)[0] + 10 * size) * (1 - at / N) + (Math.floor(k / 3) * 4.6 + (k % 3) * 1.4 - 10) * size, 1.2 * road.u);
  const CAR = '<o=■=o]';
  function wreck(k, at, size) {
    const x = across(k, at, size);
    [...CAR].forEach((letter, i) => junk.push({ letter, x: x + i * size * 0.6, lane: k % 3, vx: utils.random(-3, 5) * size * 0.3, vy: utils.random(-3, 2) * 0.24, age: 0, drive: road.drive }));
    junk = junk.slice(-150);
  }

  const dice = Array.from({ length: 2048 }, () => Math.random());
  function carpet() {
    const cell = 1.2 * road.u;
    const width = box(straight)[0];
    const moved = Math.floor(road.drive / 1.2);
    for (const [level, bright, from, to] of [[1, 0, 0.3, 1], [2, 0, 0, 0.3], [2, 1, 0, 0.2], [3, 1, 0.2, 0.55], [4, 1, 0.55, 1]]) {
      if (bright && !lit) break;
      chalk.fillStyle = GREENS[level];
      for (let c = 0; c * cell < width; c++) {
        const at = Math.min(N - 1, Math.floor((1 - (c * cell) / width) * N));
        if (bright ? at >= lit : at < lit || !crowd[at]) continue;
        for (let r = 0; r < 8; r++) {
          const luck = dice[(wrap(c - moved, 256) << 3) + r];
          if (luck >= from && luck < (bright ? to : Math.min(to, crowd[at] * 0.8))) chalk.fillRect((c + 0.07) * cell, (r + 0.27) * cell, cell * 0.86, cell * 0.86);
        }
      }
    }
  }

  const race = createTimer({ frameRate: 20, onUpdate() {
    const want = Math.min(last, Math.floor((lesson.t / 0.5) * (last + 1)));
    const before = tick;
    if (want < gen) {
      [gen, tick, rest, lit] = [want, 0, 0, 0];
      paint();
    } else if (want > gen) {
      [gen, tick, rest] = [gen + Math.ceil((want - gen) / 4), 0, 0];
      paint();
    } else tick += gen < last ? 2 : lesson.t > 0.95 ? 16 : 7;

    const cars = generations[gen];
    const size = Math.max(3.2 * road.u, 20);
    sharp(grid, pen, COLS, ROWS);
    sharp(straight, chalk, ...box(straight));
    carpet();
    chalk.font = `700 ${size}px Mono`;
    for (const thing of junk) {
      thing.age = Math.min(thing.age + 1, 5);
      chalk.fillStyle = thing.age < 5 ? '#ffbd2e' : '#a87b1d';
      const y = (6 + thing.lane * 3 + thing.vy * thing.age) * road.u;
      chalk.fillText(thing.letter, utils.snap(thing.x + thing.vx * thing.age + (road.drive - thing.drive) * road.u, 1.2 * road.u), y);
    }
    junk = junk.filter(thing => thing.x + (road.drive - thing.drive) * road.u < box(straight)[0]);
    for (let i = cars.length - 1; i >= 0; i--) {
      const { path, out, lane } = cars[i];
      const end = path.length - 1;
      const at = path[Math.min(tick, end)];
      const crashed = out && tick >= end;
      if (crashed && before < end && i % 3 === 0) wreck(i / 3, at, size);
      if (crashed) {
        const { dx, dy } = spots[wrap(Math.floor(at), N)];
        const [x, y] = spot(at, lane);
        pen.fillStyle = '#ffbd2e';
        pen.font = '700 1.9px Mono';
        pen.fillText('*', x + Math.round(dx * 2) - 0.1, y + 1.3 + Math.round(dy * 2));
        continue;
      }
      const lead = i === 0;
      for (let tail = lead ? 5 : 2; tail >= 0; tail--) {
        if (at < tail) continue;
        square(pen, ...spot(at - tail, lane), lead ? '#fff' : tail ? '#26a641' : '#7ee787');
        if (lead) square(pen, ...spot(at - tail, lane ? lane - 1 : 1), '#fff');
      }
      if (i % 3) continue;
      const [x, y] = [across(i / 3, at, size), (6 + ((i / 3) % 3) * 3) * road.u];
      chalk.fillStyle = lead ? '#fff' : '#27c93f';
      chalk.fillRect(x + size * 0.6, y - size * 0.72, size * 3.6, size * 0.84);
      chalk.fillText('<', x, y);
      chalk.fillRect(x + size * 3.5, y - size * 1.2, size * 0.9, size * 0.24);
      chalk.fillRect(x + size * 3.9, y - size, size * 0.12, size * 0.3);
      chalk.fillStyle = '#ffbd2e';
      chalk.fillRect(x + size * 1.86, y - size * 1.14, size * 0.6, size * 0.44);
      chalk.fillStyle = '#0c0c0c';
      chalk.fillText(CAR.slice(1), x + size * 0.6, y);
    }

    const clean = gen === last && tick >= cars[0].path.length;
    if (clean && lit < N) {
      light(lit, (lit += 14));
      noise = 20;
    }
    if (tick >= Math.max(...cars.map(car => car.path.length)) && ++rest > 8) [tick, rest] = [0, 0];
    board.classList.toggle('done', lit > 0);
    write(sign, `gen ${String(gen + 1).padStart(2, '0')}`);
    write(best, lit ? 'clean lap' : `${Math.floor((generations[Math.max(0, gen - 1)][0].at / N) * 100)}% of a lap`);
  } });

  const [letters, graph] = [$('.squares', bay), $('h2 canvas', bay)];
  const brush = graph.getContext('2d');
  const name = letters.textContent.split('\n').map(row => ` ${row} `);
  const full = name.flatMap((row, y) => [...row].map((c, x) => (c === '■' ? 3 + ((x * 5 + y * 3) % 4 > 0) : 0)));
  const food = full.flatMap((v, i) => (v > 1 ? [i] : []));
  const eaten = {};
  let body = [[0, 3]];
  let goal = food[0];
  const crawl = createTimer({ frameRate: 8, onUpdate({ currentTime }) {
    const now = Math.floor(currentTime / 125);
    const [x, y] = body[0];
    const [gx, gy] = [goal % WIDE, Math.floor(goal / WIDE)];
    body = [gx !== x ? [x + Math.sign(gx - x), y] : [x, y + Math.sign(gy - y)], ...body].slice(0, 4);
    if (body[0][0] === gx && body[0][1] === gy) goal = food[utils.random(0, food.length - 1)];
    eaten[body[0][1] * WIDE + body[0][0]] = now;
    sharp(graph, brush, WIDE, 7);
    brush.fillStyle = '#0c0c0c';
    brush.fillRect(0, 0, WIDE, 7);
    full.forEach((v, i) => square(brush, i % WIDE, Math.floor(i / WIDE), GREENS[i in eaten ? utils.clamp(now - eaten[i] - 4, 0, v) : v]));
    body.forEach(([a, b], i) => square(brush, a, b, i ? '#ffbd2e' : '#fff'));
  } });

  const waves = $$('.shout i', bay);
  on(stage, 'pointermove', ({ movementX, movementY }) => (noise = Math.min(20, noise + (Math.abs(movementX) + Math.abs(movementY)) / 12)));
  const mic = createTimer({ frameRate: 9, onUpdate() {
    noise = Math.max(noise * 0.8, Math.min(20, (road.speed - 9) / 2));
    beat++;
    const loud = 2 + noise / 4.5;
    waves.forEach((wave, i) => (wave.style.opacity = i % 6 < loud && wrap(beat - (i % 6), 5) < 2 ? 1 : 0));
    level.textContent = Array.from({ length: 5 }, (_, row) => (5 - row <= loud - 1 + Math.random() ? '|||||' : '.....')).join('\n');
  } });
  on(window, 'resize', () => {
    sizes.clear();
    paint();
    lit = 0;
  });
  paint();
  const act = createTimeline({ autoplay: false }).add(lesson, { t: [0, 1], duration: 1000, ease: 'linear' });
  return { loops: [race, crawl, mic], act, reach: 1 };
}
