import { animate, createTimeline, createTimer, utils } from '../vendor/anime.esm.min.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const wrap = (value, loop) => ((value % loop) + loop) % loop;

function sharp(canvas, pen, w, h) {
  const scale = Math.min(devicePixelRatio, 2);
  const [width, height] = [canvas.clientWidth * scale, canvas.clientHeight * scale].map(Math.round);
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  pen.setTransform(width / w, 0, 0, height / h, 0, 0);
  pen.clearRect(0, 0, w, h);
}

export default function hyuse(bay, road, on, stage) {
  const [canvas, track, label, best, level] = ['.race canvas', '.race polygon', '.gen', '.best', '.level'].map(s => $(s, bay));
  const points = [...track.points];
  const N = points.length;
  const bend = points.map((p, i) => {
    const [a, b] = [points[wrap(i - 3, N)], points[(i + 3) % N]];
    const turn = Math.atan2(b.y - p.y, b.x - p.x) - Math.atan2(p.y - a.y, p.x - a.x);
    return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
  });
  const grip = bend.map(b => Math.min(3.2, 0.62 / (b + 0.06)));
  const GENES = 32;
  const spawn = genes => ({ genes, at: 0, time: 0, out: false });
  const start = () => Array.from({ length: 18 }, () => spawn(Array.from({ length: GENES }, () => 0.5 + Math.random() * 1.4)));
  let cars = start();
  let generation = 1;
  const pen = canvas.getContext('2d');

  // The two best cars drive again. The others get a mix of their speeds, and slow down where the parent crashed.
  function breed() {
    const parents = cars.sort((a, b) => b.at - a.at || a.time - b.time).slice(0, 4);
    const lap = Math.min(1, parents[0].at / N);
    best.textContent = lap === 1 ? 'clean lap' : `${Math.floor(lap * 100)}% of a lap`;
    label.textContent = `gen ${String(++generation).padStart(2, '0')}`;
    if (generation > 40) return [cars, generation] = [start(), 1];
    cars = Array.from({ length: 18 }, (_, i) => {
      const [a, b] = [parents[i % 4], parents[utils.random(0, 3)]];
      const crash = (a.at / N) * GENES;
      if (i < 2) return spawn(a.genes);
      return spawn(a.genes.map((gene, g) => {
        if (Math.abs(g - crash) < 3) return Math.max(0.35, gene * (1 - Math.random() * 0.6));
        return Math.random() < 0.8 ? gene : b.genes[g];
      }));
    });
  }

  const race = createTimer({ frameRate: 20, onUpdate() {
    sharp(canvas, pen, 240, 170);
    for (const car of cars) {
      for (let step = 0; step < 3 && !car.out && car.at < N; step++) {
        const pace = car.genes[Math.floor((car.at / N) * GENES)];
        car.out = pace > grip[Math.floor(car.at)];
        car.at += pace;
        car.time++;
      }
      const { x, y } = points[Math.floor(car.at) % N];
      const size = car.out ? 5 : 9;
      pen.fillStyle = car.out ? '#ffbd2e' : car === cars[0] ? '#fff' : '#27c93f';
      pen.fillRect(x - size / 2, y - size / 2, size, size);
    }
    if (cars.every(car => car.out || car.at >= N)) breed();
  } });

  // The snake from the README: it eats the contribution graph, one square at a time.
  const graph = $('.snake', bay);
  const brush = graph.getContext('2d');
  const greens = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'];
  let cols = 0;
  let field = [];
  let body = [];
  const grow = () => (field = Array.from({ length: cols * 7 }, () => Math.max(0, utils.random(-2, 4))));
  const crawl = createTimer({ frameRate: 9, onUpdate() {
    const cell = graph.clientHeight / 7;
    if (cols !== Math.round(graph.clientWidth / cell / 1.143)) {
      cols = Math.round(graph.clientWidth / cell / 1.143);
      body = [[0, 0]];
      grow();
    }
    sharp(graph, brush, cols * 24, 147);
    brush.fillStyle = '#0c0c0c';
    brush.fillRect(0, 0, cols * 24, 147);
    const [x, y] = body[0];
    const food = field.flatMap((v, i) => (v ? [[i % cols, Math.floor(i / cols)]] : []));
    if (food.length < 8) grow();
    const [fx, fy] = food.reduce((a, b) => (Math.abs(b[0] - x) + Math.abs(b[1] - y) < Math.abs(a[0] - x) + Math.abs(a[1] - y) ? b : a), food[0] ?? [0, 0]);
    body.unshift(fx !== x ? [x + Math.sign(fx - x), y] : [x, y + Math.sign(fy - y)]);
    body.length = Math.min(body.length, 7);
    field[body[0][1] * cols + body[0][0]] = 0;
    field.forEach((v, i) => {
      brush.fillStyle = greens[v];
      brush.fillRect((i % cols) * 24 + 2, Math.floor(i / cols) * 21 + 1, 19, 18);
    });
    body.forEach(([a, b], i) => {
      brush.fillStyle = i ? '#ffbd2e' : '#fff';
      brush.fillRect(a * 24 + 2, b * 21 + 1, 19, 18);
    });
  } });

  let noise = 0;
  on(stage, 'pointermove', ({ movementX, movementY }) => (noise = Math.min(20, noise + (Math.abs(movementX) + Math.abs(movementY)) / 12)));
  const mic = createTimer({ frameRate: 9, onUpdate() {
    noise *= 0.78;
    level.textContent = '|'.repeat(Math.round(2 + noise + Math.random() * 3)).padEnd(24);
  } });
  const act = createTimeline({ autoplay: false, defaults: { duration: 1000, ease: 'inOut(2)' } });
  return { loops: [race, crawl, mic, animate($$('.caret', bay), { opacity: [1, 0], duration: 1000, ease: 'steps(2)', loop: true })], act };
}
