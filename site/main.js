import { animate, createAnimatable, createScope, createTimeline, createTimer, onScroll, spring, stagger, svg, utils } from './vendor/anime.esm.min.js';

const CRUISE = 9;
const [PRINT, TEXT, INK] = ['aguynamedkent7', 'hyusecs', 'adifrandev'];
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const wrap = (value, loop) => ((value % loop) + loop) % loop;
const snap = (value, cell) => Math.round(value / cell) * cell;

function ride() {
  const off = new AbortController();
  const on = (el, type, run) => el.addEventListener(type, run, { signal: off.signal });
  const [root, page, stage, jeep, front, rear, cord, pay] = [':root', '.ride', '.stage', '.jeep', '.front', '.rear', '.cord', '.fare'].map(s => $(s));
  const cars = [front, ...$$('.bay'), rear].map(el => ({ el, id: el.id, ...Object.fromEntries(['body', 'wheel', 'rider', 'coin', 'walker', 'roof', 'view'].map(k => [k, $(`.${k}`, el)])) }));
  const world = (el, id, scope, sun) => ({
    el, id, sun, at: 0, w: Infinity, wide: false,
    strips: scope('.strip').map(strip => ({ el: strip, far: strip.matches('.far') })),
    lane: scope('.lane')[0], hump: scope('.hump')[0], letters: scope('.letter').map((letter, i) => ({ el: letter, i })),
  });
  const base = world(jeep, '', s => $$(s).filter(el => !el.closest('.world')), $('.stage > .sun'));
  const worlds = [base, ...$$('.world').filter(el => el.offsetWidth).map(el => world(el, el.closest('.bay').id, s => $$(s, el), $('.sun', el)))];
  const cat = { x: 0, stride: 0, face: 1, walking: false };
  let seats = [];
  const trip = { go: 0 };
  const road = { u: 9, vw: 0, vh: 0, pan: 0, cam: 0, drive: 0, speed: 0, twos: 0, long: 0, follow: null, chase: null, running: false, braked: false, held: false, gone: false };
  const seen = ({ x, w }) => x + w > road.cam && x < road.cam + road.vw;

  root.classList.add('riding');
  cord.hidden = pay.hidden = false;

  function measure() {
    Object.assign(road, { u: jeep.offsetHeight / 100, vw: innerWidth, vh: innerHeight, long: jeep.offsetWidth });
    road.pan = road.long - road.vw;
    road.sunX = road.vw > road.vh ? 0.87 : 0.62;
    page.style.setProperty('--pan', `${road.pan}px`);
    const left = jeep.getBoundingClientRect().left;
    for (const car of cars) {
      car.x = car.el.offsetLeft;
      car.w = car.el.offsetWidth;
      const wheel = car.wheel.parentElement.getBoundingClientRect();
      car.axle = wheel.left - left + wheel.width / 2;
      if (car.walker) {
        car.sill = car.view.getBoundingClientRect().left - left + car.view.clientLeft;
        car.glass = car.view.clientWidth;
      }
    }
    seats = cars.filter(car => car.walker).map(car => car.x + (car.id === PRINT ? 20 : car.id === TEXT ? car.w / road.u * 0.51 : 13) * road.u);
    for (const w of worlds) {
      const bay = w.id && cars.find(car => car.id === w.id);
      if (bay) [w.at, w.w] = [bay.x, bay.w];
      for (const letter of w.letters) letter.x = letter.el.offsetLeft + letter.el.parentElement.offsetLeft + (bay ? w.at : front.offsetLeft);
    }
    drawRope();
  }

  // One street, four hands: print leans with speed, text moves in whole cells, ink moves on twos.
  function drawWorlds() {
    const { u, cam, drive, twos, vw } = road;
    const bumpAt = road.hump;
    for (const w of worlds) {
      if (!w.wide && (w.at + w.w < cam || w.at > cam + vw)) continue;
      if (w.sun) w.sun.style.transform = `translate3d(${(w.id ? cam - w.at : 0) + vw * road.sunX}px, ${trip.go * road.vh * 0.58}px, 0)`;
      if (w.id === INK && w.twos === twos) continue;
      w.twos = twos;
      for (const { el, far } of w.strips) {
        const loop = (far ? 288 : 576) * u;
        let x = wrap(drive * u * (far ? 0.3 : 1) - w.at, loop) - loop * (w.id ? 2 : 1);
        if (w.id === TEXT) x = snap(x, 1.2 * u);
        // The spare ink frame waits above the page: a hidden layer would be painted again every time.
        const y = w.id === INK && !far && el.matches('.two') !== twos % 4 < 2 ? -130 * u : 0;
        el.style.transform = `translate3d(${x}px, ${y}px, 0)${w.id === PRINT ? ` skewX(${-road.speed * 0.14}deg)` : ''}`;
      }
      const lane = wrap(drive - w.at / u, 24) * u;
      const hump = bumpAt * u - w.at + (w.id ? 288 * u : 0);
      const cell = w.id === TEXT ? 1.2 * u : 0.01;
      w.lane.style.transform = `translate3d(${snap(lane, cell)}px, 0, 0)`;
      w.hump.style.transform = `translate3d(${snap(hump, cell)}px, 0, 0)${w.id === TEXT || w.id === INK ? '' : ' skewX(-24deg)'}`;
    }
  }

  const time = id => (id === TEXT ? { modifier: v => snap(v, 1.05 * road.u) } : id === INK ? { frameRate: 12 } : {});
  const hop = (el, height, id, options = {}) => animate(el, {
    y: [{ to: -height * road.u, duration: 100, ease: 'out(2)' }, { to: 0, ease: spring({ bounce: 0.55, duration: 460 }) }],
    ...time(id),
    ...options,
  });
  function letters(run, from = -Infinity, to = Infinity) {
    for (const w of worlds) for (const letter of w.letters) {
      const [a, b] = [letter.x, letter.x + letter.el.offsetWidth];
      if (b > Math.max(w.at, from) && a < Math.min(w.at + w.w, to)) run(letter.el, letter.i, w.id);
    }
  }
  const tilt = (el, degrees, id, delay) => {
    const [prop, to] = id === TEXT ? ['x', Math.sign(degrees) * 1.05 * road.u] : ['rotate', degrees];
    animate(el, {
      [prop]: [{ to, duration: 260, ease: 'out(3)' }, { to: 0, ease: spring({ bounce: 0.6, duration: 600 }) }],
      delay,
      ...time(id),
    });
  };
  const lean = degrees => {
    letters((el, i, id) => tilt(el, degrees, id, i * 28));
    cars.forEach(({ rider, id }, i) => rider && tilt(rider, degrees * 0.8, id, i * 60));
  };

  function bump(i) {
    const car = cars[i];
    if (!seen(car)) return;
    hop(car.body, 1.7, car.id);
    if (car.rider) hop(car.rider, 2.4, car.id, { delay: 70 });
    if (car.roof) hop(car.roof, 3, car.id, { delay: 110 });
    letters((el, n, id) => hop(el, 3, id, { delay: 60 + ((n * 5) % 4) * 45 }), car.x, car.x + car.w);
    if (car.id === INK) hop($$('.cat', car.el), 3, INK, { delay: stagger(45, { start: 70, from: 'random' }) });
  }

  function drive({ deltaTime, currentTime }) {
    const dt = Math.min(deltaTime, 60) / 1000;
    const { u } = road;
    const rest = trip.go * road.pan;
    let cam = rest;
    if (road.follow !== null) {
      const goal = road.chase === null ? rest : utils.clamp(road.chase - road.vw / 2, 0, road.pan);
      cam = road.follow += (goal - road.follow) * (1 - Math.exp(-dt * (road.chase === null ? 9 : 6)));
      if (road.chase === null && Math.abs(goal - cam) < 1) road.follow = null;
    }
    const gas = road.follow === null ? Math.min(Math.abs(cam - road.cam) / u / (dt || 1), 90) : 0;
    const want = road.braked || road.held || !road.running ? 0 : CRUISE + gas * 0.55;
    const before = road.speed;
    road.speed += (want - before) * (1 - Math.exp(-dt * (want > before ? 3 : 2.6)));
    road.cam = cam;
    road.drive += road.speed * dt;
    road.twos = Math.floor(currentTime / 83);

    const loop = road.long / u + 30;
    const at = wrap(road.drive + loop - 14, loop);
    cars.forEach((car, i) => {
      const x = car.axle / u + 8;
      if (road.hump < x && at >= x) bump(i);
      if (!seen(car)) return;
      const turn = -road.drive / 7.7;
      if (car.id === TEXT) car.wheel.style.backgroundPositionX = `${wrap(Math.floor(turn / 0.2094), 6) * 20}%`;
      else if (car.id !== INK || car.twos !== road.twos) car.wheel.style.transform = `rotate(${turn}rad)`;
      car.twos = road.twos;
    });
    road.hump = at;
    jeep.style.transform = `translate3d(${-cam}px, 0, 0)`;
    drawWorlds();
    walk(dt);
  }

  // One cat follows the visitor from window to window. Each window draws it again.
  function walk(dt) {
    const { u } = road;
    const middle = road.cam + road.vw / 2;
    const goal = seats.reduce((a, b) => (Math.abs(b - middle) < Math.abs(a - middle) ? b : a));
    const gap = goal - cat.x;
    if (!cat.x) cat.x = goal;
    if (Math.abs(gap) > 4 * u) cat.walking = true;
    if (cat.walking) {
      const pace = utils.clamp(Math.abs(gap) * 1.9, 13 * u, 150 * u);
      cat.x += Math.sign(gap) * Math.min(Math.abs(gap), pace * dt);
      cat.face = Math.sign(gap) || cat.face;
      cat.stride += dt * (5 + pace / u / 12);
      if (Math.abs(gap) < u) cat.walking = false;
    }
    const step = cat.walking ? Math.floor(cat.stride) % 4 : 4;
    for (const car of cars) {
      if (!car.walker) continue;
      const x = cat.x - car.sill - 8 * u;
      const here = x > -17 * u && x < car.glass;
      car.walker.style.visibility = here ? 'visible' : 'hidden';
      if (!here || (car.id === INK && car.paw === road.twos)) continue;
      car.paw = road.twos;
      car.walker.style.transform = `translate3d(${snap(x, car.id === TEXT ? 0.8 * u : 0.01)}px, 0, 0) scaleX(${cat.face})`;
      car.walker.style.backgroundPositionX = `${step * 25}%`;
    }
  }

  // The fare goes from hand to hand, from the free seat to the driver.
  function fare(from, beat) {
    const hand = front.offsetLeft + 40 * road.u;
    const hops = Math.max(2, Math.round((from - hand) / (56 * road.u)));
    const pass = { t: 0 };
    let last = 0;
    return animate(pass, {
      t: Array.from({ length: hops }, (_, i) => ({ to: i + 1, ease: 'inOut(1.4)' })),
      duration: hops * beat,
      onUpdate() {
        const { u } = road;
        const x = from + ((hand - from) * pass.t) / hops;
        const y = (50 - Math.abs(Math.sin(Math.PI * pass.t)) * 21) * u;
        road.chase = x;
        for (const { coin, id, x: at, w } of cars) {
          const dx = x - at - 5 * u;
          const here = dx > -11 * u && dx < w + u;
          coin.style.visibility = here ? 'visible' : 'hidden';
          if (!here || (id === INK && coin.twos === road.twos)) continue;
          coin.twos = road.twos;
          const cell = id === TEXT ? 1.2 * u : 0.01;
          const spin = id === TEXT ? '' : id === PRINT ? 'skewX(-14deg) scaleX(1.2)' : `rotate(${-pass.t * 200}deg)`;
          coin.style.transform = `translate(${snap(dx, cell)}px, ${snap(y, cell)}px) ${spin}`;
        }
        if (Math.floor(pass.t + 0.08) > last) {
          last = Math.floor(pass.t + 0.08);
          const car = cars.find(c => x >= c.x && x < c.x + c.w);
          if (car?.rider) hop(car.rider, 2, car.id);
        }
      },
      onComplete() {
        road.chase = null;
        for (const { coin } of cars) coin.style.visibility = 'hidden';
      },
    });
  }

  function leave() {
    if (road.running) return;
    road.running = true;
    letters((el, i, id) => hop(el, 5, id, { delay: i * 42 }));
    createTimer({ duration: 620, onComplete: () => lean(8) });
    animate('.puff', { scale: [0.2, 1.6], x: [0, () => utils.random(4, 12) * road.u], y: [0, () => -utils.random(1, 5) * road.u], opacity: [1, 0], delay: stagger(110), duration: 900, ease: 'out(3)' });
  }

  let opening;
  const skip = () => {
    if (!opening) return;
    opening.complete();
    opening = null;
  };
  function open() {
    if (scrollY > 4) return leave();
    road.follow = road.pan;
    road.chase = road.pan + road.vw / 2;
    drive({ deltaTime: 0, currentTime: 0 });
    createTimer({ duration: 350, onComplete() {
      opening = fare(rear.offsetLeft + 30 * road.u, 900);
      opening.then(() => {
        opening = null;
        leave();
      });
    } });
  }
  for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) on(window, type, skip);

  // At a stop the world of that friend spreads over the whole street.
  function spread(car, wide) {
    const w = worlds.find(({ id }) => id && id === car.id);
    if (!w) return;
    const { cam, vw, u } = road;
    w.wide = true;
    w.el.style.zIndex = 1;
    animate(w.el, {
      '--l': wide ? Math.max(0, w.at - cam) + 4 * u : 0,
      '--rr': wide ? Math.max(0, cam + vw - w.at - w.w) + 4 * u : 0,
      duration: wide ? 640 : 420,
      ease: wide ? 'inOut(3)' : 'out(3)',
      onComplete() {
        w.wide = wide;
        if (!wide) w.el.style.zIndex = '';
      },
    });
  }
  const hold = (car, stop) => () => {
    if (road.held === stop || road.gone) return;
    road.held = stop;
    root.classList.toggle('braked', road.braked || stop);
    if (road.running && !road.braked) lean(stop ? -9 : 7);
    spread(car, stop);
  };
  const moving = [...cars.map(car => car.body), ...$$('.cargo, .shadow')];
  for (const car of cars) for (const link of $$('.off', car.el)) {
    for (const type of ['mouseenter', 'focus']) on(link, type, hold(car, true));
    for (const type of ['mouseleave', 'blur']) on(link, type, hold(car, false));
    if (car.id) on(link, 'click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || road.gone) return;
      road.gone = true;
      animate(moving, {
        x: [{ to: -2 * road.vw - 60 * road.u, duration: 1500, ease: 'in(2.4)' }, { to: 0, delay: 3000, duration: 900, ease: 'out(3)' }],
        onComplete() {
          road.gone = false;
          hold(car, false)();
        },
      });
    });
  }
  on(window, 'pageshow', ({ persisted }) => persisted && location.reload());

  // The cord runs over the whole roof. Pluck it with the pointer, pull it to stop.
  const [ropes, tag, word] = [$$('path', cord), $('span', cord), $('b', cord)];
  const rope = { x: innerWidth * 0.8, y: 0 };
  function drawRope() {
    const [w, top] = [road.vw || innerWidth, 7];
    const y = top + 10 + rope.y * 2;
    for (const path of ropes) path.setAttribute('d', `M-8 ${top}Q${rope.x} ${y} ${w + 8} ${top}`);
    tag.style.transform = `translate3d(0, ${rope.y * 0.8}px, 0)`;
  }
  const pluck = (depth, x) => {
    rope.x = utils.clamp(x, road.vw * 0.1, road.vw * 0.9);
    animate(rope, { y: [{ to: depth, duration: 90, ease: 'out(2)' }, { to: 0, ease: spring({ bounce: 0.82, duration: 700 }) }], onUpdate: drawRope });
  };
  on(cord, 'pointerenter', ({ clientX }) => pluck(5, clientX));
  on(cord, 'click', ({ clientX }) => {
    pluck(20, clientX || road.vw * 0.9);
    road.braked = !road.braked;
    root.classList.toggle('braked', road.braked);
    word.textContent = road.braked ? 'go' : 'stop';
    lean(road.braked ? -9 : 7);
  });

  on(pay, 'click', () => {
    road.follow = road.cam;
    road.chase = road.cam + road.vw / 2;
    scrollTo(0, 0);
    opening = fare(rear.offsetLeft + 30 * road.u, 800);
    $('a', front).focus({ preventScroll: true });
  });
  on(stage, 'focusin', ({ target }) => {
    const car = target.closest('.front, .bay, .rear');
    if (!car || !target.matches(':focus-visible')) return;
    scrollTo({ top: page.offsetTop + utils.clamp(car.offsetLeft + car.offsetWidth / 2 - innerWidth / 2, 0, road.pan), behavior: 'smooth' });
  });
  letters((el, i, id) => ['pointerenter', 'pointerdown'].forEach(type => on(el, type, () => letters((copy, n, hand) => n === i && hop(copy, 4, hand)))));

  measure();
  on(window, 'resize', measure);
  document.fonts.ready.then(measure);

  createTimeline({
    defaults: { duration: 1000, ease: 'linear' },
    autoplay: onScroll({ target: page, enter: 'top top', leave: 'bottom bottom', sync: 0.35 }),
  })
    .add(trip, { go: 1 }, 0)
    .add('.dusk', { opacity: [0, 0.86], ease: 'in(1.7)' }, 0)
    .add('.lit', { opacity: [0, 1], duration: 240 }, 560)
    .add('.lamps i', { opacity: [0, 1], duration: 160 }, 560);
  open();
  createTimer({ onUpdate: drive });
  animate('.typing i', { y: [0, '-.7em', 0], duration: 900, delay: stagger(140), loop: true, loopDelay: 260, ease: 'inOut(2)' });

  const watch = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) for (const loop of cars.find(car => car.el === target).loops) loop[isIntersecting ? 'play' : 'pause']();
  });
  for (const [id, wake] of [[PRINT, kent], [TEXT, hyuse], [INK, adrian]]) {
    const car = cars.find(c => c.id === id);
    if (!car) continue;
    car.loops = wake(car.el, road, on, stage);
    watch.observe(car.el);
  }

  return () => {
    off.abort();
    watch.disconnect();
    root.classList.remove('riding', 'braked');
    cord.hidden = pay.hidden = true;
  };
}

function kent(bay, road, on, stage) {
  const paint = $('.paint', bay);
  const rub = open => animate(paint, { '--r': open ? 9 * road.u : 0, duration: 380, ease: 'out(4)' });
  on(paint, 'pointerenter', () => rub(true));
  on(paint, 'pointerleave', () => rub(false));
  on(paint, 'pointermove', ({ clientX, clientY }) => {
    const { left, top } = paint.getBoundingClientRect();
    paint.style.setProperty('--x', `${clientX - left}px`);
    paint.style.setProperty('--y', `${clientY - top}px`);
  });

  const head = createAnimatable($('.helmet', bay), { rotate: 420, ease: 'out(3)' });
  const face = createAnimatable($$('.turnable, .face, .eyes', bay), { x: 420, ease: 'out(3)' });
  on(stage, 'pointermove', ({ clientX }) => {
    const { left, width } = bay.getBoundingClientRect();
    const look = utils.clamp((clientX - left - width * 0.72) / innerWidth, -1, 1);
    head.rotate(look * 9);
    face.x(look * 30);
  });

  const visor = open => {
    animate($('.visor', bay), { y: open ? -66 : 0, scaleY: open ? 0.66 : 1, ease: spring({ bounce: 0.35, duration: 380 }) });
    animate($('.human', bay), { opacity: open ? 1 : 0, y: open ? 0 : '.6em', duration: 260, ease: 'out(3)' });
  };
  const view = $('.window', bay);
  on(view, 'pointerenter', () => visor(true));
  on(view, 'pointerleave', () => visor(false));

  const [arrow, metres] = ['.turn svg', '.turn b'].map(s => $(s, bay));
  const guide = createTimer({ frameRate: 10, onUpdate() {
    const left = 230 - Math.floor((road.drive * 1.6 % 230) / 10) * 10;
    if (metres.textContent === `${left} m`) return;
    metres.textContent = `${left} m`;
    if (left === 230) animate(arrow, { scaleX: Math.floor(road.drive * 1.6 / 230) % 2 ? -1 : 1, duration: 300, ease: 'out(4)' });
  } });
  return [guide, animate($('.rush', bay), { x: ['-50%', '0%'], duration: 1300, ease: 'linear', loop: true })];
}

function sharp(canvas, pen, w, h) {
  const scale = Math.min(devicePixelRatio, 2);
  const [width, height] = [canvas.clientWidth * scale, canvas.clientHeight * scale].map(Math.round);
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  pen.setTransform(width / w, 0, 0, height / h, 0, 0);
  pen.clearRect(0, 0, w, h);
}

function hyuse(bay, road, on, stage) {
  const [canvas, track, label, best, level] = ['.race canvas', '.race path', '.gen', '.best', '.level'].map(s => $(s, bay));
  const N = 160;
  const length = track.getTotalLength();
  const points = Array.from({ length: N }, (_, i) => track.getPointAtLength((i / N) * length));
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
  return [race, crawl, mic, animate($$('.caret', bay), { opacity: [1, 0], duration: 1000, ease: 'steps(2)', loop: true })];
}

function adrian(bay, road, on, stage) {
  const heads = $$('.head', bay).map(el => ({ el, turn: createAnimatable(el, { rotate: 380, x: 380, ease: 'out(3)' }) }));
  const look = createAnimatable($('.look', bay), { x: 300, ease: 'out(3)' });
  on(stage, 'pointermove', ({ clientX }) => {
    for (const { el, turn } of heads) {
      const { left, width } = el.getBoundingClientRect();
      const side = utils.clamp((clientX - left - width / 2) / (24 * road.u), -1, 1);
      turn.rotate(side * 16);
      turn.x(side * 5);
    }
    const { left, width } = bay.getBoundingClientRect();
    look.x(utils.clamp((clientX - left - width / 2) / (24 * road.u), -1, 1) * 9);
  });
  const tails = animate($$('.tail', bay), { rotate: [-5, 9], duration: 1100, delay: stagger(170), alternate: true, loop: true, ease: 'inOut(2)', frameRate: 12 });

  const [edges, pulses, sprouts] = ['.edges path', '.pulses circle', '.sprouts g g'].map(s => $$(s, bay));
  const flow = createTimeline({ loop: true, defaults: { duration: 900, ease: 'inOut(2)' } });
  const along = (pulse, edge, at, duration = 900) => flow.add(pulse, { ...svg.createMotionPath(edges[edge]), duration }, at);
  const grow = (i, at) => flow.add(sprouts[i], { scale: [1, 1.4, 1], duration: 700, ease: 'out(3)' }, at);
  along(pulses[0], 0, 0);
  along(pulses[0], 3, 900);
  along(pulses[0], 5, 1800);
  along(pulses[1], 1, 200);
  along(pulses[1], 4, 1100, 1900);
  along(pulses[2], 1, 700);
  along(pulses[2], 6, 1600, 1300);
  grow(0, 850);
  grow(1, 1750);
  grow(2, 2650);
  return [tails, flow];
}

document.documentElement.classList.remove('opening');
createScope({ mediaQueries: { still: '(prefers-reduced-motion: reduce), (max-height: 559px)' } }).add(({ matches }) => {
  if (!matches.still) return ride();
});
