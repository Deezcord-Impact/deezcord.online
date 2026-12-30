import { animate, createAnimatable, createTimeline, stagger, svg, utils } from '../vendor/anime.esm.min.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export default function adrian(bay, road, on, stage) {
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
  const act = createTimeline({ autoplay: false, defaults: { duration: 1000, ease: 'inOut(2)' } });
  return { loops: [tails, flow], act };
}
