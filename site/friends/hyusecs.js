import { createTimeline, createTimer, utils } from '../vendor/anime.esm.min.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const wrap = (value, loop) => ((value % loop) + loop) % loop;
const GREENS = ['#0000', '#0e4429', '#006d32', '#26a641', '#39d353'];
const [COLS, ROWS, GENES, CARS, WIDE] = [48, 30, 32, 18, 32];

// One pixel is one stitch. The cloth on top of the canvas draws the threads.
const chart = (canvas, width, height) => Object.assign(canvas, { width, height }).getContext('2d');
const sew = (pen, x, y, color) => {
  pen.fillStyle = color;
  pen.fillRect(x, y, 1, 1);
};
const write = (el, text) => el.textContent === text || (el.textContent = text);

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
  const [circuit, needle, sign, best, level] = ['.circuit', '.needle', '.gen', '.best', '.level'].map(s => $(s, bay));
  const [ink, pen, thread] = [['.heat', COLS, ROWS], ['.cars', COLS, ROWS], ['.days', WIDE, 7]].map(([s, w, h]) => chart($(s, bay), w, h));
  const points = [...$('polygon', circuit).points].map(({ x, y }) => ({ x, y }));
  const N = points.length;
  const generations = train(points);
  const last = generations.length - 1;
  const spots = points.map((p, i) => {
    const [a, b] = [points[wrap(i - 1, N)], points[(i + 1) % N]];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    const [dx, dy] = [(b.x - a.x) / long, (b.y - a.y) / long];
    return { dx, dy, lanes: [-1.5, -0.5, 0.5, 1.5].map(l => [Math.floor(p.x - dy * l), Math.floor(p.y + dx * l)]) };
  });
  const near = at => spots[wrap(Math.floor(at), N)];
  const line = (x, y) => y > 24 && x > 26 && x < 29;
  const asphalt = Array.from({ length: COLS * ROWS }, (_, i) => {
    const [x, y] = [i % COLS, Math.floor(i / COLS)];
    const far = points.map(p => (p.x - x - 0.5) ** 2 + (p.y - y - 0.5) ** 2);
    const gap = Math.min(...far);
    return { x, y, gap, at: far.indexOf(gap) };
  }).filter(({ x, y, gap }) => gap < 2.05 ** 2 && !line(x, y));

  const lesson = { t: 0 };
  let [gen, tick, rest, lit, noise, beat] = [0, 0, 0, 0, 0, 0];
  let cell = [];
  const measure = () => (cell = [circuit.offsetLeft, circuit.offsetTop, circuit.clientWidth / COLS, circuit.clientHeight / ROWS]);

  // Each generation leaves its stitches on the cloth. A crash leaves a red knot.
  function paint() {
    ink.clearRect(0, 0, COLS, ROWS);
    const visits = {};
    for (const { at, lane } of generations.slice(0, gen).flat()) for (let i = 0; i < at; i++) {
      const [x, y] = near(i).lanes[lane];
      if (!line(x, y)) visits[y * COLS + x] = (visits[y * COLS + x] ?? 0) + 1;
    }
    for (const [i, count] of Object.entries(visits)) sew(ink, i % COLS, Math.floor(i / COLS), GREENS[Math.min(4, Math.ceil(Math.log2(count + 1) / 1.5))]);
    for (const { at, lane, out } of generations.slice(Math.max(0, gen - 6), gen).flat()) if (out) knot(ink, at, lane);
  }
  function knot(pen, at, lane) {
    const { dx, dy, lanes } = near(at);
    sew(pen, lanes[lane][0] + Math.round(dx * 2), lanes[lane][1] + Math.round(dy * 2), '#e4573d');
  }

  const race = createTimer({ frameRate: 20, onUpdate() {
    const want = Math.min(last, Math.floor((lesson.t / 0.5) * (last + 1)));
    if (want < gen) {
      [gen, tick, rest, lit] = [want, 0, 0, 0];
      paint();
    } else if (want > gen) {
      [gen, tick, rest] = [gen + Math.ceil((want - gen) / 4), 0, 0];
      paint();
    } else tick += gen < last ? 2 : lesson.t > 0.95 ? 16 : 7;

    const cars = generations[gen];
    pen.clearRect(0, 0, COLS, ROWS);
    for (let i = cars.length - 1; i >= 0; i--) {
      const { path, out, lane } = cars[i];
      const at = path[Math.min(tick, path.length - 1)];
      if (out && tick >= path.length - 1) knot(pen, at, lane);
      else for (let tail = i ? 2 : 6; tail >= 0; tail--) if (at >= tail) sew(pen, ...near(at - tail).lanes[lane], i ? '#8ce99a' : '#f6efe0');
    }
    const [{ path, lane }] = cars;
    const { dx, dy, lanes } = near(path[Math.min(tick, path.length - 1)] + 3);
    const [left, top, w, h] = cell;
    needle.style.transform = `translate(${left + (lanes[lane][0] + 0.5) * w}px, ${top + (lanes[lane][1] + 0.5) * h - 1.9 * road.u}px) rotate(${Math.atan2(-dy * h, -dx * w)}rad)`;

    if (gen === last && tick >= path.length && lit < N) {
      for (const { x, y } of asphalt.filter(({ at }) => at >= lit && at < lit + 14)) sew(ink, x, y, GREENS[(x * 7 + y * 5) % 3 ? 4 : 3]);
      lit += 14;
      noise = 20;
    }
    if (tick >= Math.max(...cars.map(car => car.path.length)) && ++rest > 8) [tick, rest] = [0, 0];
    write(sign, `gen ${String(gen + 1).padStart(2, '0')}`);
    write(best, lit ? 'clean lap' : `${Math.floor((generations[Math.max(0, gen - 1)][0].at / N) * 100)}% of a lap`);
  } });

  const name = $('.squares', bay).textContent.split('\n').map(row => ` ${row} `);
  const full = name.flatMap((row, y) => [...row].map((c, x) => (c === '■' ? 3 + ((x * 5 + y * 3) % 4 > 0) : 0)));
  const food = full.flatMap((v, i) => (v ? [i] : []));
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
    thread.clearRect(0, 0, WIDE, 7);
    for (const i of food) sew(thread, i % WIDE, Math.floor(i / WIDE), GREENS[i in eaten ? utils.clamp(now - eaten[i] - 4, 0, full[i]) : full[i]]);
    body.forEach(([a, b], i) => sew(thread, a, b, i ? '#ffbd2e' : '#f6efe0'));
  } });

  const waves = $$('.shout path', bay);
  on(stage, 'pointermove', ({ movementX, movementY }) => (noise = Math.min(20, noise + (Math.abs(movementX) + Math.abs(movementY)) / 12)));
  const mic = createTimer({ frameRate: 9, onUpdate() {
    noise = Math.max(noise * 0.8, Math.min(20, (road.speed - 9) / 2));
    beat++;
    const loud = 2 + noise / 4.5;
    waves.forEach((wave, i) => (wave.style.opacity = i % 6 < loud && wrap(beat - (i % 6), 5) < 2 ? 1 : 0));
    level.style.height = `${utils.clamp(Math.round(loud * 2 + Math.random() * 3), 1, 15) * 0.6 * road.u}px`;
  } });
  on(window, 'resize', measure);
  measure();
  paint();
  const act = createTimeline({ autoplay: false }).add(lesson, { t: [0, 1], duration: 1000, ease: 'linear' });
  return { loops: [race, crawl, mic], act, reach: 1 };
}
