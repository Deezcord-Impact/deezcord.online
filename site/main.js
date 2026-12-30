import { animate, createAnimatable, createScope, createTimeline, createTimer, onScroll, spring, stagger, svg, utils } from './vendor/anime.esm.min.js';

const CRUISE = 9;
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const wrap = (value, loop) => ((value % loop) + loop) % loop;

function ride() {
  const [page, stage, jeep, front] = ['.ride', '.stage', '.jeep', '.front'].map(s => $(s));
  const [lane, hump, brake, pay] = ['.lane', '.hump', '.brake', '.fare'].map(s => $(s));
  const letters = $$('.letter');
  const cars = [front, ...$$('.bay'), $('.rear')].map(el => ({ el, wheel: $('.wheel', el), reel: $('.spin', el), rider: $('.rider', el) }));
  const strips = $$('.strip').map(el => ({ el, view: el.closest('.view'), far: el.matches('.far'), hand: el.closest('.bay')?.id }));
  const coins = $$('.coin').map(el => ({ el, box: el.parentElement, hand: el.closest('.bay')?.id }));
  const walkers = $$('.walker').map(el => ({ el, box: el.parentElement, hand: el.closest('.bay')?.id, reel: $('.frames', el) }));
  const cat = { x: 0, stride: 0, step: 4, face: 1, walking: false };
  const trip = { go: 0 };
  const road = { u: 9, pan: 0, cam: 0, drive: 0, speed: 0, twos: 0, running: false, braked: false, held: false };
  const seen = car => car.x + car.w > road.cam && car.x < road.cam + innerWidth;

  document.documentElement.classList.add('riding');
  brake.hidden = pay.hidden = false;

  function measure() {
    road.u = jeep.offsetHeight / 100;
    road.pan = jeep.offsetWidth - innerWidth;
    page.style.setProperty('--pan', `${road.pan}px`);
    const left = jeep.getBoundingClientRect().left;
    const inside = el => el.getBoundingClientRect().left - left + el.clientLeft;
    for (const car of cars) {
      car.x = car.el.offsetLeft;
      car.w = car.el.offsetWidth;
      const wheel = car.wheel.parentElement.getBoundingClientRect();
      car.axle = wheel.left - left + wheel.width / 2;
    }
    for (const strip of strips) {
      strip.at = strip.view ? inside(strip.view) : 0;
      strip.w = strip.view ? strip.view.clientWidth : Infinity;
    }
    for (const coin of [...coins, ...walkers]) {
      coin.at = inside(coin.box);
      coin.top = coin.box.getBoundingClientRect().top - jeep.getBoundingClientRect().top + coin.box.clientTop;
      coin.w = coin.box.clientWidth;
    }
  }

  function drawStreet() {
    const { u, cam, drive, twos } = road;
    for (const { el, at, w, far, hand } of strips) {
      if (at + w < cam || at > cam + innerWidth) continue;
      const loop = (far ? 288 : 576) * u;
      let x = wrap(drive * u * (far ? 0.3 : 1) - at, loop) - loop;
      if (hand === 'hyusecs') x = Math.round(x / (1.44 * u)) * 1.44 * u;
      if (hand === 'adifrandev') {
        if (road.drawn === twos) continue;
        if (!far) el.style.visibility = el.matches('.one') === (twos % 4 < 2) ? 'visible' : 'hidden';
      }
      el.style.transform = `translate3d(${x}px, 0, 0)${hand === 'aguynamedkent7' ? ` skewX(${-road.speed * 0.12}deg)` : ''}`;
    }
    road.drawn = twos;
  }

  const hop = (el, height, options = {}) => animate(el, {
    y: [{ to: -height * road.u, duration: 90, ease: 'out(2)' }, { to: 0, ease: spring({ bounce: 0.5, duration: 420 }) }],
    ...options,
  });
  const lean = degrees => animate(letters, {
    rotate: [{ to: degrees, duration: 260, ease: 'out(3)' }, { to: 0, ease: spring({ bounce: 0.62, duration: 620 }) }],
    delay: stagger(28),
  });

  function bump(i) {
    if (!seen(cars[i])) return;
    hop(cars[i].el, 0.9);
    if (cars[i].rider) hop(cars[i].rider, 1.6, { delay: 60 });
    if (i < 2) hop(letters.slice(i * 3, i * 3 + 5), 2.2, { delay: stagger(40, { start: 50 }) });
    if (cars[i].el.id === 'adifrandev') hop('.cat', 2.4, { delay: stagger(45, { start: 70, from: 'random' }) });
  }

  function drive({ deltaTime, currentTime }) {
    const dt = Math.min(deltaTime, 60) / 1000;
    const { u } = road;
    const cam = trip.go * road.pan;
    const gas = Math.min(Math.abs(cam - road.cam) / u / (dt || 1), 90);
    const want = road.braked || road.held || !road.running ? 0 : CRUISE + gas * 0.55;
    const before = road.speed;
    road.speed += (want - before) * (1 - Math.exp(-dt * (want > before ? 3 : 2.2)));
    road.cam = cam;
    road.drive += road.speed * dt;
    road.twos = Math.floor(currentTime / 83);

    jeep.style.transform = `translate3d(${-cam}px, 0, 0)`;
    lane.style.transform = `translate3d(${wrap(road.drive, 24) * u}px, 0, 0)`;
    drawStreet();

    const loop = jeep.offsetWidth / u + 30;
    const at = wrap(road.drive + loop - 14, loop);
    hump.style.transform = `translate3d(${at * u}px, 0, 0) skewX(-24deg)`;
    cars.forEach((car, i) => {
      if (seen(car)) {
        const turn = -road.drive / 7.7;
        if (car.reel) car.reel.style.transform = `translateY(${-wrap(Math.floor(turn / 0.2094), 6) * 17.64 * u}px)`;
        else if (car.el.id !== 'adifrandev' || road.inked !== road.twos) car.wheel.style.transform = `rotate(${turn}rad)`;
      }
      const x = car.axle / u + 8;
      if (road.hump < x && at >= x) bump(i);
    });
    road.hump = at;
    walk(dt);
    road.inked = road.twos;
  }

  function walk(dt) {
    const { u } = road;
    const goal = utils.clamp(road.cam + innerWidth / 2, cars[1].x + 9 * u, cars.at(-1).x + 14 * u);
    const gap = goal - cat.x;
    if (!cat.x) cat.x = goal;
    if (Math.abs(gap) > 7 * u) cat.walking = true;
    if (cat.walking) {
      const pace = utils.clamp(Math.abs(gap) * 1.9, 13 * u, 150 * u);
      cat.x += Math.sign(gap) * Math.min(Math.abs(gap), pace * dt);
      cat.face = Math.sign(gap) || cat.face;
      cat.stride += dt * (5 + pace / u / 12);
      if (Math.abs(gap) < u) cat.walking = false;
    }
    const step = cat.walking ? Math.floor(cat.stride) % 4 : 4;
    for (const { el, at, w, hand, reel } of walkers) {
      const x = cat.x - at - 8 * u;
      const here = x > -17 * u && x < w;
      el.style.visibility = here ? 'visible' : 'hidden';
      if (!here || (hand === 'adifrandev' && road.inked === road.twos)) continue;
      const cell = hand === 'hyusecs' ? 1.44 * u : 0.01;
      el.style.transform = `translate3d(${Math.round(x / cell) * cell}px, 0, 0) scaleX(${cat.face})`;
      if (reel) reel.style.transform = `translateY(${-step * 11.34 * u}px)`;
      else el.style.backgroundPositionX = `${step * 25}%`;
    }
  }

  function fare(from) {
    const hand = front.offsetLeft + 38 * road.u;
    const hops = Math.max(2, Math.round((from - hand) / (31 * road.u)));
    const pass = { t: 0 };
    let last = 0;
    return animate(pass, {
      t: hops,
      duration: hops * 340,
      ease: 'linear',
      onUpdate() {
        const { u } = road;
        const x = from + ((hand - from) * pass.t) / hops;
        const y = (48 - Math.abs(Math.sin(Math.PI * pass.t)) * 9) * u;
        for (const coin of coins) {
          const [dx, dy] = [x - coin.at, y - coin.top];
          coin.el.style.visibility = dx > -10 * u && dx < coin.w ? 'visible' : 'hidden';
          if (coin.hand === 'adifrandev' && coin.twos === road.twos) continue;
          coin.twos = road.twos;
          const cell = coin.hand === 'hyusecs' ? 1.44 * u : 0.01;
          const smear = coin.hand === 'aguynamedkent7' ? 'skewX(-14deg) scaleX(1.25)' : `rotate(${-pass.t * 70}deg)`;
          coin.el.style.transform = `translate(${Math.round(dx / cell) * cell}px, ${Math.round(dy / cell) * cell}px) ${coin.hand === 'hyusecs' ? '' : smear}`;
        }
        if (Math.floor(pass.t) > last) {
          last = Math.floor(pass.t);
          const car = cars.find(c => x >= c.x && x < c.x + c.w);
          if (car?.rider) hop(car.rider, 1.4);
        }
      },
      onComplete: () => coins.forEach(({ el }) => (el.style.visibility = 'hidden')),
    });
  }

  function leave() {
    if (road.running) return;
    road.running = true;
    hop(letters, 5, { delay: stagger(42) }).then(() => lean(7));
    animate('.puff', { scale: [0.2, 1.6], x: [0, () => utils.random(4, 12) * road.u], y: [0, () => -utils.random(1, 5) * road.u], opacity: [1, 0], delay: stagger(110), duration: 900, ease: 'out(3)' });
  }

  const hold = on => () => {
    if (road.held === on) return;
    road.held = on;
    if (road.running && !road.braked) lean(on ? -8 : 6);
  };
  for (const link of $$('.off')) {
    link.addEventListener('mouseenter', hold(true));
    link.addEventListener('focus', hold(true));
    link.addEventListener('mouseleave', hold(false));
    link.addEventListener('blur', hold(false));
  }
  brake.addEventListener('click', () => {
    road.braked = !road.braked;
    brake.setAttribute('aria-pressed', road.braked);
    lean(road.braked ? -8 : 6);
  });
  pay.addEventListener('click', () => {
    fare($('.rear').offsetLeft + 30 * road.u);
    scrollTo({ top: 0, behavior: 'smooth' });
  });
  stage.addEventListener('focusin', ({ target }) => {
    const car = target.closest('.front, .bay, .rear');
    if (!car || !target.matches(':focus-visible')) return;
    scrollTo({ top: page.offsetTop + utils.clamp(car.offsetLeft + car.offsetWidth / 2 - innerWidth / 2, 0, road.pan), behavior: 'smooth' });
  });
  for (const letter of letters) for (const type of ['pointerenter', 'pointerdown']) letter.addEventListener(type, () => hop(letter, 4));

  measure();
  addEventListener('resize', measure);
  document.fonts.ready.then(measure);

  createTimeline({
    defaults: { duration: 1000, ease: 'linear' },
    autoplay: onScroll({ target: page, enter: 'top top', leave: 'bottom bottom', sync: 0.35 }),
  })
    .add(trip, { go: 1 }, 0)
    .add('.sun', { y: ['0svh', '58svh'] }, 0)
    .add('.dusk', { opacity: [0, 0.92], ease: 'in(1.7)' }, 0)
    .add('.lamps i', { opacity: [0, 1], duration: 160 }, 560);
  createTimer({ onUpdate: drive });
  animate('.typing i', { y: [0, '-.7em', 0], duration: 900, delay: stagger(140), loop: true, loopDelay: 260, ease: 'inOut(2)' });
  createTimer({ duration: 500, onComplete: () => fare(road.cam + innerWidth).then(leave) });

  for (const [id, wake] of Object.entries({ aguynamedkent7: kent, hyusecs: hyuse, adifrandev: adrian })) {
    const bay = document.getElementById(id);
    if (!bay) continue;
    const loops = wake(bay, road, stage);
    new IntersectionObserver(([{ isIntersecting }]) => loops.forEach(loop => (isIntersecting ? loop.play() : loop.pause()))).observe(bay);
  }

  return () => {
    removeEventListener('resize', measure);
    document.documentElement.classList.remove('riding');
  };
}

function kent(bay, road, stage) {
  const paint = $('.paint', bay);
  const rub = open => animate(paint, { '--r': open ? 8.5 * road.u : 0, duration: 380, ease: 'out(4)' });
  paint.addEventListener('pointerenter', () => rub(true));
  paint.addEventListener('pointerleave', () => rub(false));
  paint.addEventListener('pointermove', ({ clientX, clientY }) => {
    const { left, top } = paint.getBoundingClientRect();
    paint.style.setProperty('--x', `${clientX - left}px`);
    paint.style.setProperty('--y', `${clientY - top}px`);
  });

  const head = createAnimatable($('.helmet', bay), { rotate: 420, ease: 'out(3)' });
  const face = createAnimatable($$('.turnable, .face, .eyes', bay), { x: 420, ease: 'out(3)' });
  stage.addEventListener('pointermove', ({ clientX }) => {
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
  view.addEventListener('pointerenter', () => visor(true));
  view.addEventListener('pointerleave', () => visor(false));

  const [arrow, metres, street] = ['.turn svg', '.turn b', '.turn span'].map(s => $(s, bay));
  const streets = ['Vamenta Boulevard', 'Corrales Avenue', 'C.M. Recto Avenue', 'Velez Street'];
  const guide = createTimer({ frameRate: 10, onUpdate() {
    const left = 230 - Math.floor((road.drive * 1.6 % 230) / 10) * 10;
    if (metres.textContent === `${left} m`) return;
    metres.textContent = `${left} m`;
    if (left < 230) return;
    const turn = Math.floor(road.drive * 1.6 / 230);
    street.textContent = streets[turn % streets.length];
    animate(arrow, { scaleX: turn % 2 ? -1 : 1, duration: 300, ease: 'out(4)' });
  } });
  return [guide, animate($('.rush', bay), { x: ['-50%', '0%'], duration: 1300, ease: 'linear', loop: true })];
}

function hyuse(bay, road, stage) {
  const [canvas, track, label, best, level] = ['canvas', '.race path', '.gen', '.best', '.level'].map(s => $(s, bay));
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
  let cars = Array.from({ length: 18 }, () => spawn(Array.from({ length: GENES }, () => 0.5 + Math.random() * 1.4)));
  let generation = 1;
  let record = 0;
  const ink = canvas.getContext('2d');

  function breed() {
    const parents = [...cars].sort((a, b) => b.at - a.at || a.time - b.time).slice(0, 4);
    record = Math.max(record, parents[0].at / N);
    best.textContent = record >= 1 ? 'clean lap' : `${Math.floor(record * 100)}% of a lap`;
    label.textContent = `gen ${String(++generation).padStart(2, '0')}`;
    cars = Array.from({ length: 18 }, (_, i) => {
      const [a, b] = [parents[i % 4], parents[utils.random(0, 3)]];
      const crash = (a.at / N) * GENES;
      return spawn(a.genes.map((gene, g) => {
        if (i < 2) return gene;
        const near = Math.abs(g - crash) < 3;
        return utils.clamp((Math.random() < 0.7 ? gene : b.genes[g]) + (Math.random() < (near ? 0.8 : 0.12) ? (Math.random() - (near ? 0.75 : 0.45)) * 0.7 : 0), 0.35, 3);
      }));
    });
  }

  const race = createTimer({ frameRate: 15, onUpdate() {
    const scale = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(canvas.clientWidth * scale)) {
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
    }
    ink.setTransform(canvas.width / 240, 0, 0, canvas.width / 240, 0, 0);
    ink.clearRect(0, 0, 240, 170);
    for (const car of cars) {
      const i = Math.floor(car.at) % N;
      if (!car.out && car.at < N) {
        const pace = car.genes[Math.floor((car.at / N) * GENES)];
        car.out = pace > grip[i];
        car.at += pace;
        car.time++;
      }
      const { x, y } = points[i];
      ink.fillStyle = car.out ? '#ffbd2e' : car === cars[0] ? '#fff' : '#27c93f';
      ink.fillRect(x - (car.out ? 1.5 : 3), y - (car.out ? 1.5 : 3), car.out ? 3 : 6, car.out ? 3 : 6);
    }
    if (cars.every(car => car.out || car.at >= N)) breed();
  } });

  let noise = 0;
  stage.addEventListener('pointermove', ({ movementX, movementY }) => (noise = Math.min(20, noise + (Math.abs(movementX) + Math.abs(movementY)) / 12)));
  const mic = createTimer({ frameRate: 9, onUpdate() {
    noise *= 0.78;
    level.textContent = '|'.repeat(Math.round(2 + noise + Math.random() * 3)).padEnd(24);
  } });
  return [race, mic, animate($$('.caret, .blink', bay), { opacity: [1, 0], duration: 1000, ease: 'steps(2)', loop: true })];
}

function adrian(bay, road, stage) {
  const heads = $$('.head', bay).map(el => ({ el, turn: createAnimatable(el, { rotate: 380, x: 380, ease: 'out(3)' }) }));
  stage.addEventListener('pointermove', ({ clientX }) => {
    for (const { el, turn } of heads) {
      const { left, width } = el.getBoundingClientRect();
      const look = utils.clamp((clientX - left - width / 2) / (24 * road.u), -1, 1);
      turn.rotate(look * 16);
      turn.x(look * 5);
    }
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

createScope({ mediaQueries: { still: '(prefers-reduced-motion: reduce), (max-height: 559px)' } }).add(({ matches }) => {
  if (!matches.still) return ride();
});
