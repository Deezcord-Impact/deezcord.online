// The part of the jeep that everybody shares: a toy made of sardine cans, ice-drop sticks, bottle caps and slippers.
// The filters are the materials. bake.mjs makes pictures of it for the site, draw.mjs makes the chalk drawings.
import { FAR_WIDTH, WIDTH, page, shapes, title } from './street.mjs';
import { SIZE, ahead, back, curve, hull, windows } from './inside.mjs';

const [RED, YELLOW, CREAM, NAVY, BLUE, TIN, GOLD, KRAFT, WOOD] = ['#d8352a', '#f7c52b', '#f8edd2', '#1c2440', '#2d6fb3', '#c6cdd1', '#d9a640', '#c79b62', '#ecca93'];
const n = v => String(Math.round(v * 10) / 10);

const light = (from, blur, scale, power, shine, mix) => `<feGaussianBlur in="SourceAlpha" stdDeviation="${blur}" result="b"/><feSpecularLighting in="b" surfaceScale="${scale}" specularConstant="${shine}" specularExponent="${power}" lighting-color="#fff" result="s"><feDistantLight azimuth="235" elevation="40"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s"/><feComposite in="${from}" in2="s" operator="arithmetic" k2="1" k3="${mix}" result="lit"/>`;
const shadow = (from, dx = 3, dy = 5, blur = 3, dark = 0.42) => `<feDropShadow in="${from}" dx="${dx}" dy="${dy}" stdDeviation="${blur}" flood-color="#2a0f2c" flood-opacity="${dark}"/>`;
const grain = (from, size, strength, seed) => `<feTurbulence type="fractalNoise" baseFrequency="${size}" numOctaves="3" seed="${seed}" result="g"/><feColorMatrix in="g" values="0 0 0 0 .08  0 0 0 0 .05  0 0 0 0 .1  0 ${strength} 0 0 ${-strength * 0.46}" result="g"/><feComposite in="g" in2="SourceAlpha" operator="in" result="g"/><feMerge result="m"><feMergeNode in="${from}"/><feMergeNode in="g"/></feMerge>`;
const filter = (id, body) => `<filter id="${id}" x="-10%" y="-10%" width="120%" height="125%" color-interpolation-filters="sRGB">${body}</filter>`;
const dents = (seed, size = '.009 .014', scale = 5) => `<feTurbulence type="fractalNoise" baseFrequency="${size}" numOctaves="2" seed="${seed}" result="d"/><feDiffuseLighting in="d" surfaceScale="${scale}" diffuseConstant="1.08" lighting-color="#fff" result="d"><feDistantLight azimuth="235" elevation="64"/></feDiffuseLighting><feBlend in="SourceGraphic" in2="d" mode="multiply" result="a"/><feComposite in="a" in2="SourceAlpha" operator="in" result="a"/>`;
export const defs = `<defs>
${filter('tin', dents(4) + light('a', 2, 4, 18, 0.9, 0.6) + grain('lit', '.5 .05', 0.36, 9) + shadow('m'))}
${filter('foam', `<feTurbulence type="fractalNoise" baseFrequency=".28" numOctaves="3" seed="3" result="d"/><feDiffuseLighting in="d" surfaceScale="1" lighting-color="#fff" result="d"><feDistantLight azimuth="235" elevation="62"/></feDiffuseLighting><feBlend in="SourceGraphic" in2="d" mode="multiply" result="a"/><feComposite in="a" in2="SourceAlpha" operator="in" result="a"/>` + light('a', 2.4, 3, 9, 0.5, 0.35) + shadow('lit'))}
${filter('wood', `<feTurbulence type="fractalNoise" baseFrequency=".005 .17" numOctaves="4" seed="7" result="g"/><feColorMatrix in="g" values="0 0 0 0 .45  0 0 0 0 .24  0 0 0 0 .08  0 1.7 0 0 -.62" result="g"/><feComposite in="g" in2="SourceAlpha" operator="in" result="g"/><feMerge result="m"><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge>` + light('m', 1.6, 3, 12, 0.6, 0.5) + shadow('lit', 2, 4, 2))}
${filter('peg', `<feTurbulence type="fractalNoise" baseFrequency=".17 .005" numOctaves="4" seed="7" result="g"/><feColorMatrix in="g" values="0 0 0 0 .45  0 0 0 0 .24  0 0 0 0 .08  0 1.7 0 0 -.62" result="g"/><feComposite in="g" in2="SourceAlpha" operator="in" result="g"/><feMerge result="m"><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge>` + light('m', 1.6, 3, 12, 0.6, 0.5) + shadow('lit', 2, 4, 2))}
${filter('card', grain('SourceGraphic', '.04 .35', 0.3, 12) + light('m', 1.1, 2, 8, 0.45, 0.35) + shadow('lit', 3, 5, 2.4))}
${filter('paint', `<feTurbulence type="fractalNoise" baseFrequency=".03 .05" numOctaves="3" seed="31" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="9" xChannelSelector="R" yChannelSelector="G" result="p"/><feTurbulence type="fractalNoise" baseFrequency=".012 .16" numOctaves="3" seed="5" result="b"/><feColorMatrix in="b" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 1.6 0 0 -.76" result="hi"/><feColorMatrix in="b" values="0 0 0 0 .25  0 0 0 0 .08  0 0 0 0 .1  0 0 1.5 0 -.74" result="lo"/><feComposite in="hi" in2="p" operator="in" result="hi"/><feComposite in="lo" in2="p" operator="in" result="lo"/><feMerge><feMergeNode in="p"/><feMergeNode in="hi"/><feMergeNode in="lo"/></feMerge>`)}
${filter('worn', `<feTurbulence type="fractalNoise" baseFrequency=".03 .045" numOctaves="4" seed="21" result="w"/><feColorMatrix in="w" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  11 0 0 0 -2.7" result="w"/><feMorphology in="SourceAlpha" operator="erode" radius="5" result="e"/><feGaussianBlur in="e" stdDeviation="4" result="e"/><feComposite in="e" in2="w" operator="arithmetic" k1=".9" k2=".5" result="k"/><feColorMatrix in="k" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 6 -2" result="k"/><feComposite in="SourceGraphic" in2="k" operator="in"/>`)}
<pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="3" cy="3" r="1.7"/></pattern>
<pattern id="fine" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="3" cy="3" r="1.1"/></pattern>
<style>text{font-family:Carter}.o{fill:none;stroke:${NAVY};stroke-linejoin:round;stroke-linecap:round}</style></defs>`;
const of = (material, body, more = '') => `<g filter="url(#${material})"${more}>${body}</g>`;
const at = (x, y, body, more = '') => `<g transform="translate(${x} ${y})${more}">${body}</g>`;

// Small things that you find at home
function crown(r, teeth = 21, deep = 0.085) {
  const p = Array.from({ length: teeth * 2 }, (_, i) => [Math.PI * i / teeth, r * (i % 2 ? 1 - deep : 1 + deep)]).map(([a, d]) => `${n(d * Math.cos(a))} ${n(d * Math.sin(a))}`);
  return `M${p[0]}${p.map((_, i) => (i % 2 ? '' : `Q${p[i + 1]} ${p[(i + 2) % p.length]}`)).join('')}Z`;
}
const star = (r, inner = 0.42, k = 5) => `M${Array.from({ length: k * 2 }, (_, i) => [Math.PI * i / k - Math.PI / 2, i % 2 ? r * inner : r]).map(([a, d]) => `${n(d * Math.cos(a))} ${n(d * Math.sin(a))}`).join('L')}Z`;
const cap = (x, y, r, main, print, mark) => at(x, y, of('tin', `<path d="${crown(r)}" fill="${TIN}"/>${of('worn', `<path d="${crown(r * 0.97)}" fill="${main}"/><circle r="${r * 0.7}" fill="${print}"/><circle r="${r * 0.62}" fill="${main}"/><path d="${star(r * 0.52)}" fill="${mark}"/>`)}<circle r="${n(r * 0.84)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>`));
const nail = (x, y, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#9aa4a9"/><circle cx="${n(x - r * 0.3)}" cy="${n(y - r * 0.3)}" r="${n(r * 0.35)}" fill="#fff"/>`;
const stick = (x, y, long, wide, turn = 0, color = WOOD) => at(x, y, of('wood', `<path d="M${wide / 2} 0H${long - wide / 2}Q${long} 0 ${long} ${wide / 2}T${long - wide / 2} ${wide}H${wide / 2}Q0 ${wide} 0 ${wide / 2}T${wide / 2} 0Z" fill="${color}"/>`), ` rotate(${turn})`);
const skewer = (x, y, long, turn, flag) => at(x, y, of('card', `<path d="M4 -${long - 4}L58 -${long - 20} 6 -${long - 40}Z" fill="${flag}"/>`) + of('wood', `<path d="M-3 0L-2.400 -${long - 16} 0 -${long} 2.400 -${long - 16} 3 0Z" fill="#dcb67c"/>`), ` rotate(${turn})`);
const fish = (k, body = BLUE) => `<g transform="scale(${k})"><path d="M-100 6C-70-50 30-56 80-8L112-42C104-14 104 20 114 46L80 14C34 58-66 58-100 6Z" fill="${body}" transform="translate(4 4)"/><path d="M-88 14C-56 48 24 50 72 12C24 26-46 30-88 14Z" fill="${CREAM}"/><path d="M-100 6C-70-50 30-56 80-8L112-42C104-14 104 20 114 46L80 14C34 58-66 58-100 6ZM-58-22Q-42 6-58 36M-30-32Q-14 2-30 14M-4-34Q12-2-4 12M22-30Q38-2 22 10M48-20Q60-2 48 6M-14-42C4-62 30-58 38-38" class="o" stroke-width="6"/><circle cx="-72" cy="-4" r="9" fill="${CREAM}" stroke="${NAVY}" stroke-width="5"/></g>`;
const tomato = (x, y, r) => at(x, y, `<circle r="${r}" fill="#e8452c"/><circle r="${r}" fill="url(#dots)" opacity=".22"/><g fill="${YELLOW}">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="${-r * 0.52}" rx="${r * 0.2}" ry="${r * 0.28}" transform="rotate(${a})"/>`).join('')}</g><circle r="${r}" class="o" stroke-width="4"/>`);
const horse = `<path d="M40 60c-4 9-10 13-13 17-2 2-1 5 1 7l3 8 7-1c0-3-1-5-3-7l-2-8c8-3 15-8 19-16zM72 58c6 8 8 13 6 18-1 3-2 4-4 6l2 9h7c0-3-1-6-2-9l-2-11c0-4 2-8 0-16z" fill="#a9b4ba"/><path d="M91 41c7-8 19-5 23 5 4 10-2 20 5 31-11-1-18-9-17-18 0-7-4-10-9-9z" fill="${RED}"/><path d="M35 54c-4 5-10 6-16 6-4 1-4 5-3 7l-3 11 1 10 7 1c1-3 0-6-1-8l5-10c8 2 17 2 24-3zM80 40c12-3 18 6 16 16-1 6 1 10 5 15 3 4 3 7 1 10l-3 18h-9c0-3 2-8 2-8l3-11c-6-3-13-7-17-14-5-8-4-18 2-26zM30 12l1-9c3 2 6 6 7 10 9 5 14 15 18 24 8 5 18 0 28 1 9 2 13 10 11 19-3 8-11 9-17 7-10 5-22 5-31 2-8-3-12-9-13-18-1-5-1-8-3-12-4-1-8 2-12 4-3 3-7 3-9 0-2-2-2-5 0-8 4-5 8-9 11-14 3-4 6-6 9-6z" fill="${CREAM}"/><path d="M34 7c9-5 19 1 23 10 5 2 9 8 8 14 2 4 2 8-1 11-3-2-6-3-8-5-4-11-10-20-19-24zM50 40Q66 48 82 38L86 54Q66 62 50 54Z" fill="${RED}"/><path d="M56 41Q66 45 78 40L80 48Q66 53 56 49Z" fill="${YELLOW}"/><circle cx="25" cy="24" r="2.600" fill="${NAVY}"/><path d="M12 99H110V107H12Z" fill="#a9b4ba"/>`;

export const pictures = {};
pictures.front = ['-40 230 570 730', `
${skewer(230, 566, 300, -14, RED)}${skewer(244, 566, 262, -6, YELLOW)}
${of('tin', `<path d="M268 340H532V612H268Z" fill="${GOLD}"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${296 + i * 28} 340V612" stroke="#a8752a" stroke-width="5"/><path d="M${302 + i * 28} 340V612" stroke="#f0cf82" stroke-width="3"/>`).join('')}<path d="M268 340H532V384H268Z" fill="#5a2f1c" opacity=".55"/><path d="M268 340H532V404H268Z" fill="url(#dots)" opacity=".35"/>`)}
${at(396, 474, of('wood', '<path d="M-9 40H9V142H-9Z" fill="#ecca93"/>') + of('card', `<path d="M-52-54H56Q74-54 74-36V40Q74 58 56 58H-26L-60 92-48 58H-52Q-70 58-70 40V-36Q-70-54-52-54Z" fill="#b98d57"/><path d="M-51-49H55Q69-49 69-35V39Q69 53 55 53H-29L-50 74-43 53H-51Q-65 53-65 39V-35Q-65-49-51-49Z" fill="#fffdf6"/>`))}
${at(396, 474, of('card', `<path d="M-40 56C-20 66 24 66 42 54L48 76C26 92-22 94-46 78Z" fill="#fff"/><path d="M-34 74L-28 128H-4L-8 80Z" fill="#fff"/><path d="M-31 104L-29 114H-5L-6 104ZM-30 119L-29 123H-4L-5 119Z" fill="${BLUE}"/><path d="M36 60L41 80M30 63L34 83" stroke="${RED}" stroke-width="4"/>`) + of('tin', `<path d="M-46-56L-38-88Q2-102 44-86L54-52Q50-46 44-52 38-44 32-51 26-43 20-50 14-42 8-50 2-42-4-50-10-43-16-51-22-44-28-52-34-46-40-52Z" fill="${RED}"/><path d="M-34-80Q2-92 40-79L42-70Q2-83-37-70Z" fill="${CREAM}"/>`, ' transform="rotate(-5)"'))}
${of('tin', `<path d="M316 520C350 512 366 536 356 566S318 606 302 592 290 528 316 520ZM318 534C302 540 298 574 308 582S338 582 344 562 340 528 318 534Z" fill="#dfe5e8" fill-rule="evenodd"/>`)}
${of('tin', `<path d="M262 602H532V858H262Z" fill="${TIN}"/>${of('worn', `<path d="M266 612H532V850H266Z" fill="${RED}"/><path d="M266 612H532V618H266ZM266 842H532V850H266Z" fill="${YELLOW}"/><path d="M282 628H532V834H282Z" fill="${CREAM}"/><path d="M288 634H532V828H288Z" fill="none" stroke="${NAVY}" stroke-width="3"/>`)}<path d="M258 598H532V610H258Z" fill="#e4e9eb"/>`)}
${of('tin', `<path d="M52 552H270V816H52Z" fill="${TIN}"/>${of('worn', `<path d="M58 556H266V812H58Z" fill="${RED}"/><path d="M58 556H266V566H58ZM58 616H266V624H58Z" fill="${YELLOW}"/><path d="M58 624H266V812H58Z" fill="#e8452c"/><g fill="${YELLOW}">${Array.from({ length: 24 }, (_, i) => `<path d="M162 700L${n(162 + 260 * Math.cos(i * 0.2618))} ${n(700 + 260 * Math.sin(i * 0.2618))} ${n(162 + 260 * Math.cos(i * 0.2618 + 0.13))} ${n(700 + 260 * Math.sin(i * 0.2618 + 0.13))}Z" clip-path="url(#hood)"/>`).join('')}</g><clipPath id="hood"><path d="M58 624H266V812H58Z"/></clipPath>${tomato(236, 756, 30)}${at(176, 692, fish(0.86))}<text x="162" y="606" font-size="38" text-anchor="middle" fill="${CREAM}" textLength="188" lengthAdjust="spacingAndGlyphs">SARDINAS</text>`)}<path d="M58 556H266V600H58Z" fill="#fff" opacity=".12"/><path d="M58 740H266V812H58Z" fill="url(#dots)" opacity=".3"/><g fill="#e4e9eb"><path d="M42 548Q42 542 48 542H56Q62 542 62 548V820Q62 826 56 826H48Q42 826 42 820ZM262 548Q262 542 268 542H274Q280 542 280 548V820Q280 826 274 826H268Q262 826 262 820Z"/></g><path d="M52 544V824M271 544V824" stroke="#8f9aa0" stroke-width="2.500"/>`)}
${at(74, 446, of('tin', horse), ' scale(1.02)')}
${of('tin', `<path d="M36 870C36 740 244 740 244 870L222 866C222 768 58 768 58 866Z" fill="#dbe1e4"/>`)}
${stick(-26, 800, 214, 26, 1)}${of('tin', nail(-2, 814) + nail(60, 815))}
${of('card', `<path d="M-14 812C-26 806-34 824-24 830S-6 822-14 812M-20 826C-30 836-38 842-48 846" fill="none" stroke="#b98d57" stroke-width="6"/><path d="M-14 812C-26 806-34 824-24 830S-6 822-14 812M-20 826C-30 836-38 842-48 846" fill="none" stroke="#f1dcae" stroke-width="3" stroke-dasharray="4 4"/>`)}
${cap(84, 668, 42, YELLOW, CREAM, RED)}${of('tin', nail(84, 668, 7))}
${of('tin', `<circle cx="82" cy="744" r="13" fill="#ff8a1f"/>`)}
${stick(262, 616, 280, 22, -83.5)}${of('tin', nail(272, 598, 5) + nail(296, 368, 5))}
${of('tin', `<path d="M222 288H532V356H236Z" fill="${TIN}"/>${of('worn', `<path d="M236 291H532V353H240Z" fill="${BLUE}"/><path d="M236 296H532V301H236ZM236 343H532V348H236Z" fill="${YELLOW}"/>`)}<text x="390" y="333" font-size="25" text-anchor="middle" fill="${CREAM}" stroke="${NAVY}" stroke-width="5" paint-order="stroke" textLength="212" lengthAdjust="spacingAndGlyphs">Barya lang po sa umaga</text>`)}
${of('tin', `<circle cx="226" cy="322" r="36" fill="#dfe5e8"/><path d="M226 322C230 316 238 322 234 330S216 336 212 324 222 302 236 306 252 326 242 340 210 350 202 336" fill="none" stroke="#6d787e" stroke-width="4"/>`)}
${of('tin', `<path d="M226 322L176 292" fill="none" stroke="#dfe5e8" stroke-width="8"/><path d="M178 294C160 304 132 298 134 280S168 262 180 276 186 290 178 294Z" fill="none" stroke="#dfe5e8" stroke-width="8"/>`)}
${of('card', `<g transform="rotate(-8 214 538)"><path d="M178 520L252 518 254 552 180 554Z" fill="${KRAFT}"/><text x="216" y="546" font-size="29" text-anchor="middle" fill="${NAVY}">CDO</text></g>`)}
`];
const sole = `<path d="M0-77C44-79 78-44 77 1S42 79-2 77-78 42-77-2-44-76 0-77Z"`;
pictures.wheel = ['-85 -85 170 170', of('foam', `${sole} fill="${CREAM}"/>`) + `<g transform="scale(.9)">${of('foam', `${sole} fill="${BLUE}"/><clipPath id="s">${sole}/></clipPath><g clip-path="url(#s)"><path d="M-80-50C-30-20 20-70 80-34V-6C30-44-30 8-80-24Z" fill="${CREAM}"/><path d="M-80 34C-30 60 30 14 80 44V58C30 30-30 76-80 50Z" fill="#ff7bb0"/></g><g fill="#174a80"><circle cx="-44" cy="6" r="8"/><circle cx="46" cy="16" r="8"/><circle cx="4" cy="-54" r="8"/></g>`)}</g>` + cap(0, 0, 25, RED, CREAM, YELLOW) + of('tin', nail(0, 0, 5))];
const wide = title.reduce((sum, { w }) => sum + w, 0);
const faces = [YELLOW, CREAM, RED, '#39a7d8', CREAM, YELLOW, '#39a7d8', RED];
let left = 0;
pictures['name-toy'] = [`0 0 ${wide} 178`, `<pattern id="flute" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(39)"><path d="M0 0H4.500V9H0Z" fill="#6f4a24"/></pattern>` + title.map(({ outer, d, w }, i) => {
  const slab = (k, fill) => `<path d="${outer}" transform="translate(${n(k * 2.2)} ${n(k * 1.8)})" fill="${fill}" stroke="${fill}" stroke-width="4" stroke-linejoin="round"/>`;
  const body = at((left += w) - w + 6, 8, of('card', slab(6, '#8a6236') + slab(5, KRAFT) + slab(4.4, '#a97c46') + slab(4.4, 'url(#flute)') + slab(2.4, '#a97c46') + slab(2.4, 'url(#flute)') + slab(1, '#8a6236')) + `<path d="${d}" fill="${KRAFT}" stroke="${KRAFT}" stroke-width="4" stroke-linejoin="round" fill-rule="evenodd"/>${of('paint', `<path d="${d}" fill="${faces[i]}" fill-rule="evenodd"/>`)}<path d="${d}" fill="none" stroke="#e4bf88" stroke-width="3.500" stroke-linejoin="round"/>`);
  return body;
}).join('')];
pictures.stick = ['-13 0 26 590', at(11, 4, of('wood', `<path d="M11 0H567Q578 0 578 11T567 22H11Q0 22 0 11T11 0Z" fill="${WOOD}"/>`), ' rotate(90)') + of('tin', nail(0, 22, 5) + nail(0, 560, 5))];


// The back of the jeep. The chalk drawings of the seat with no paint use the same outlines.
const [wire, bar] = ['#c9d2d6', (d, w = 9) => ({ d, line: w, m: 'wire' })];
const plank = (x, y, w, h) => `M${x + h / 2} ${y}H${x + w - h / 2}Q${x + w} ${y} ${x + w} ${y + h / 2}Q${x + w} ${y + h} ${x + w - h / 2} ${y + h}H${x + h / 2}Q${x} ${y + h} ${x} ${y + h / 2}Q${x} ${y} ${x + h / 2} ${y}Z`;
const disc = (x, y, r) => `M${x - r} ${y}C${x - r} ${y - r * 0.55} ${x - r * 0.55} ${y - r} ${x} ${y - r}C${x + r * 0.55} ${y - r} ${x + r} ${y - r * 0.55} ${x + r} ${y}C${x + r} ${y + r * 0.55} ${x + r * 0.55} ${y + r} ${x} ${y + r}C${x - r * 0.55} ${y + r} ${x - r} ${y + r * 0.55} ${x - r} ${y}Z`;
const box = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
export const outline = {
  tail: [
    bar('M12 78H112Q152 78 152 118V606'), bar('M12 112H78Q106 112 106 140V606'),
    { m: 'flap', d: 'M10 622H84L80 694 14 698Z' }, { m: 'rim', d: 'M10 58H26Q32 58 32 64V618Q32 624 26 624H10Z' },
    { m: 'lamp', d: disc(58, 470, 25) }, { m: 'stick', d: plank(-14, 598, 336, 26) },
  ],
  peg: [
    bar('M226 428C204 420 176 420 152 398', 7), bar('M236 428C268 418 292 380 296 346M296 346C284 326 288 312 296 324S310 326 300 344', 7),
    { m: 'paper', d: 'M158 162L282 152 292 316 170 326Z' },
    { m: 'peg', d: 'M206 300L228 298 231 452 206 604H184L208 446Z' }, { m: 'peg', d: 'M234 298L256 300 252 446 276 604H254L231 452Z' },
    { m: 'spring', d: 'M200 432H262V462H200Z' },
  ],
  load: [
    { m: 'match', d: box(36, 106, 206, 86) }, { m: 'match', d: 'M66 46L206 36 211 96 70 106Z' },
  ],
};
const [flap, rimmed, lamp, step] = outline.tail.slice(2).map(({ d }) => d);
const [left2, right2] = outline.peg.slice(0, 2).map(({ d }) => d);
const wires = (d, w) => of('tin', `<path d="${d}" fill="none" stroke="${wire}" stroke-width="${w}" stroke-linecap="round"/>`);
pictures.tail = ['-15 0 345 700', `${wires(outline.tail[0].d, 10)}${wires(outline.tail[1].d, 10)}
${of('card', `<path d="${flap}" fill="${KRAFT}"/><text x="47" y="668" font-size="21" text-anchor="middle" fill="${NAVY}" textLength="60" lengthAdjust="spacingAndGlyphs">AMPING</text>`)}
${of('tin', `<path d="${rimmed}" fill="#e4e9eb"/>`)}${cap(58, 470, 25, RED, CREAM, YELLOW)}${of('tin', nail(58, 470, 5))}
${of('wood', `<path d="${step}" fill="${WOOD}"/>`)}${of('tin', nail(20, 611) + nail(286, 611))}`];
const [, , paper, leg, leg2, coil] = outline.peg.map(({ d }) => d);
pictures.peg = ['-15 0 345 700', `${wires(right2, 7)}
${of('card', `<path d="${paper}" fill="#fffdf6"/><path d="M200 156 206 323M244 153 252 319M160 238 288 230" stroke="${NAVY}" stroke-opacity=".12" stroke-width="2"/><g transform="rotate(-4 224 240)"><text x="224" y="196" font-size="21" text-anchor="middle" fill="${NAVY}" textLength="98" lengthAdjust="spacingAndGlyphs"># README</text><path d="M176 216H270M176 234H262M176 252H268" stroke="${BLUE}" stroke-width="6" stroke-linecap="round"/><path d="M178 272H270" stroke="${RED}" stroke-width="8" stroke-linecap="round" stroke-dasharray="0 15"/></g>`)}
${of('peg', `<path d="${leg}" fill="${WOOD}"/>`)}${of('peg', `<path d="${leg2}" fill="${WOOD}"/>`)}
${of('tin', Array.from({ length: 5 }, (_, i) => `<path d="M202 ${436 + i * 6}Q231 ${444 + i * 6} 260 ${434 + i * 6}" fill="none" stroke="${wire}" stroke-width="5" stroke-linecap="round"/>`).join('') + `<path d="M206 436L212 372M256 436L250 372" stroke="${wire}" stroke-width="4" stroke-linecap="round"/>`)}
${wires(left2, 7)}`];
const matches = (x, y, k) => Array.from({ length: k }, (_, i) => `<path d="M${x + i * 11} ${y}v22" stroke="${WOOD}" stroke-width="6"/><circle cx="${x + i * 11}" cy="${y}" r="6" fill="#8c1f1a"/>`).join('');
pictures.load = ['0 0 560 200', `${at(82, 34, of('card', matches(0, 0, 10)), ' rotate(-4)')}
${of('card', `<path d="${outline.load[1].d}" fill="#2f6f8f"/><path d="M80 54 198 45 202 89 83 98Z" fill="${YELLOW}"/>${at(140, 71, `<path d="${star(21)}" fill="${RED}"/>`)}`)}
${of('card', '<path d="M100 32L102 120M188 30L190 120" fill="none" stroke="#c98a4b" stroke-width="7"/>')}
${of('card', `<path d="${outline.load[0].d}" fill="${RED}"/><path d="M36 172H242V192H36Z" fill="#5b3a2a"/><path d="M48 116H230V164H48Z" fill="${YELLOW}"/><path d="M48 116H230V164H48Z" fill="url(#fine)" opacity=".25"/><text x="139" y="153" font-size="33" text-anchor="middle" fill="${NAVY}" textLength="156" lengthAdjust="spacingAndGlyphs">POSPORO</text>`)}`];
pictures.fender = ['0 0 208 112', of('tin', '<path d="M8 104C8 -28 200 -28 200 104L180 100C180 2 28 2 28 100Z" fill="#dbe1e4"/>')];
pictures.band = ['0 0 620 70', of('tin', `<path d="M0 2H620V66H0Z" fill="${TIN}"/>${of('worn', `<path d="M-20 5H640V63H-20Z" fill="${BLUE}"/><path d="M-20 10H640V15H-20ZM-20 53H640V58H-20Z" fill="${YELLOW}"/>`)}`)];
pictures.frame = ['0 0 620 270', of('tin', `<path d="M0 0H620V264H0ZM42 30Q30 30 30 42V222Q30 234 42 234H578Q590 234 590 222V42Q590 30 578 30Z" fill="${TIN}" fill-rule="evenodd"/>`) + of('tin', nail(15, 16, 5) + nail(605, 16, 5) + nail(15, 248, 5) + nail(605, 248, 5))];
pictures.seat = ['0 0 460 170', of('foam', `<path d="M10 180V60Q10 34 36 34H424Q450 34 450 60V180Z" fill="${RED}"/>`) + of('card', '<path d="M176 46 230 8 284 46" fill="none" stroke="#efe0bd" stroke-width="5"/>') + of('card', `<path d="M136 44H326V128H136Z" fill="${KRAFT}"/><text x="231" y="101" font-size="44" text-anchor="middle" fill="${NAVY}">Diri ka!</text>`) + of('tin', nail(150, 56, 5) + nail(312, 56, 5))];
// The label itself is plain color from the page. This picture has only the tin that shows through it, the light and the dirt.
pictures.label = ['0 0 620 256', `<filter id="skin" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".03 .045" numOctaves="4" seed="7" result="w"/><feColorMatrix in="w" values="0 0 0 0 .8  0 0 0 0 .83  0 0 0 0 .85  -16 0 0 0 3.9" result="tin"/><feTurbulence type="fractalNoise" baseFrequency=".009 .014" numOctaves="2" seed="4" result="d"/><feColorMatrix in="d" values="0 0 0 0 .1  0 0 0 0 .04  0 0 0 0 .12  0 .7 0 0 -.3" result="low"/><feColorMatrix in="d" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 .5 0 -.22" result="high"/><feMerge result="all"><feMergeNode in="low"/><feMergeNode in="high"/><feMergeNode in="tin"/></feMerge><feComposite in="all" in2="SourceAlpha" operator="in"/></filter><path d="M0 0H620V256H0Z" filter="url(#skin)"/>${of('tin', '<path d="M0 0H620V12H0ZM0 244H620V256H0Z" fill="#e4e9eb"/>')}`];

// The fish on the label of the visitor. Each name gets one of these flavors.
const slice = (r, skin, flesh, core) => `<circle r="${r}" fill="${skin}"/><circle r="${r * 0.82}" fill="${flesh}"/>${core}<circle r="${r}" class="o" stroke-width="5"/>`;
const wedges = (r, k, color) => Array.from({ length: k }, (_, i) => `<path d="M0 ${-r * 0.16}L${n(-r * 0.2)} ${n(-r * 0.66)}Q0 ${n(-r * 0.82)} ${n(r * 0.2)} ${n(-r * 0.66)}Z" fill="${color}" transform="rotate(${360 * i / k})"/>`).join('');
const drop = 'M0-34C20-8 26 4 26 14C26 30 14 38 0 38S-26 30-26 14C-26 4-20-8 0-34Z';
export const flavors = [
  [BLUE, tomato(0, 0, 34)],
  ['#3c8d5a', `<path d="M-34-22C-20 30 10 44 44 30C20 30 2 6-8-26Z" fill="${RED}"/><path d="M-34-22C-20 30 10 44 44 30C20 30 2 6-8-26ZM-22-26L-26-44" class="o" stroke-width="5"/><path d="M-38-20Q-22-34-6-26L-14-18-22-24-30-14Z" fill="#3c8d5a" stroke="${NAVY}" stroke-width="4"/>`],
  ['#4a78b8', slice(34, '#6b4324', '#fffdf6', '<circle r="15" fill="#dfe9ee"/>')],
  ['#d9822b', slice(33, '#3c8d3f', '#ffd36b', wedges(33, 8, '#f59b23'))],
  ['#7c93a3', `<g fill="#3a1d14"><path d="${drop}"/></g><path d="M-10 14Q-8 24 2 26" fill="none" stroke="#c98a5a" stroke-width="5" stroke-linecap="round"/><path d="${drop}" class="o" stroke-width="5"/>`],
  [BLUE, `<path d="M-36-20C-30 26 12 44 40 14L34 6C12 22-16 8-24-24Z" fill="${YELLOW}"/><path d="M-36-20C-30 26 12 44 40 14L34 6C12 22-16 8-24-24ZM-28 0C-10 26 14 26 34 12" class="o" stroke-width="5"/>`],
  ['#3c8d5a', `<path d="M-30 6C-34-26 4-40 26-20C44 0 30 34 2 34C-16 34-28 24-30 6Z" fill="#ffb01f"/><path d="M-30 6C-34-26 4-40 26-20C44 0 30 34 2 34C-16 34-28 24-30 6ZM18-26L26-42" class="o" stroke-width="5"/><path d="M26-38C40-48 52-42 56-32 42-26 32-28 26-38Z" fill="#3c8d5a" stroke="${NAVY}" stroke-width="4"/>`],
  ['#b0508c', `<path d="M-30 12C-34-12-10-14-4-40H4C10-14 34-12 30 12C28 32-28 32-30 12Z" fill="#f6efe6"/><path d="M-30 12C-34-12-10-14-4-40H4C10-14 34-12 30 12C28 32-28 32-30 12ZM-4-36C-14 0-12 16-8 26M4-36C14 0 12 16 8 26" class="o" stroke-width="5"/>`],
].map(([body, taste], i) => at(220 * i + 112, 62, `<g transform="rotate(-6)">${fish(0.82, body)}</g>`) + at(220 * i + 172, 100, taste)).join('');

// Under the street: the edge of a cardboard base, and a woven mat on the floor.
const strand = (x, y, w, h, c) => `<path d="M${x + 0.6} ${y + 0.6}H${x + w - 0.6}V${y + h - 0.6}H${x + 0.6}Z" fill="${c}"/>`;
const straw = i => ({ 2: '#b5347c', 3: '#b5347c', 9: '#2f8f63' }[i] ?? ['#d9b97a', '#cfae6c', '#dfc188'][i * 5 % 3]);
export const mat = `<path d="M0 0H192V192H0Z" fill="#7d5f33"/>${Array.from({ length: 256 }, (_, i) => [i % 16, i >> 4]).filter(([x, y]) => (x + y) % 2).map(([x, y]) => strand(x * 12 - 6, y * 12, 24, 12, straw(y)) + strand((x + 1) % 16 * 12, y * 12, 12, 12, straw((x + 1) % 16))).join('')}`;
export const board = `<path d="M0 0H60V34H0Z" fill="#6b4a26"/><path d="M-15 17Q-7.500 -3 0 17T15 17 30 17 45 17 60 17 75 17" fill="none" stroke="#b98d57" stroke-width="4"/><path d="M0 0H60V5H0ZM0 29H60V34H0Z" fill="#d3aa74"/><path d="M0 34H60V60H0Z" fill="url(#under)"/><linearGradient id="under" x2="0" y2="1"><stop stop-color="#1d1430" stop-opacity=".6"/><stop offset="1" stop-color="#1d1430" stop-opacity="0"/></linearGradient>`;

// The street is a stage of cut paper with cotton threads as wires. It is a little out of focus, like a photo of a small toy.
const tint = { ink: '#6d2f49', wall: '#fff0d2', wall2: '#f7dfb4', stone: '#efb7a6', stone2: '#fbd9c2', roof: '#d9533f', dark: '#7a3350', glass: '#8fd0d0', cyan: '#4fb5c4', leaf: '#3f9a72', leaf2: '#74bd84', trunk: '#a8583f', nut: '#7a3d30', pole: '#8f4a60', metal: '#bfa9b4', wood: '#b9683f', red: '#e2503a', yellow: '#f9c237', orange: '#f58a34', white: '#fffaf0', skin: '#c97f56', hair: '#4e2236', denim: '#5a6cc0', water: '#4fb1c4', steel: '#c95f4c', hide: '#7a5c6c', walk: '#e59d7c', wire: '#8f4256', cloud: '#fff0d8', hill: '#f7a47c', hill2: '#ec8c6e', block: '#e27a69', pane: '#ffe0a8', sky: '#fff0d2', road: '#57496f', lane: '#ffd21f' };
const cutout = (id, rough, dx, dy, blur, dark) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="8" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="${rough}" xChannelSelector="R" yChannelSelector="G" result="p"/><feTurbulence type="fractalNoise" baseFrequency=".09 .12" numOctaves="4" seed="2" result="d"/><feDiffuseLighting in="d" surfaceScale="1.5" diffuseConstant="1.1" lighting-color="#fff" result="d"><feDistantLight azimuth="235" elevation="64"/></feDiffuseLighting><feBlend in="p" in2="d" mode="multiply" result="a"/><feComposite in="a" in2="p" operator="in" result="a"/><feOffset in="p" dx="-1.200" dy="-1.200" result="o"/><feComposite in="a" in2="o" operator="out" result="e"/><feColorMatrix in="e" values="1 0 0 0 .3  0 1 0 0 .3  0 0 1 0 .3  0 0 0 .8 0" result="e"/><feMerge result="m"><feMergeNode in="a"/><feMergeNode in="e"/></feMerge><feDropShadow in="m" dx="${dx}" dy="${dy}" stdDeviation="${blur}" flood-color="#5a1c3c" flood-opacity="${dark}"/></filter>`;
const letters = ({ t, x, y, h, m }) => `<text x="${x}" y="${y + h * 0.5}" font-size="${h * 1.3}" text-anchor="middle" fill="${tint[m]}">${t}</text>`;
const cut = list => list.map(s => (s.t ? letters(s) : s.line ? `<path d="${s.d}" fill="none" stroke="${tint[s.m]}" stroke-width="${s.line}" stroke-linecap="round" stroke-linejoin="round" filter="url(#thread)"/>` : `<path d="${s.d}" fill="${tint[s.m]}" filter="url(#cut)"/>`)).join('');
const stage = `${cutout('cut', 5, 3, 5, 3, 0.4)}<filter id="thread" filterUnits="userSpaceOnUse" x="-20" y="-20" width="${WIDTH + 40}" height="920"><feDropShadow dx="2" dy="4" stdDeviation="1.500" flood-color="#5a1c3c" flood-opacity=".35"/></filter>`;
pictures['street/paper'] = [`0 0 ${WIDTH} 870`, stage + cut(shapes.near), 0.6, 26];
pictures['street/paper-far'] = [`0 0 ${FAR_WIDTH} 870`, cutout('cut', 6, 4, 6, 6, 0.3) + cut(shapes.far), 0.6, 28];
// The page gives the sky its color, so here it is only the light on the paper.
pictures['page-toy'] = [`0 110 ${SIZE} ${SIZE}`, `${stage}<g opacity=".16">${cut(page.slice(0, 1))}</g>${cut(page.slice(1))}`, 1.2, 34];
pictures.flags = ['0 0 120 38', `${cutout('cut', 2, 1.5, 3, 1.5, 0.45)}<path d="M-5 4H125" stroke="${CREAM}" stroke-width="3"/>${[YELLOW, RED, CREAM].map((c, k) => `<path d="M${k * 40 + 2} 2H${k * 40 + 38}L${k * 40 + 20} 31Z" fill="${c}" filter="url(#cut)"/>`).join('')}`];
const props = cutout('cut', 5, 4, 7, 5, 0.32);
pictures.sun = ['0 0 236 240', `${props}<path d="${disc(114, 114, 106)}" fill="#fff0c9" filter="url(#cut)"/><path d="${disc(114, 114, 88)}" fill="#fff8e2" filter="url(#cut)"/>`, 1.5];
pictures.moon = ['0 0 104 108', `${props}<path d="M60 8A43 43 0 1 0 92 66A36 36 0 1 1 60 8Z" fill="#ffe08a" filter="url(#cut)"/>`];
pictures.grain = ['0 0 240 240', '<filter id="grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".1 .125" numOctaves="4" seed="2" stitchTiles="stitch" result="d"/><feDiffuseLighting in="d" surfaceScale="1.5" diffuseConstant="1.1" lighting-color="#fff"><feDistantLight azimuth="235" elevation="64"/></feDiffuseLighting><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .06  0 0 0 0 .2  -.75 0 0 0 .68"/></filter><path d="M0 0H240V240H0Z" filter="url(#grain)"/>', 1, 40];
pictures.tag = ['0 0 230 70', `${props}<path d="M8 6L222 10 220 60 6 62Z" fill="${RED}" filter="url(#cut)"/><path d="M14 11L216 14 214 55 12 57Z" fill="${YELLOW}" filter="url(#cut)"/><path d="M46 -2V16M184 -2V17" stroke="#fff6e0" stroke-width="2"/><path d="M41 13L51 21M51 13L41 21M179 14L189 22M189 14L179 22" stroke="${NAVY}" stroke-width="2.500" stroke-linecap="round"/>`];

// The back of the jeep and the place of the driver. It is night outside.
const all = `0 0 ${SIZE} ${SIZE}`;
const night = { view: '#4a2596', hill: '#331a78', wire: '#23124f', house: '#6a45b5', house2: '#8c4a9e', tile: '#2f1763', pane: '#ffd873', trunk: '#23124f', frond: '#2b1a66', pole: '#23124f', ground: '#443a72', road: '#57496f', lane: '#ffd21f', line: CREAM, flag0: YELLOW, flag1: RED, flag2: CREAM };
const lined = { ceiling: '#e3bd84', beam: '#b97c44', trim: RED, bulb: '#fff0b8', canvas: BLUE, tassel: YELLOW, post: '#dfe5e8', sill: '#dfe5e8', back: RED, seam: '#a8261f', seat: '#e8452c', front: TIN, stripe: BLUE, floor: '#6a5a8c', stud: '#8373a8', rail: '#dfe5e8', strap: CREAM, grip: YELLOW, cord: RED, cord2: CREAM };
const scissors = (list, colors, id = 'cut') => list.map(({ m, d }) => `<path d="${d}" fill="${colors[m]}" filter="url(#${id})"/>`).join('');
const fold = cutout('cut', 3, 2, 3, 2, 0.35);
pictures['hull-toy'] = [all, fold + scissors(hull, lined), 1.2, 34];
pictures['windows-toy'] = [all, fold + scissors(windows, night), 1, 32];
pictures['ahead-toy'] = [all, `${cutout('cut', 1.2, 1, 1.5, 1, 0.3)}${scissors(ahead, night)}`, 1.6, 32];

const look = Object.fromEntries(back.map(({ m, d }) => [m, d]));
const twins = m => back.filter(s => s.m === m).map(s => s.d);
const can = (x, name, body) => at(x, 707, of('tin', `<path d="M0 0H154V148H0Z" fill="${TIN}"/>${of('worn', `<path d="M4 4H150V144H4Z" fill="${body}"/><path d="M4 4H150V12H4ZM4 46H150V52H4Z" fill="${YELLOW}"/>`)}<text x="77" y="38" font-size="27" text-anchor="middle" fill="${CREAM}" stroke="${NAVY}" stroke-width="5" paint-order="stroke" textLength="122" lengthAdjust="spacingAndGlyphs">${name}</text>`) + at(77, 98, of('card', fish(0.52))));
pictures['back-toy'] = [all, `${twins('tire').map(d => of('foam', `<path d="${d}" fill="${BLUE}"/><path d="${d}" fill="none" stroke="${CREAM}" stroke-width="16"/>`)).join('')}
${of('tin', `<path d="${look.body}" fill="${TIN}"/>${of('worn', `<path d="${look.body}" fill="${RED}"/><path d="M120 560H1000V580H120ZM120 594H1000V602H120Z" fill="${YELLOW}"/><path d="M120 602H1000V930H120Z" fill="${BLUE}"/>`)}`)}
${of('tin', `<path d="${look.gutter}" fill="#e4e9eb"/>`)}
${can(240, 'SARDINAS', '#e8452c')}${can(726, 'POSPORO', '#2f6f8f')}
${stick(244, 262, 592, 24, 90)}${stick(900, 262, 592, 24, 90)}
${of('tin', `<path d="${look.plate}" fill="${TIN}"/>${of('worn', `<path d="M306 140H814V220H306Z" fill="${NAVY}"/><path d="M306 146H814V151H306ZM306 209H814V214H306Z" fill="${YELLOW}"/>`)}`)}
${[176, 944].map(x => cap(x, 640, 28, RED, CREAM, YELLOW) + cap(x, 724, 28, YELLOW, CREAM, RED)).join('')}
${stick(136, 858, 848, 28)}${of('tin', nail(170, 872) + nail(560, 872) + nail(950, 872))}
${twins('flap').map((d, i) => of('card', `<path d="${d}" fill="${KRAFT}"/>${at(i ? 869 : 251, 1012, `<path d="${star(28)}" fill="${RED}"/>`)}`)).join('')}
${of('tin', `<path d="${look.bumper}" fill="#dfe5e8"/>`)}${of('card', `<path d="M420 908H700V958H420Z" fill="${KRAFT}"/><text x="560" y="945" font-size="36" text-anchor="middle" fill="${NAVY}" textLength="190" lengthAdjust="spacingAndGlyphs">AMPING</text>`)}${of('tin', nail(120, 933) + nail(1000, 933))}`, 1.2, 36];

// The driver sits on the left. The windshield is a hole: the book stands behind it.
const glass = 'M156 268H964Q1008 268 1008 312V656Q1008 700 964 700H156Q112 700 112 656V312Q112 268 156 268Z';
const seatback = (x, y, w, color) => of('foam', `<path d="M${x} 1020V${y + 60}Q${x} ${y} ${x + 60} ${y}H${x + w - 60}Q${x + w} ${y} ${x + w} ${y + 60}V1020Z" fill="${color}"/>`);
// A line has no width for a filter, so the empty box shows it how much room the sleeve needs.
const sleeve = (d, room) => of('foam', `<path d="${room}" fill="none"/><path d="${d}" fill="none" stroke="${CREAM}" stroke-width="56" stroke-linecap="round"/>`);
const scroll = 'M88 262C84 214 116 190 150 196S184 240 160 246 132 224 146 216M150 196C176 176 210 178 232 196';
// The wall is larger than the hole in front of it, so that no gap opens when the parts move sideways.
pictures.cabin = [all, `${of('tin', `<path d="M${curve(1.06)}L1090 792H850V1052H270V792H30Z${glass}" fill="${TIN}" fill-rule="evenodd"/>${of('worn', `<path d="M${curve(1.045)}L1082 792H842V1048H278V792H38Z${glass}" fill="${BLUE}" fill-rule="evenodd"/>`)}`)}
<path d="M${curve(1.01)}" fill="none" stroke="${YELLOW}" stroke-width="7"/><path d="M${curve(0.985)}" fill="none" stroke="${CREAM}" stroke-width="3"/>
${['', ' transform="translate(1120 0) scale(-1 1)"'].map(flip => `<g${flip}><path d="${scroll}" fill="none" stroke="${CREAM}" stroke-width="7" stroke-linecap="round"/><path d="M86 300V690" stroke="${YELLOW}" stroke-width="6" stroke-linecap="round"/>${at(206, 238, `<path d="${star(20)}" fill="${YELLOW}"/>`)}</g>`).join('')}
${of('tin', `<path d="${glass}" fill="none" stroke="#dfe5e8" stroke-width="18"/>`)}
${of('tin', `<path d="M30 706H1090V806H30Z" fill="${TIN}"/>${of('worn', `<path d="M30 712H1090V800H30Z" fill="${YELLOW}"/><path d="M30 718H1090V724H30ZM30 788H1090V794H30Z" fill="${RED}"/>`)}`)}
<text x="852" y="768" font-size="37" text-anchor="middle" fill="${NAVY}" textLength="374" lengthAdjust="spacingAndGlyphs">Basta driver, seenzoner</text>
${stick(24, 690, 1072, 26)}${at(880, 610, of('tin', horse), ' scale(.9)')}
${of('tin', `<circle cx="318" cy="700" r="168" fill="none" stroke="${NAVY}" stroke-width="24"/>`)}
${seatback(640, 790, 330, '#e8452c')}
${of('tin', '<path d="M396 114H724Q746 114 746 136V210Q746 232 724 232H396Q374 232 374 210V136Q374 114 396 114Z" fill="#dfe5e8"/>')}${of('card', '<path d="M398 128H722Q732 128 732 138V208Q732 218 722 218H398Q388 218 388 208V138Q388 128 398 128Z" fill="#fffdf6"/>')}`, 1.4, 40];
const bubble = 'M222 462H414Q452 462 452 500V640Q452 654 446 662L474 722 398 678H222Q184 678 184 640V500Q184 462 222 462Z';
pictures.driver = ['110 370 560 660', `
${sleeve('M216 790C176 776 158 742 160 706', 'M110 660H260V840H110Z')}${of('peg', `<circle cx="158" cy="664" r="33" fill="${WOOD}"/><path d="M146 640Q168 626 186 646" fill="none" stroke="${WOOD}" stroke-width="16" stroke-linecap="round"/>`)}
${seatback(150, 770, 340, RED)}
${of('card', '<path d="M186 792C190 716 236 690 318 690S446 716 450 792Z" fill="#fff"/><path d="M196 742C240 726 396 726 440 742L444 758C396 744 240 744 192 758Z" fill="#2d6fb3"/>')}
${of('card', `<path d="${bubble}" fill="#8a6236" transform="translate(7 5)"/><path d="${bubble}" fill="${KRAFT}"/>`)}
<g transform="rotate(-3 318 600)" fill="${BLUE}" opacity=".82"><text x="318" y="596" font-size="48" text-anchor="middle" textLength="216" lengthAdjust="spacingAndGlyphs">SARDINAS</text><path d="M212 660V634H200L222 610 244 634H232V660ZM404 660V634H392L414 610 436 634H424V660Z"/><text x="318" y="648" font-size="25" text-anchor="middle" textLength="116" lengthAdjust="spacingAndGlyphs">THIS WAY UP</text></g>
${of('card', '<path d="M298 500H338V680H298Z" fill="#e9d6a8" opacity=".5"/>')}
${of('tin', `<path d="M196 520C196 420 236 392 318 392S440 420 440 520C400 536 372 508 318 508S236 536 196 520Z" fill="${RED}"/><path d="M262 512C262 470 374 470 374 512C346 504 290 504 262 512Z" fill="#7a1712"/><path d="M258 516Q318 496 378 516L378 526Q318 506 258 526Z" fill="${CREAM}"/><circle cx="318" cy="394" r="9" fill="${CREAM}"/>`)}
${of('peg', `<path d="M470 822L560 816 566 790 596 792 590 842 480 856Z" fill="${WOOD}"/><path d="M516 704C508 764 536 808 580 808S652 764 644 704C642 692 620 692 618 706 618 744 604 764 580 764S542 744 542 706C540 692 518 692 516 704Z" fill="${WOOD}"/>`)}
${sleeve('M432 780C446 812 466 834 500 838', 'M380 730H560V890H380Z')}`, 1.4, 40];
const limb = 'M52 1220V150A56 56 0 1 1 108 150V1220Z';
pictures.hand = ['0 0 160 1200', `${of('peg', `<path d="${limb}" fill="${WOOD}"/>`)}${of('peg', `<circle cx="122" cy="74" r="22" fill="${WOOD}"/>`)}${of('foam', `<path d="M42 176H118V216H42Z" fill="${RED}"/>`)}`, 2, 40];
