import { animate, createTimeline, createTimer, onScroll, spring, stagger, utils, waapi } from './vendor/anime.esm.min.js';

const CRUISE = 9;
const LIFT = 0.1;
const [PRINT, CLOTH, INK] = ['aguynamedkent7', 'hyusecs', 'adifrandev'];
const STITCH = 0.75;
const HOLE = 0.64;
const PAGE = 0.55;
const LEAF = 83;
const PORCH = [0.427, 0.344, 0.045];
const nearer = depth => HOLE ** -depth;
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const parts = ['.body', '.tail', '.roof', '.axle', '.window', '.panel', '.pal'].map(s => $(`.rear ${s}`));
const springs = CSS.supports('animation-timing-function', 'linear(0, 1)');
const wrap = (value, loop) => ((value % loop) + loop) % loop;
const snap = (value, cell) => Math.round(value / cell) * cell;
const wakes = Object.fromEntries(await Promise.all($$('link[rel=modulepreload]').map(async ({ href }) => [
  href.match(/([^/]+)\.js$/)[1],
  await import(href).then(friend => friend.default, () => null),
])));

async function ride() {
  const on = (el, type, run) => el.addEventListener(type, run);
  const [root, page, stage, jeep, front, rear, cord, pay, note, dusk] = [':root', '.ride', '.stage', '.jeep', '.front', '.rear', '.cord', '.fare', '.note', '.jeep > .dusk'].map(s => $(s));
  const cars = [front, ...$$('.bay'), rear].map(el => ({ el, id: el.id, take: 0, ...Object.fromEntries(['body', 'wheel', 'rider', 'coin', 'walker', 'roof', 'view'].map(k => [k, $(`.${k}`, el)])) }));
  cars[0].loops = [waapi.animate('.typing i', { transform: ['translateY(0)', 'translateY(-.7em)', 'translateY(0)', 'translateY(0)'], duration: 1400, delay: stagger(140), loop: true, ease: 'ease-in-out' })];
  root.classList.add('riding');
  cord.hidden = pay.hidden = false;

  const world = (el, id, scope, sun) => ({
    el, id, sun, panes: id && [...$$('.pane', el), $('.scene', el)], edges: $$('.edge', el), at: 0, w: Infinity, l: 0, r: 0, flood: 0, paint: 0, a: -Infinity, b: Infinity, up: null,
    strips: scope('.strip').filter(strip => strip.offsetWidth).map(strip => ({ el: strip, far: strip.matches('.far') })),
    dusk: scope('.dusk')[0], lane: scope('.lane')[0], hump: scope('.hump')[0], letters: scope('.letter').map((letter, i) => ({ el: letter, i })),
  });
  const base = world(jeep, '', s => $$(s).filter(el => !el.closest('.world')), $('.stage > .sun'));
  const streets = cars.filter(car => car.id && $('.world', car.el).offsetWidth).map((car) => {
    const el = $('.world', car.el);
    return (car.world = world(el, car.id, s => $$(s, el), $('.sun', el)));
  });
  const worlds = [base, ...streets];
  const free = cars.at(-1);
  const cat = { x: 0, stride: 0, face: 1, walking: false };
  // The inside: one deck for each friend, from the back door to the driver. The friends sit left, right, left.
  const [track, inside, room, fee] = ['.track', '.inside', '.room', '.room > .coin'].map(s => $(s));
  const make = (name, ...children) => {
    const el = document.createElement('div');
    el.className = name;
    el.append(...children);
    return el;
  };
  const deck = (el, depth, car = {}, who) => ({ el, depth, id: car.id, car, who, hull: $('.hull', el), street: $('.windows, .ahead', el) });
  const riders = cars.slice(1, -1).reverse();
  const decks = [deck($('.back'), -1, free, $('.mine')), ...riders.map((car, i) => {
    car.look = car.el.matches('.unpainted') ? 'unpainted' : car.id;
    const part = make(`deck part ${car.look}`, ...['windows', 'hull'].map(name => make(name)));
    $('.part.toy').before(part);
    car.side = (riders.length - i) % 2 ? -1 : 1;
    const who = make(`who ${car.look} ${car.side < 0 ? 'left' : 'right'}`, car.look === 'unpainted' ? $('.rider', car.el).cloneNode(true) : document.createElement('i'));
    who.style.zIndex = 99 - i;
    room.append(who);
    return deck(part, i, car, who);
  }), deck($('.part.toy'), riders.length, cars[0]), deck($('.cabin'), riders.length + 1, cars[0], $('.boss'))];
  // edges = half of the view that is free of this layer, in parts of a deck. The next deck has no lower corners, so it covers a wide view or a tall one.
  const cabin = decks.at(-1);
  const layers = decks.flatMap(d => [Object.assign(d, { edges: [[0.286, 0.132], [0.149, 0.262]] }), ...(d.who ? [{ el: d.who, depth: d.depth, edges: [d.depth < 0 ? [1, 0.22] : [0.134, 1]] }] : [])]);
  const past = (...edges) => Math.min(...edges.map(([x, y]) => Math.max(road.vw / x, road.vh / y))) / road.b / 2;
  // The windshield is a book: the same street again, with one page and one gate for each of us.
  const sign = (el, name) => {
    el.textContent = name;
    el.style.setProperty('--chars', name.length);
  };
  const book = cars.map((car) => {
    const name = document.createElement('p');
    sign(name, car === free ? 'Ikaw' : car.id || 'Deezcord');
    const el = make(`page ${car === free ? 'mine' : car.look ?? 'toy'}`, name);
    $('.shield').append(el);
    return { el };
  });
  const REACH = { [PRINT]: [0.17, 0.122], [CLOTH]: [0.167, 0.139], [INK]: [0.144, -0.085] };
  const hands = [[0.15, 0.25, -1], ...riders.map((car, i) => {
    const [x, y] = REACH[car.id] ?? [0.15, 0.1];
    return [car.side * x, y, i];
  }), [0.018, 0.12, riders.length + 1]];
  let seats = [];
  const trip = { x: 0, far: 1, turn: 0, deep: -1.5, fare: -1.5 };
  let tour;
  const road = { u: 9, vw: 0, vh: 0, pan: 0, cam: 0, view: 0, wide: 0, far: 1, drive: 0, speed: 0, twos: 0, long: 0, last: 0, follow: null, chase: null, sign: 1, running: false, braked: false, held: false, gone: false, lift: LIFT, lost: 0, fly: false, home: false };
  const seen = ({ x, w }) => x + w > road.cam && x < road.cam + road.view;
  const across = value => utils.clamp(value - road.vw / 2, 0, road.pan);
  // The wide view: the left and the right edge of the picture, with this place in the middle.
  const away = (middle) => {
    const left = utils.clamp(middle - road.wide / 2, 0, road.long - road.wide);
    return [left, left + road.wide];
  };
  // The last picture shows the whole jeep if it is not too long. A street is never wider than the picture, because a sky costs much memory.
  const widest = all => Math.max(road.vw, Math.min(road.long, all && road.vw > road.vh ? 410 * road.u : Math.min(2.2 * road.vw, 240 * road.u)));
  function widen() {
    Object.assign(road, { wide: widest(road.fly), lift: road.fly ? 2 * LIFT : LIFT });
    page.style.setProperty('--wide', `${road.wide}px`);
    for (const w of worlds) w.a = w.b = NaN;
  }

  function measure() {
    Object.assign(road, { u: jeep.offsetHeight / 100, vw: root.clientWidth, vh: innerHeight, long: jeep.offsetWidth });
    road.b = 1.3664 * Math.min(road.vw, road.vh);
    road.pan = road.long - road.vw;
    widen();
    [road.sunX, road.sunSize] = road.vw > road.vh ? [0.84, 1] : [0.62, 1.8];
    const { left, width } = jeep.getBoundingClientRect();
    const zoom = width / road.long;
    for (const car of cars) {
      car.x = car.el.offsetLeft;
      car.w = car.el.offsetWidth;
      const wheel = car.wheel.parentElement.getBoundingClientRect();
      car.axle = (wheel.left - left + wheel.width / 2) / zoom;
      if (car.walker) {
        car.sill = (car.view.getBoundingClientRect().left - left) / zoom + car.view.clientLeft;
        car.glass = car.view.clientWidth;
        car.seat = car.walker.offsetLeft;
      }
    }
    seats = cars.filter(car => car.walker).map(car => car.sill + car.seat + 8 * road.u);
    for (const w of worlds) {
      const bay = w.id && cars.find(car => car.id === w.id);
      if (bay) [w.at, w.w, w.top] = [bay.x, w.el.offsetWidth, w.sun.offsetTop];
      for (const letter of w.letters) {
        letter.x = letter.el.offsetLeft + letter.el.parentElement.offsetLeft + (bay ? w.at : cars[0].x);
        letter.w = letter.el.offsetWidth;
      }
    }
    plan();
    drawRope();
    layBelts();
  }

  // The scroll moves the camera to the driver, from friend to friend, and away again. At each stop, the street of that friend fills the screen.
  function plan() {
    tour?.revert();
    tour = createTimeline({ defaults: { ease: 'linear' }, autoplay: onScroll({ target: page, enter: 'top top', leave: 'bottom bottom', sync: 0.35 }) });
    const { vh } = road;
    let [at, x] = [0.9 * vh, 0];
    tour.add(trip, { far: [1, 0], duration: 0.8 * vh, ease: 'inOut(2)' }, 0);
    cars[0].stand = 0.85 * vh;
    const go = (to) => {
      const duration = Math.max(to - x, 0.45 * vh);
      tour.add(trip, { x: to, duration, ease: 'inOut(1.4)' }, at);
      [at, x] = [at + duration, to];
    };
    for (const car of cars.slice(1)) {
      go(across(car.x + car.w / 2));
      car.stand = at;
      if (car === free) {
        tour.add(free.world, { flood: [0, 1], duration: 0.45 * vh, ease: 'inOut(2)' }, at - 0.4 * vh);
        at += 0.2 * vh;
      }
      if (!car.world || car === free) continue;
      tour.add(car.world, { flood: [0, 1], duration: 0.4 * vh, ease: 'inOut(2)' }, at - 0.15 * vh);
      car.stand += 0.4 * vh;
      tour.add(car, { play: [0, 1], duration: 0.8 * vh }, at)
        .add(car.world, { flood: 0, duration: 0.4 * vh, ease: 'inOut(2)' }, at + 0.7 * vh);
      at += 0.85 * vh;
    }
    go(road.pan);
    road.tail = at;
    const long = Math.min(0.62 * (riders.length + 2), 5) * vh;
    const way = [-1.5, riders.length + 0.5];
    tour.add(trip, { turn: [0, 1], duration: 0.8 * vh, ease: 'inOut(2)' }, at)
      .add(trip, { deep: way, fare: way, duration: long, ease: 'inOut(1.3)' }, at + 0.7 * vh);
    at += 0.7 * vh + long;
    // The fare stays with the driver. The camera leaves through the windshield and flies through the gates, until the smallest gate is larger than the screen.
    const size = 1.05 * Math.max(road.vw / PORCH[0], vh / PORCH[1]) / road.b / PAGE ** Math.min(book.length - 1.2, 2.75);
    const right = Math.min(road.long, Math.max(widest(true), free.x + free.w + 8 * road.u));
    tour.add(trip, { x: right - (widest(true) + road.vw) / 2, far: 1, duration: 1 }, at)
      .add(free.world, { flood: 0, duration: 1 }, at)
      .add(trip, { deep: cabin.depth - Math.log(size) / Math.log(HOLE), duration: 2.4 * vh, ease: 'in(1.3)' }, at + 0.4 * vh);
    road.end = at += 3.1 * vh;
    page.style.height = `calc(100svh + ${at}px)`;
  }

  // The street of a friend stands between two posts. 0 = there, 1 = it fills the screen, -1 = it is closed.
  // Two panes cut it, one on each side. They only move, so the browser does not paint the street again.
  function border(w) {
    const { cam, view, u } = road;
    const [l, r] = [w.l, w.r].map(side => (w.flood ? Math.max(side, w.flood) : side));
    const up = (l > 0 || r > 0) && w.paint < 1;
    if (up !== w.up) {
      w.up = up;
      w.el.style.zIndex = up ? 1 + Math.max(...streets.map(street => +street.el.style.zIndex)) : '';
      w.sun.style.visibility = up ? 'visible' : '';
    }
    const start = cam - 4 * u - w.at;
    const open = Math.min(start, 0) * Math.max(l, 0);
    const end = open + (w.w + 0.5 + (r > 0 ? Math.max(cam + view + 4 * u - w.at - w.w, 0) : w.w) * r - open) * (1 - w.paint);
    const wide = road.wide + 10 * u;
    const a = end - open > wide ? Math.max(open, Math.min(start, end)) : open;
    const b = Math.min(end, a + wide);
    // A street near the view is ready before the camera comes. At the free seat the inside needs that memory.
    const spare = road.boarding ? 0 : 2 * view;
    const hidden = b - a < 1 || w.at + b < cam - spare || w.at + a > cam + view + spare;
    if (hidden !== w.hidden) w.el.style.visibility = (w.hidden = hidden) ? 'hidden' : '';
    if (a === w.a && b === w.b) return;
    [w.a, w.b] = [a, b];
    [a, b - wide - a, wide - b].forEach((x, i) => (w.panes[i].style.transform = `translate3d(${x}px, 0, 0)`));
    [a - 3.6 * u, b].forEach((x, i) => (w.edges[i].style.transform = `translate3d(${x}px, 0, 0)`));
  }

  // The road runs on the graphics thread, so it stays smooth when the page is busy. 1 s of a belt is 1 u of road.
  // The page sets the belts again only when they are more than a pixel away from the real place.
  let belts = [];
  const night = { idle: true };
  const doze = (owner, idle) => {
    if (idle !== owner.idle) [owner.idle, road.sync] = [idle, true];
    return idle;
  };
  function layBelts() {
    const { u, long } = road;
    for (const { run } of belts) run.revert();
    belts = [];
    const belt = (owner, el, loop, { pace = 1, lead = 0, keys }) => {
      const ease = owner.id === CLOTH ? `steps(${Math.round(loop / STITCH)})` : 'linear';
      const run = waapi.animate(el, { transform: keys(0), duration: (loop / pace) * 1000, ease, loop: true, autoplay: false });
      belts.push({ owner, run, way: run.animations[0], lead: lead / pace, keys });
    };
    const move = (from, to, end = '') => [`translateX(${from * u}px)${end}`, `translateX(${to * u}px)${end}`];
    for (const w of worlds) {
      if (w.id === INK) continue;
      const at = w.at / u;
      for (const { el, far } of w.strips) {
        const [loop, back] = [far ? 288 : 576, w.id ? 2 : 1];
        const keys = speed => move(-back * loop, (1 - back) * loop, w.id === PRINT ? ` skewX(${-speed * 0.14}deg)` : '');
        belt(el.matches('.lit') ? night : w, el, loop, { pace: far ? 0.3 : 1, lead: wrap(-at, loop), keys });
      }
      belt(w, w.lane, 24, { lead: wrap(-at, 24), keys: () => move(0, 24) });
      const [loop, from] = [long / u + 30, w.id ? 288 - at : 0];
      belt(w, w.hump, loop, { lead: loop - 14, keys: () => move(from, from + loop, w.id === CLOTH ? '' : ' skewX(-24deg)') });
    }
    const all = book.length;
    const size = d => (d.depth < 0 ? (Math.max(road.vw, road.vh * 1.1) / road.b) * nearer(1) : d === cabin ? PAGE ** Math.min(all - 1.2, 2.8) : 1);
    for (const d of decks) belt(d, d.street, 62, { keys: () => Array.from({ length: 9 }, (_, i) => `scale(${size(d) * nearer(i / 8)})`) });
    book.forEach(({ el }, i) => belt(cabin, el, LEAF * all, { lead: LEAF * (all - 1 - i), keys: () => Array.from({ length: 8 * all + 1 }, (_, k) => `scale(${k && PAGE ** (all - 1.2 - k / 8)})`) }));
    for (const car of cars) if (car.id !== INK) belt(car, car.wheel, 48.38, { keys: () => ['rotate(0deg)', 'rotate(-360deg)'] });
    road.sync = true;
  }
  function roll(now) {
    const { drive, speed } = road;
    for (const { owner, way, lead, keys } of belts) {
      const still = speed < 0.05;
      if ((owner.idle || still) && way.playState === 'running') way.pause();
      if (owner.idle) continue;
      const place = (drive + lead - (owner === cabin ? road.lost : 0)) * 1000;
      if (owner.id === PRINT && owner.strips) way.effect.setKeyframes({ transform: keys(speed) });
      if (still) way.currentTime = place;
      else Object.assign(way, { playbackRate: speed, startTime: now - place / speed });
    }
    Object.assign(road, { sync: false, mark: { now, drive, speed } });
  }

  // One street, four hands: print leans with speed, cloth moves in whole stitches, ink moves on twos.
  const grid = (w, value) => (w.id === CLOTH ? snap(value, STITCH * road.u) : value);
  function drawWorlds() {
    const { u, cam, view, drive, twos, vw, vh } = road;
    const late = Math.min(1, road.last / free.stand);
    const zoom = vw / view;
    streets.forEach(border);
    const cover = streets.filter(w => w.at + w.a <= cam && w.at + w.b >= cam + view).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0];
    // The perspective of the turn makes the browser draw also what this street hides, and a big screen has no memory for that.
    const top = road.turn ? cover : undefined;
    if (top !== road.top) {
      root.classList.toggle('covered', !!top);
      for (const w of streets) w.el.classList.toggle('top', w === top);
      road.top = top;
    }
    for (const w of worlds) {
      if (doze(w, road.aboard || (cover && w !== cover) || w.at + w.b < cam || w.at + w.a > cam + view)) continue;
      const sink = late * vh * 0.58;
      const size = utils.lerp(1, road.sunSize * zoom, road.far);
      const x = utils.lerp(vw * road.sunX, (Math.max(w.at, 0) + (w.id ? w.w : 56 * u) / 2 - cam) * zoom - 11 * u * size, road.far);
      // On a very wide screen the jeep is taller, so the suns go up to make room.
      const y = sink - (road.dark || (w.id && w.up) ? 0 : Math.sin(Math.PI * road.far) * 60 * u) - Math.max(0, zoom - 0.64) * 40 * u * road.far;
      w.sun.style.transform = w.id
        ? `translate3d(${grid(w, cam - w.at + x / zoom)}px, ${grid(w, (w.top + y - (1 - zoom) * (100 * u - road.lift * vh)) / zoom - w.top)}px, 0) scale(${size / zoom})`
        : `translate3d(${x}px, ${y}px, 0) scale(${size})`;
      if (w.late !== late) w.dusk.style.opacity = 0.86 * (w.late = late) ** 1.7;
      if (w.id !== INK || w.twos === twos) continue;
      w.twos = twos;
      for (const { el, far } of w.strips) {
        const loop = (far ? 288 : 576) * u;
        const x = wrap(drive * u * (far ? 0.3 : 1) - w.at, loop) - loop * 2;
        // The spare ink frame waits above the page: a hidden layer would be painted again every time.
        const y = !far && el.matches('.two') !== (!road.boarding && twos % 4 < 2) ? -400 * u : 0;
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
      w.lane.style.transform = `translate3d(${wrap(drive - w.at / u, 24) * u}px, 0, 0)`;
      w.hump.style.transform = `translate3d(${(road.hump + 288) * u - w.at}px, 0, 0)`;
    }
  }

  // Each kick goes out fast and comes back on a spring. Cloth moves in whole stitches, ink moves on twos.
  // The graphics thread plays it. Hop, tilt and drive away use 3 different properties, so they add up.
  const kick = (rise, power, bounce, duration) => {
    const back = spring({ bounce, duration });
    const length = rise + back.settlingDuration;
    const top = rise / length;
    const at = t => (t < top ? 1 - (1 - t / top) ** power : 1 - back.ease((t - top) / (1 - top)));
    const eases = {};
    return (el, id, cells, frames, delay = 0) => springs && waapi.animate(el, {
      ...frames, delay, duration: length,
      ease: eases[id === CLOTH ? cells : id] ??= waapi.convertEase(
        id === CLOTH ? t => Math.round(at(t) * cells) / cells || 0 : id === INK ? t => at((Math.floor((t * length) / 83) * 83) / length) : at
      ),
    });
  };
  const [HOP, TILT, NOD] = [kick(100, 2, 0.55, 460), kick(260, 3, 0.6, 600), kick(260, 3, 0.55, 700)];
  const rise = height => ({ transform: ['translateY(0px)', `translateY(${-height * road.u}px)`] });
  const hop = (el, height, id, delay) => HOP(el, id, height / STITCH, rise(height), delay);
  function letters(run, from = -Infinity, to = Infinity) {
    for (const w of worlds) for (const letter of w.letters) {
      if (letter.x + letter.w > Math.max(w.at + w.a, from) && letter.x < Math.min(w.at + w.b, to)) run(letter.el, letter.i, w.id);
    }
  }
  const tilt = (el, degrees, id, delay) => TILT(el, id, 1, id === CLOTH
    ? { translate: ['0px', `${Math.sign(degrees) * STITCH * road.u}px`] }
    : { rotate: ['var(--r, 0deg)', `calc(var(--r, 0deg) + ${degrees}deg)`] }, delay);
  const lean = degrees => {
    tilt('.garland', degrees * 3, '', 60);
    tilt(note, degrees * 0.3, '', 90);
    letters((el, i, id) => tilt(el, degrees, id, i * 28));
    cars.forEach(({ body, rider, roof, id }, i) => {
      const height = (degrees / 7) * (1 - (2 * i) / (cars.length - 1)) * 1.3;
      NOD(body, id, height / STITCH, rise(height));
      if (rider) tilt(rider, degrees * 0.8, id, i * 60);
      if (roof) tilt(roof, degrees * 0.4, id, 120 + i * 60);
    });
    decks.forEach(({ who, id }, i) => who && tilt(who.firstChild, degrees * 0.8, id, i * 60));
  };

  function bump(i) {
    const car = cars[i];
    if (road.aboard) return decks.filter(d => d.car === car).forEach(jolt);
    if (!seen(car)) return;
    hop(car.body, 1.7, car.id);
    if (car.rider) hop(car.rider, 2.4, car.id, 70);
    if (car.roof) hop(car.roof, 3, car.id, 110);
    letters((el, n, id) => hop(el, 3, id, 60 + ((n * 5) % 4) * 45), car.x, car.x + car.w);
    if (car.id === INK) hop($$('.cat', car.el), 3, INK, stagger(45, { start: 70, from: 'random' }));
  }

  // A hop paints a deck again at the size that it has on the screen, so a near deck does not hop.
  const jolt = ({ hull, who, id, part, size }) => {
    if (size > 1.3) return;
    hop(hull, 1.4 / part, id);
    if (who) hop(who.firstChild, 2.4 / part, id, 70);
  };

  function drive({ deltaTime, currentTime }) {
    const dt = Math.min(deltaTime, 250) / 1000;
    const { u, vw } = road;
    const fly = trip.deep > trip.fare + 0.01;
    if (fly !== road.fly) start(fly);
    let edges = away(trip.x + vw / 2).map((edge, i) => utils.lerp(trip.x + i * vw, edge, trip.far));
    if (road.follow) {
      const goal = road.chase === null ? edges : away(road.chase);
      const step = 1 - Math.exp(-dt * (road.chase === null ? 9 : 6));
      if (road.chase === null && goal.every((edge, i) => Math.abs(edge - road.follow[i]) < 1)) road.follow = null;
      else edges = road.follow = road.follow.map((edge, i) => edge + (goal[i] - edge) * step);
    }
    const cam = edges[0];
    const view = Math.round((edges[1] - cam) * 100) / 100;
    const zoom = vw / view;
    const gas = Math.min(Math.abs(tour.currentTime - road.last) / u / (dt || 1), 90);
    road.last = tour.currentTime;
    const boarding = road.last > free.stand;
    if (boarding !== road.boarding) root.classList.toggle('boarding', (road.boarding = boarding));
    const want = road.braked || road.held || !road.running ? 0 : CRUISE * (road.reached === hands.length - 1 && !road.fly ? 2.5 : 1) + gas * 0.55;
    const before = road.speed;
    road.speed += (want - before) * (1 - Math.exp(-dt * (want > before ? 3 : road.braked ? 12 : 2.6)));
    Object.assign(road, { cam, view, far: (view - vw) / (road.wide - vw || 1) });
    road.drive += road.speed * dt;
    if (road.fly) road.lost += road.speed * dt;
    road.twos = Math.floor(currentTime / 83);

    const loop = road.long / u + 30;
    const at = wrap(road.drive + loop - 14, loop);
    cars.forEach((car, i) => {
      const play = Math.max(car.play, car.take);
      if (car.act && play !== car.played) car.act.progress = car.played = play;
      const x = car.axle / u + 8;
      if (road.hump < x && at >= x) bump(i);
      if (doze(car, road.aboard || !seen(car))) return;
      const turn = -road.drive / 7.7;
      if (car.id === INK && car.twos !== road.twos) car.wheel.style.transform = `rotate(${turn}rad)`;
      car.twos = road.twos;
    });
    road.hump = at;
    const lap = Math.floor(cam / u / 288);
    if (lap !== road.lap) for (const { el, far } of base.strips) el.style.left = `${(far ? lap : lap - (lap % 2)) * 288 * u}px`;
    road.lap = lap;
    jeep.style.transform = `translate3d(${-cam * zoom}px, ${(zoom - 1) * road.lift * road.vh}px, 0) scale(${zoom})`;
    pay.style.scale = 1 / zoom;
    note.style.transform = `translate3d(0, ${-Math.min(1, road.dark ? 1 : Math.max(road.sign, (1 - road.far) * 2)) * 45 * u}px, 0)`;
    dusk.style.transform = `translate3d(${cam}px, 0, 0)`;
    drawWorlds();
    if (road.out !== road.far > 0.5) root.classList.toggle('far', (road.out = road.far > 0.5));
    const dark = road.last > free.stand * 0.75;
    if (dark !== road.dark) root.classList.toggle('night', (road.dark = dark));
    doze(night, base.idle || !dark);
    enter(dt);
    const now = document.timeline.currentTime;
    const { mark } = road;
    if (road.sync || Math.abs(mark.drive + (mark.speed * (now - mark.now)) / 1000 - road.drive) > 0.1 + road.speed * 0.008) roll(now);
    slide();
    walk(dt);
  }

  // The jeep turns like a box. Then the visitor goes through it, from the back door to the driver.
  const look = { x: 0, y: 0, toX: 0, toY: 0, low: 0 };
  on(stage, 'pointermove', ({ clientX, clientY }) => Object.assign(look, { toX: (0.5 - clientX / road.vw) * 5, toY: (0.5 - clientY / road.vh) * 3 }));
  const place = (x, y, size) => `translate3d(${(x + look.x * road.u) * size}px, ${(y + look.y * road.u) * size + look.low}px, 0) scale(${size})`;
  function enter(dt) {
    const { deep, fare } = trip;
    const { fly } = road;
    const turn = utils.clamp(trip.turn * 1.002 - 0.001, 0, 1);
    if (turn !== road.turn) {
      // right and left = where the box ends on the screen, in halves of the screen. It grows and moves until it covers all of it.
      const [half, far, cos, sin] = [road.vw / 2, 3.2, Math.cos((turn * Math.PI) / 2), Math.sin((turn * Math.PI) / 2)];
      const [right, left] = [[cos, sin], [sin, cos]].map(([a, b]) => Math.max(((a - b) * far) / (far + 1 - a - b), ((a + b) * far) / (far + 1 + a - b)));
      const size = Math.max(1, 2 / (right + left));
      const x = Math.max(0, 1 - size * right) - Math.max(0, 1 - size * left);
      const face = angle => `translateX(${x * half}px) scale(${size}) perspective(${far * half}px) translateZ(${-half}px) rotateY(${angle}deg) translateZ(${half}px)`;
      track.style.transform = turn === 1 ? 'scaleX(0)' : turn ? face(-90 * turn) : '';
      inside.style.transform = turn === 1 ? 'none' : turn ? face(90 - 90 * turn) : '';
      root.classList.toggle('aboard', (road.aboard = turn === 1 && !fly));
      road.turn = turn;
    }
    for (const k of ['x', 'y']) look[k] += ((fly ? 0 : look[k === 'x' ? 'toX' : 'toY']) - look[k]) * (1 - Math.exp(-dt * 5));
    let fresh = true;
    for (const d of layers) {
      const [size, gone] = [nearer(deep - d.depth), fly && d === cabin ? Infinity : past(...d.edges)];
      // The browser paints the decks before the turn, while they wait at the right of the screen. One new layer for each frame, or the page stops.
      const shown = road.boarding && !road.home && size > 0.06 && (d.shown || fresh) && (!fly || size < gone);
      fresh &&= !shown || d.shown;
      const part = size < 0.26 || size > gone * 1.2 ? 4 : size < 0.52 ? 2 : 1;
      // The browser keeps the scale of the first paint, and a big scale takes much memory. So a layer waits in its own size under the
      // others: in its first frame, all the time behind the visitor, and in the frame when it gets its full size back.
      const behind = !shown || size > gone || (d.behind !== false && !(d.shown && part === d.part));
      if (shown !== d.shown) d.el.style.visibility = shown ? 'visible' : '';
      if (part !== d.part) d.el.style.setProperty('--part', part);
      if (behind !== d.behind) d.el.classList.toggle('behind', behind);
      Object.assign(d, { shown, part, behind, size });
      if (d.street) doze(d, !turn || behind || fly);
      d.el.style.transform = behind ? 'none' : `${place(0, 0, size)} scale(${part})`;
    }
    if (!turn) return;
    pass(deep, fare);
    let small = 0;
    // The page that went past the visitor becomes the last page again. Four pages at a time are enough: each one costs much memory.
    book.forEach((page, i) => {
      const all = book.length;
      const turns = (road.drive - road.lost) / LEAF + all - 1 - i;
      const lap = Math.floor(turns / all);
      const away = all - 1.2 - wrap(turns, all);
      const opacity = fly && away > 2.75 ? 0 : utils.clamp((3 - away) * 4, 0, 1);
      if (opacity === 1) small = Math.max(small, away);
      if (lap !== page.lap) page.el.style.zIndex = 1e6 - lap * all - i;
      if (opacity !== page.opacity) Object.assign(page.el.style, { opacity, visibility: opacity ? '' : 'hidden' });
      Object.assign(page, { lap, opacity });
    });
    // The whole jeep stands in the smallest gate, and it grows with that gate.
    const gate = road.b * cabin.size * PAGE ** small;
    look.low = fly ? PORCH[2] * gate : 0;
    if (!fly) return;
    const size = Math.min(1, 1.06 * gate * Math.max(PORCH[0] / road.vw, PORCH[1] / road.vh));
    track.style.transform = size === 1 ? 'none' : `translate3d(${look.x * road.u * cabin.size}px, ${look.y * road.u * cabin.size}px, 0) scale(${size})`;
    arrive(gate > Math.max(road.vw / PORCH[0], road.vh / PORCH[1]));
  }

  // The fare of the visitor goes from hand to hand, always just in front of the camera. The driver answers when it is there.
  function pass(deep, fare) {
    const [last, { b }] = [hands.length - 1, road];
    const at = utils.clamp(((fare + 0.9) * last) / (last + 0.2), 0, last);
    const from = Math.min(Math.floor(at), last - 1);
    const t = utils.clamp((at - from) * 1.5 - 0.25, 0, 1);
    const [x, y, z] = hands[from].map((value, i) => utils.lerp(value, hands[from + 1][i], t));
    const holder = Math.round(from + t);
    const car = riders[holder - 1];
    if (holder !== road.hand) {
      fee.className = `coin ${car ? car.look : holder || wet ? '' : 'unpainted'}`;
      inside.classList.toggle('wet', wet || holder > 1);
      road.hand = holder;
    }
    const reached = t === 1 ? from + 1 : from;
    if (reached !== road.reached) {
      if (reached > road.reached && decks[reached]) jolt(decks[reached]);
      root.classList.toggle('given', reached === last);
      road.reached = reached;
    }
    if (car?.id === INK && fee.twos === road.twos) return;
    fee.twos = road.twos;
    const cell = car?.id === CLOTH ? STITCH * 0.0082 * b : 0.01;
    fee.style.transform = `${place(snap(x * b, cell), snap((y - Math.sin(Math.PI * t) * 0.13) * b, cell), nearer(deep - z))} scaleX(${Math.abs(Math.cos(3 * Math.PI * t))})`;
  }

  // The end: the whole jeep drives by with everybody. The driver gives the change back, from hand to hand, and it buys the empty seat.
  const signs = $$('.signs a');
  utils.set(signs, { y: '-300%' });
  const skies = cars.map(car => $$('.burst', car.id && car !== free ? car.el : $(car === free ? '.fiesta:not(.left)' : '.fiesta.left')));
  const party = { round: 0 };
  const cheer = () => cars.forEach(({ body, rider, id }, k) => {
    const i = cars.length - 1 - k;
    hop(body, 2.2, id, i * 130);
    if (rider) tilt(rider, 14, id, i * 130 + 60);
    if (!i) wag();
    for (const n of [0, 1]) burst(skies[k][(party.round * 2 + k + n) % 4], id, i * 170 + n * 700);
  });
  // Paper springs open, print shoots out at an angle, cloth grows in whole stitches, ink moves on twos.
  const burst = (el, id, delay) => {
    waapi.animate(el, { opacity: [0, 1, 1, 1, 0], delay, duration: 2500, ease: id === INK || id === CLOTH ? 'steps(30)' : 'linear' });
    waapi.animate(el, { scale: [0.08, 1], rotate: id === CLOTH ? '0deg' : [id === PRINT ? '-40deg' : '-90deg', '0deg'], delay, duration: 1100, ease: id === CLOTH ? 'steps(6)' : id === INK ? 'steps(13)' : id === PRINT ? 'out(5)' : spring({ bounce: 0.35, duration: 700 }) });
  };
  const wave = createTimer({ duration: 2600, loop: true, autoplay: false, onLoop: () => cheer(party.round++) });
  let change;
  function start(fly) {
    Object.assign(road, { fly, turn: null });
    inside.classList.toggle('open', fly);
    root.classList.toggle('last', fly);
    widen();
    [road.chase, road.follow] = fly ? [0, away(0)] : [null, null];
    if (!fly) arrive(false);
  }
  function arrive(home) {
    if (home === road.home) return;
    road.home = home;
    root.classList.toggle('home', home);
    say();
    animate(signs, { y: home ? 0 : '-300%', duration: 300, delay: stagger(home ? 140 : 0), ease: home ? spring({ bounce: 0.4, duration: 640 }) : 'in(2)' });
    change?.cancel();
    wave.pause();
    for (const w of streets) Object.assign(w, { l: 0, r: 0 });
    for (const { coin } of cars) coin.style.visibility = 'hidden';
    road.holder = null;
    if (!home) return soak(!!you.value);
    change = fare(cars[0].x + 40 * road.u, free.x + 30 * road.u, 760);
    change.then(() => {
      leave();
      soak(true);
      cheer(party.round = 0);
      wave.restart();
    });
  }

  // One cat follows the visitor from window to window. Each window draws it again.
  function walk(dt) {
    const { u } = road;
    const middle = road.cam + road.view / 2;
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
      car.walker.style.transform = `translate3d(${snap(x, car.id === CLOTH ? STITCH * u : 0.01) - car.seat}px, 0, 0) scaleX(${cat.face})`;
      car.walker.style.backgroundPositionX = `${step * 25}%`;
    }
  }

  // The fare goes from hand to hand. In a long jeep it hurries to the last four hands.
  function fare(from, to, beat) {
    const hops = Math.max(2, Math.round(Math.abs(from - to) / (56 * road.u)));
    const quick = Math.max(0, hops - 4);
    const pass = { t: 0 };
    let last = 0;
    return animate(pass, {
      t: Array.from({ length: hops }, (_, i) => ({ to: i + 1, duration: i < quick ? Math.min(beat, 1400 / quick) : beat, ease: 'inOut(1.4)' })),
      onUpdate() {
        const { u } = road;
        const x = from + ((to - from) * pass.t) / hops;
        const y = (50 - Math.abs(Math.sin(Math.PI * pass.t)) * 21) * u;
        road.chase = x;
        const holder = cars.find(car => x < car.x + car.w);
        if (holder !== road.holder && pass.t >= quick) claim(holder);
        for (const { coin, id, x: at, w } of cars) {
          const dx = x - at - 5 * u;
          const here = dx > -11 * u && dx < w + u;
          coin.style.visibility = here ? 'visible' : 'hidden';
          if (!here || (id === INK && coin.twos === road.twos)) continue;
          coin.twos = road.twos;
          const cell = id === CLOTH ? STITCH * u : 0.01;
          const spin = id === CLOTH ? '' : id === PRINT ? 'skewX(-14deg) scaleX(1.2)' : `rotate(${Math.sign(to - from) * pass.t * 200}deg)`;
          coin.style.transform = `translate(${snap(dx, cell)}px, ${snap(y, cell)}px) ${spin}`;
        }
        if (Math.floor(pass.t + 0.08) > last) {
          last = Math.floor(pass.t + 0.08);
          const car = cars.find(c => x >= c.x && x < c.x + c.w);
          if (car?.rider) hop(car.rider, 2, car.id);
        }
      },
      onComplete() {
        road.chase = road.holder = null;
        for (const { coin } of cars) coin.style.visibility = 'hidden';
      },
    });
  }

  const spread = (w, l, r, options) => animate(w, { l, r, duration: 640, ease: 'out(3)', ...options });
  // Who holds the coin has the whole street. The driver gets it back at the end.
  function claim(car) {
    const before = road.holder?.world;
    road.holder = car;
    if (before) for (const w of streets) if (w !== before) Object.assign(w, { l: 0, r: -1 });
    if (car.world) spread(car.world, 1, 1);
    else if (before) spread(before, 0, -1, { duration: 760, ease: 'inOut(2)' });
    if (car.reach) animate(car, { take: [0, car.reach, 0], duration: 1500, ease: 'inOut(2)' });
  }

  function leave() {
    streets.forEach((w, i) => spread(w, 0, 0, { delay: i * 130, duration: 420, ease: 'out(4)' }));
    letters((el, i, id) => hop(el, 5, id, i * 42));
    root.classList.add('paid');
    if (road.running) return;
    road.running = true;
    inside.hidden = $('.signs').hidden = false;
    animate(road, { sign: 0, duration: 900, ease: 'out(3)' });
    createTimer({ duration: 620, onComplete: () => lean(8) });
    puff(1);
  }
  const puff = way => animate('.puff', { scale: [0.2, 1.6], x: [0, () => way * utils.random(4, 12) * road.u], y: [0, () => -utils.random(1, 5) * road.u], opacity: [1, 0], delay: stagger(110), duration: 900, ease: 'out(3)' });

  function send(beat) {
    const over = new AbortController();
    const coin = fare(free.x + 30 * road.u, cars[0].x + 40 * road.u, beat);
    for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown', 'scroll']) {
      addEventListener(type, () => (type !== 'scroll' || scrollY > 4) && coin.complete(), { signal: over.signal });
    }
    coin.then(() => {
      over.abort();
      createTimer({ duration: 420, onComplete: leave });
    });
  }
  function open() {
    if (scrollY > 4) return leave();
    for (const w of streets) w.r = -1;
    road.chase = road.long;
    road.follow = away(road.chase);
    drive({ deltaTime: 0, currentTime: 0 });
    createTimer({ duration: 900, onComplete: () => send(700) });
  }

  const hold = (car, stop) => () => {
    if (road.held === stop || road.gone) return;
    road.held = stop;
    root.classList.toggle('braked', road.braked || stop);
    if (road.running && !road.braked) lean(stop ? -9 : 7);
    if (car.world) spread(car.world, +stop, +stop, { duration: stop ? 640 : 420 });
  };
  const moving = [...cars.map(car => car.body), ...$$('.cargo, .shadow')];
  for (const car of cars) for (const link of $$('.off', car.el)) {
    for (const type of ['mouseenter', 'focus']) on(link, type, hold(car, true));
    for (const type of ['mouseleave', 'blur']) on(link, type, hold(car, false));
    if (car.id && car !== free) on(link, 'click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || road.gone) return;
      road.gone = true;
      animate(moving, {
        translate: [{ from: '0px', to: `${-2 * road.vw - 60 * road.u}px`, duration: 1500, ease: 'in(2.4)' }, { to: '0px', delay: 3000, duration: 900, ease: 'out(3)' }],
        onComplete() {
          road.gone = false;
          hold(car, false)();
        },
      });
    });
  }
  // In the wide view, a friend under the pointer gets the whole street. A click moves the camera there, also on a link: it is too small to read.
  for (const car of cars) {
    const show = open => () => car.world && road.running && (road.far > 0.9 || !open) && !road.held && spread(car.world, open, open);
    on(car.el, 'pointerenter', show(1));
    on(car.el, 'pointerleave', show(0));
    on(car.el, 'click', ({ target }) => road.out && !pay.contains(target) && scrollTo({ top: page.offsetTop + car.stand, behavior: 'smooth' }));
  }
  on(window, 'pageshow', ({ persisted }) => persisted && location.reload());

  // The cord runs over the whole roof. Pluck it with the pointer, pull it to stop.
  const [ropes, tag, word] = [$$('path', cord), $('span', cord), $('b', cord)];
  const rope = { x: innerWidth * 0.8, y: 0, slide: 0 };
  function drawRope() {
    const [w, top] = [road.vw || innerWidth, 7];
    const y = top + 10 + rope.y * 2;
    for (const path of ropes) path.setAttribute('d', `M-8 ${top}Q${rope.x} ${y} ${w + 8} ${top}`);
    tag.style.transform = `translate3d(calc(${rope.slide} * (${w - 32}px - 100%)), ${rope.y * 0.8}px, 0)`;
  }
  // The tag slides to the free end of the cord, so that it does not hide the plants on the last bay.
  function slide() {
    const side = +(free.x - 31 * road.u - road.cam < 0.42 * road.vw);
    if (side === rope.side) return;
    animate(rope, { slide: side, duration: 'side' in rope ? 700 : 1, ease: 'inOut(3)', onUpdate: drawRope });
    rope.side = side;
  }
  const pluck = (depth, x) => {
    rope.x = utils.clamp(x, road.vw * 0.1, road.vw * 0.9);
    animate(rope, { y: [{ to: depth, duration: 90, ease: 'out(2)' }, { to: 0, ease: spring({ bounce: 0.7, duration: 700 }) }], onUpdate: drawRope });
  };
  on(cord, 'pointerenter', ({ clientX }) => pluck(5, clientX));
  const say = () => (word.textContent = road.home ? 'ride again' : road.braked ? 'go' : 'stop');
  on(cord, 'click', ({ clientX }) => {
    pluck(20, clientX || road.vw * 0.9);
    if (road.home) return scrollTo({ top: page.offsetTop, behavior: 'smooth' });
    road.braked = !road.braked;
    root.classList.toggle('braked', road.braked);
    say();
    lean(road.braked ? -17 : 9);
    if (road.braked) puff(-1);
  });

  // The free seat gets its paint part by part, and the paint pushes the chalk street away.
  let wet = false;
  const you = $('.you');
  on(you, 'input', ({ target }) => {
    $('.back b').textContent = target.value || 'Usa na lang!';
    sign($('.page.mine p'), target.value || 'Ikaw');
    soak(!!target.value);
  });
  function soak(paint) {
    if (wet === paint) return;
    wet = paint;
    inside.classList.toggle('wet', wet);
    road.hand = null;
    const now = wet;
    animate(free.world, { paint: +now, duration: 1100, ease: 'inOut(3)' });
    parts.slice(1).forEach((part, i) => createTimer({ duration: 1 + i * 130, onComplete: () => {
      part.classList.toggle('wet', now);
      hop(part, 2.6);
    } }));
    createTimer({ duration: 900, onComplete() {
      parts[0].classList.toggle('wet', now);
      if (!now) return;
      letters((el, i, id) => hop(el, 5, id, i * 42));
      wag();
    } });
  }
  const wag = () => waapi.animate('.fin', { rotate: ['0deg', '-26deg', '8deg', '-26deg', '8deg', '0deg'], duration: 1500, ease: 'inOut(2)' });

  // The button passes the fare: it scrolls through the jeep to the driver. The visitor can take over at any time.
  on(pay, 'click', () => {
    const [over, scroll] = [new AbortController(), { y: scrollY }];
    const ride = animate(scroll, { y: page.offsetTop + road.end, duration: Math.min(1600 + 1100 * decks.length, 14000) + 5000, ease: 'inOut(1.3)', onUpdate: () => scrollTo(0, scroll.y) });
    for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(type, () => ride.cancel(), { signal: over.signal });
    ride.then(() => {
      over.abort();
      if (document.activeElement === pay) signs[0].focus({ preventScroll: true });
    });
  });
  on(stage, 'focusin', ({ target }) => {
    if (cord.contains(target) || !target.matches(':focus-visible')) return;
    const stop = target === pay ? road.tail : cars.find(({ el }) => el.contains(target))?.stand ?? road.end;
    scrollTo({ top: page.offsetTop + stop, behavior: 'smooth' });
  });
  measure();
  letters((el, i, id) => ['pointerenter', 'pointerdown'].forEach(type => on(el, type, () => letters((copy, n, hand) => n === i && hop(copy, 4, hand)))));

  on(window, 'resize', measure);
  document.fonts.ready.then(measure);

  open();
  createTimer({ onUpdate: drive });

  const watch = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) for (const loop of cars.find(car => car.el === target).loops) loop[isIntersecting ? 'play' : 'pause']();
  });
  for (const car of cars) {
    if (wakes[car.id]) {
      await new Promise(requestAnimationFrame);
      Object.assign(car, wakes[car.id](car.el, road, on, stage));
    }
    if (car.loops) watch.observe(car.el);
  }
}

document.documentElement.classList.remove('opening');
const FLAVORS = [
  ['in tomato sauce', '#b3261d', '#f7c52b'], ['in hot sauce', '#8a1c14', '#ff9a3c'], ['in coconut milk', '#1f5c4d', '#a8dcc0'], ['in calamansi', '#2b6b2f', '#ffe066'],
  ['in soy sauce', '#4a2418', '#f0b061'], ['in banana ketchup', '#a32a4c', '#ffd84d'], ['in mango juice', '#1d4f91', '#ffc13b'], ['in garlic vinegar', '#5a2f7a', '#d9c2f0'],
];
$('.you').addEventListener('input', ({ target }) => {
  const name = target.value.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const taken = $$('.bay').some(bay => bay.id === name);
  const taste = [...name].reduce((sum, letter) => sum + letter.charCodeAt(), 0) % FLAVORS.length;
  const [flavor, ground, burst] = FLAVORS[taste];
  $('.flavor').textContent = name && flavor;
  for (const [key, value] of Object.entries({ taste, ground, burst, chars: target.value.length })) document.documentElement.style.setProperty(`--${key}`, value);
  for (const el of $$('.rear .off span, .signs .mine span')) el.textContent = !name ? 'Add a row to the README' : taken ? `${name} is on board` : `${name}\u200b.deezcord.online`;
});
// A page load has one mode. The keyboard of a phone can also change the height, so a visitor who types stays.
const still = matchMedia('(prefers-reduced-motion: reduce), (max-height: 559px)');
still.addEventListener('change', () => document.activeElement === $('.you') || location.reload());
if (still.matches) {
  $('.track').addEventListener('focusin', ({ target }) => target.matches(':focus-visible') && target.scrollIntoView({ inline: 'center', block: 'nearest' }));
  $('.you').addEventListener('input', ({ target }) => {
    $('.rear').classList.toggle('unpainted', !target.value);
    for (const part of parts) part.classList.toggle('wet', !!target.value);
  });
} else ride();
