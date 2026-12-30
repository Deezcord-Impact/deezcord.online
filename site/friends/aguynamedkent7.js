import { animate, createAnimatable, createTimeline, createTimer, spring, utils } from '../vendor/anime.esm.min.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export default function kent(bay, road, on, stage) {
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
  const act = createTimeline({ autoplay: false, defaults: { duration: 1000, ease: 'inOut(2)' } });
  return { loops: [guide, animate($('.rush', bay), { x: ['-50%', '0%'], duration: 1300, ease: 'linear', loop: true })], act };
}
