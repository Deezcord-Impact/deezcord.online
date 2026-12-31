import { animate, createAnimatable, createTimeline, createTimer, utils } from '../vendor/anime.esm.min.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export default function kent(bay, road, on, stage) {
  const [visor, face, hud, paint, coat] = ['.visor', '.face', '.hud', '.paint', '.coat'].map(s => $(s, bay));
  visor.append($('.sign', bay));

  const lens = document.createElement('i');
  const below = $('.under', bay).cloneNode(true);
  const words = [...$('p', below).childNodes].flatMap(line => line.textContent.split(' ')).filter(Boolean);
  const word = document.createElement('b');
  $('p', below).remove();
  lens.className = 'lens';
  lens.append(below, word);
  paint.after(lens);
  const rub = { x: 0, y: 0, open: 0 };
  const draw = () => {
    const [r, size] = [8 * road.u, 0.4 + 0.6 * rub.open];
    lens.style.opacity = Math.min(1, rub.open * 3);
    lens.style.transform = `translate(${rub.x - r}px, ${rub.y - r}px) scale(${size})`;
    below.style.transform = `translate(${r}px, ${r}px) scale(${1 / size}) translate(${-rub.x}px, ${-rub.y}px)`;
    word.textContent = words[Math.floor(utils.clamp(rub.x / bay.offsetWidth, 0, 0.99) * words.length)];
  };
  let rubbing = false;
  const hold = (on) => {
    if (on !== rubbing) animate(rub, { open: +on, duration: 300, ease: 'out(4)', onUpdate: draw });
    rubbing = on;
  };

  const pupils = createAnimatable($$('.pupil', bay), { x: 260, y: 260, ease: 'out(3)' });
  on(stage, 'pointermove', ({ clientX, clientY, target }) => {
    const { left, top, width } = bay.getBoundingClientRect();
    [rub.x, rub.y] = [clientX - left, clientY - top];
    const { u } = road;
    pupils.x(utils.clamp((rub.x - width * 0.42) / (30 * u), -1, 1) * 1.9 * u);
    pupils.y(utils.clamp((rub.y - 50 * u) / (30 * u), -1, 1) * 1.5 * u);
    hold(rub.x > 0 && rub.x < width && rub.y > 24 * u && rub.y < 88 * u && !target.closest('.off'));
    if (rubbing) draw();
  });
  on(stage, 'pointerleave', () => hold(false));

  const [arrow, metres] = ['.turn svg', '.turn b'].map(s => $(s, bay));
  const guide = createTimer({ frameRate: 10, onUpdate() {
    const left = 230 - Math.floor((road.drive * 1.6 % 230) / 10) * 10;
    if (metres.textContent === `${left} m`) return;
    metres.textContent = `${left} m`;
    if (left === 230) animate(arrow, { scaleX: Math.floor(road.drive * 1.6 / 230) % 2 ? -1 : 1, duration: 300, ease: 'out(4)' });
  } });
  const blink = animate($$('.eye', bay), { scaleY: [1, 0.06, 1], duration: 260, ease: 'inOut(2)', loop: true, loopDelay: 2700 });

  const far = () => bay.offsetWidth + 40 * road.u;
  const pass = { duration: 200, ease: 'inOut(1.6)' };
  const gust = $('.gust', bay);
  const storm = { x: [() => -150 * road.u, () => 150 * road.u], skewX: [-16, -16], ...pass };
  const act = createTimeline({ autoplay: false, defaults: { ease: 'linear' } })
    .add(hud, { opacity: [1, 0], duration: 35 }, 25)
    .add(face, { opacity: [0, 1], duration: 50 }, 60)
    .add(visor, { rotateX: [0, 55], '--glass': [1, 0.3], duration: 190, ease: 'inOut(2)' }, 90)
    .add($('.eyes', bay), { y: [() => 7 * road.u, 0], duration: 120, ease: 'out(3)' }, 150)
    .add($$('.gaze', bay), { x: [() => -1.7 * road.u, 0], duration: 60, ease: 'inOut(2)' }, 330)
    .add($('.human', bay), { opacity: [0, 1], duration: 50 }, 230)
    .add($('.pit', bay), { scale: [0, 1], duration: 60, ease: 'out(3)' }, 180)
    .add($('.leg:not(.up)', bay), { scaleX: [0, 1], duration: 260, ease: 'inOut(1.4)' }, 220)
    .add($('.leg.up', bay), { scaleY: [0, 1], duration: 90 }, 480)
    .add($('.post', bay), { y: [() => 50 * road.u, 0], opacity: [{ from: 0, to: 1, duration: 1 }], duration: 130, ease: 'out(4)' }, 540)
    .add(visor, { '--glass': 1, duration: 76 }, 460)
    .add(visor, { rotateX: [{ to: 0, duration: 76, ease: 'in(2.4)' }, { to: 4, duration: 12, ease: 'out(2)' }, { to: 0, duration: 12, ease: 'in(2)' }] }, 460)
    .add(face, { opacity: 0, duration: 25 }, 562)
    .add(hud, { opacity: 1, duration: 35 }, 588)
    .add(paint, { x: [0, far], skewX: [0, -16], ...pass }, 560)
    .add(coat, { x: [0, () => -far()], skewX: [0, 16], ...pass }, 560)
    .add(gust, storm, 560)
    .add(paint, { x: [() => -far(), 0], skewX: [-16, 0], ...pass }, 790)
    .add(coat, { x: [far, 0], skewX: [16, 0], ...pass }, 790)
    .add(gust, storm, 790);
  act.progress = 0;
  return { loops: [guide, blink], act, reach: 0.29 };
}
