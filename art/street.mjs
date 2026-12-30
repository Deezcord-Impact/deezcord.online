// The street behind the jeep, once, as plain shapes. 10 units = 1/100 of the stage height.
// Each shape: m = material, d = path (absolute M L H V Q C Z), line = stroke only, t = sign text.
export const WIDTH = 5760;
export const FAR_WIDTH = 2880;

const near = [];
const far = [];
export const nodes = [[34, 474], [195, 422], [364, 404], [612, 376], [795, 416], [1000, 508], [1140, 560], [1300, 452], [1420, 560], [1518, 380], [1650, 470], [1760, 380], [1900, 560], [2072, 390], [2210, 462], [2334, 372], [2486, 426], [2640, 544], [2760, 432], [2960, 384], [3134, 544], [3330, 372], [3482, 584], [3634, 372], [3786, 584], [3938, 372], [4090, 584], [4220, 440], [4394, 500], [4580, 392], [4690, 500], [4780, 548], [4868, 548], [4954, 432], [5102, 432], [5224, 470], [5380, 470], [5560, 380], [5700, 500]];
let layer = near;

const add = (m, d, extra) => layer.push({ m, d, ...extra });
const line = (m, d, w = 5) => add(m, d, { line: w });
const text = (x, y, h, t, m = 'ink') => add(m, '', { t, x, y, h });
const rect = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
const poly = (...p) => `M${p.map(([x, y]) => `${x} ${y}`).join('L')}Z`;
const oval = (x, y, a, b = a) => {
  const k = 0.5523;
  return `M${x - a} ${y}C${x - a} ${y - b * k} ${x - a * k} ${y - b} ${x} ${y - b}C${x + a * k} ${y - b} ${x + a} ${y - b * k} ${x + a} ${y}C${x + a} ${y + b * k} ${x + a * k} ${y + b} ${x} ${y + b}C${x - a * k} ${y + b} ${x - a} ${y + b * k} ${x - a} ${y}Z`;
};
const arch = (x, y, w, h) => `M${x} ${y + h}V${y + w * 0.7}Q${x} ${y + w * 0.25} ${x + w / 2} ${y}Q${x + w} ${y + w * 0.25} ${x + w} ${y + w * 0.7}V${y + h}Z`;

function person(x, head, shirt, extra) {
  const hip = extra === 'seated' ? head + 76 : head + 124;
  add('skin', rect(x - 6, head + 10, 12, 18));
  add(shirt, `M${x - 24} ${hip}V${head + 48}Q${x - 22} ${head + 24} ${x} ${head + 24}Q${x + 22} ${head + 24} ${x + 24} ${head + 48}V${hip}Z`);
  if (extra !== 'seated') add('denim', `M${x - 20} ${head + 124}H${x + 20}L${x + 18} 815H${x + 4}L${x} ${head + 160}L${x - 4} 815H${x - 18}Z`);
  add('skin', oval(x, head, 17, 19));
  add('hair', `M${x - 19} ${head + 4}Q${x - 24} ${head - 25} ${x} ${head - 25}Q${x + 24} ${head - 25} ${x + 19} ${head + 4}L${x + 13} ${head - 8}L${x + 3} ${head - 4}L${x - 8} ${head - 10}Z`);
  if (extra === 'bag') add('red', rect(x + 16, head + 40, 26, 56));
}

function frond(cx, cy, dx, dy, lift) {
  const up = [];
  const down = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = cx + dx * t;
    const y = cy + dy * t * t - lift * 4 * t * (1 - t);
    up.push([x, y - 5 * (1 - t)]);
    if (i) down.unshift([x - dx * 0.035, y + 40 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12))], [x, y + 4]);
  }
  add('leaf', poly(...up, ...down));
}

function palm(x, top, lean) {
  const mid = (820 + top) / 2;
  add('trunk', `M${x - 17} 820Q${x + lean * 0.1 - 6} ${mid} ${x + lean - 8} ${top}H${x + lean + 9}Q${x + lean * 0.1 + 18} ${mid} ${x + 17} 820Z`);
  for (let i = 1; i < 9; i++) {
    const t = i / 9;
    const bx = (1 - t) ** 2 * x + 2 * t * (1 - t) * (x + lean * 0.1 + 6) + t * t * (x + lean);
    line('ink', `M${bx - 11} ${820 + (top - 820) * t}L${bx + 11} ${814 + (top - 820) * t}`, 4);
  }
  for (const [dx, dy, l] of [[-170, 90, 34], [170, 96, 34], [-128, -14, 40], [134, -8, 40], [-104, 176, 6], [112, 170, 6], [-14, -96, 0]]) frond(x + lean, top + 6, dx, dy, l);
  for (const [a, b] of [[-14, 18], [10, 22], [-2, 34]]) add('nut', oval(x + lean + a, top + b, 13));
}

function post(x) {
  add('pole', rect(x - 9, 84, 18, 736));
  add('pole', rect(x - 74, 126, 148, 13));
  add('pole', rect(x - 52, 164, 104, 11));
  add('metal', `M${x + 14} 204Q${x + 14} 194 ${x + 37} 194Q${x + 60} 194 ${x + 60} 204V272Q${x + 60} 282 ${x + 37} 282Q${x + 14} 282 ${x + 14} 272Z`);
  for (const [a, y, sag] of [[-68, 124, 52], [-30, 124, 66], [30, 124, 60], [68, 124, 74], [-46, 162, 80], [46, 162, 92]]) line('wire', `M${x + a} ${y}Q${x + a + 360} ${y + sag} ${x + a + 720} ${y}`, 4);
  line('wire', oval(x - 6, 318, 27, 31), 4);
  line('wire', oval(x + 4, 324, 21, 27), 4);
}

function bunting(x, y, w, sag, n) {
  line('wire', `M${x} ${y}Q${x + w / 2} ${y + sag * 2} ${x + w} ${y}`, 4);
  for (let i = 0; i < n; i++) {
    const a = (i + 0.18) / n;
    const b = (i + 0.82) / n;
    const at = t => [x + w * t, y + sag * 4 * t * (1 - t)];
    const [ax, ay] = at(a);
    const [bx, by] = at(b);
    add(['yellow', 'red', 'cyan', 'white'][i % 4], poly([ax, ay], [bx, by], [(ax + bx) / 2, (ay + by) / 2 + 42]));
  }
}

function store(x) {
  add('wall', rect(x, 470, 330, 350));
  add('dark', rect(x + 26, 508, 210, 122));
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) add(['red', 'yellow', 'cyan', 'leaf'][(i + j * 2) % 4], rect(x + 38 + i * 48, 508 + j * 30, 22, 26));
  for (let i = 1; i < 6; i++) line('ink', `M${x + 26 + i * 35} 508V630`, 4);
  add('wood', rect(x + 14, 630, 234, 20));
  add('red', rect(x + 256, 540, 56, 280));
  text(x + 284, 690, 14, 'LOAD', 'white');
  add('roof', poly([x - 34, 474], [x + 4, 404], [x + 326, 404], [x + 364, 474]));
  for (let i = 0; i < 12; i++) line('ink', `M${x + 22 + i * 26} 408L${x - 6 + i * 31} 470`, 4);
  add('yellow', rect(x + 34, 366, 262, 56));
  text(x + 165, 394, 28, 'SARI-SARI');
}

function cathedral(x) {
  for (const tx of [x, x + 366]) {
    add('stone', rect(tx, 250, 104, 570));
    add('roof', poly([tx - 10, 252], [tx + 52, 128], [tx + 114, 252]));
    line('wire', `M${tx + 52} 128V88M${tx + 38} 102H${tx + 66}`, 6);
    add('dark', arch(tx + 32, 284, 40, 92));
    add('dark', arch(tx + 32, 432, 40, 104));
    add('dark', arch(tx + 32, 600, 40, 110));
    line('ink', `M${tx} 404H${tx + 104}M${tx} 568H${tx + 104}`);
  }
  add('stone2', poly([x + 104, 820], [x + 104, 372], [x + 235, 236], [x + 366, 372], [x + 366, 820]));
  line('wire', `M${x + 235} 236V186M${x + 217} 204H${x + 253}`, 6);
  add('cyan', oval(x + 235, 416, 52));
  line('ink', `M${x + 235} 364V468M${x + 183} 416H${x + 287}M${x + 198} 379L${x + 272} 453M${x + 272} 379L${x + 198} 453`, 4);
  add('white', oval(x + 235, 416, 16));
  line('ink', `M${x + 104} 500H${x + 366}`);
  add('dark', arch(x + 188, 536, 94, 284));
  add('dark', arch(x + 124, 560, 42, 200));
  add('dark', arch(x + 304, 560, 42, 200));
}

function mango(x) {
  add('trunk', `M${x - 26} 820Q${x - 10} 640 ${x - 34} 500H${x + 34}Q${x + 14} 640 ${x + 30} 820Z`);
  add('leaf', `M${x - 150} 520C${x - 196} 500 ${x - 186} 410 ${x - 130} 404C${x - 132} 330 ${x - 50} 300 ${x - 12} 336C${x + 24} 286 ${x + 116} 306 ${x + 120} 374C${x + 184} 380 ${x + 194} 476 ${x + 146} 510C${x + 120} 552 ${x + 50} 552 ${x + 24} 528C${x - 8} 560 ${x - 116} 566 ${x - 150} 520Z`);
  for (const [a, b] of [[-104, 470], [-44, 416], [20, 476], [84, 420], [120, 482], [-70, 528], [60, 530]]) add('yellow', oval(x + a, b, 12, 17));
  line('ink', `M${x - 90} 380Q${x - 60} 356 ${x - 34} 372M${x + 30} 350Q${x + 62} 336 ${x + 88} 360M${x - 128} 450Q${x - 108} 430 ${x - 84} 440M${x + 40} 430Q${x + 70} 412 ${x + 60} 446`, 4);
}

function cart(x) {
  add('pole', rect(x + 56, 420, 8, 220));
  add('red', `M${x - 40} 462Q${x - 26} 384 ${x + 60} 378Q${x + 146} 384 ${x + 160} 462Z`);
  add('white', `M${x + 8} 462Q${x + 16} 392 ${x + 60} 378Q${x + 34} 402 ${x + 42} 462Z`);
  add('white', `M${x + 78} 462Q${x + 86} 402 ${x + 60} 378Q${x + 104} 392 ${x + 112} 462Z`);
  person(x + 128, 508, 'white');
  add('cyan', rect(x - 16, 600, 122, 130));
  text(x + 45, 660, 28, 'TAHO', 'white');
  add('dark', oval(x + 14, 770, 42));
  add('metal', oval(x + 14, 770, 18));
}

function hoop(x) {
  add('pole', rect(x, 350, 15, 470));
  add('white', rect(x - 92, 316, 122, 104));
  line('red', `M${x - 62} 404V356H${x - 6}V404`, 7);
  line('red', `M${x - 96} 426H${x - 6}`, 9);
  line('wire', `M${x - 92} 430L${x - 74} 486H${x - 30}L${x - 10} 430M${x - 74} 430L${x - 44} 486M${x - 30} 430L${x - 60} 486`, 4);
  add('orange', oval(x - 158, 352, 25));
  line('ink', `M${x - 183} 352H${x - 133}M${x - 158} 327V377`, 4);
  person(x - 232, 496, 'yellow');
  line('skin', `M${x - 218} 536L${x - 178} 420M${x - 246} 540L${x - 206} 428`, 13);
}

function campus(x) {
  add('wall2', rect(x, 312, 494, 508));
  add('roof', poly([x - 18, 314], [x + 10, 272], [x + 484, 272], [x + 512, 314]));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) if (r < 2 || c < 2 || c > 4) add('glass', rect(x + 24 + c * 66, 352 + r * 112, 46, 62));
  for (const y of [432, 544, 656]) line('ink', `M${x} ${y}H${x + 494}`);
  add('dark', rect(x + 176, 584, 142, 236));
  add('yellow', rect(x + 143, 196, 208, 76));
  text(x + 247, 235, 48, 'USTP');
  add('pole', rect(x + 532, 230, 9, 590));
  add('white', rect(x + 541, 240, 96, 58));
  add('cyan', poly([x + 541, 240], [x + 637, 240], [x + 637, 269], [x + 576, 269]));
  add('red', poly([x + 541, 298], [x + 637, 298], [x + 637, 269], [x + 576, 269]));
  add('white', poly([x + 541, 240], [x + 584, 269], [x + 541, 298]));
  person(x + 70, 512, 'red', 'bag');
  person(x + 132, 520, 'white', 'bag');
  person(x + 420, 508, 'cyan', 'bag');
}

function river(x) {
  add('water', `M${x - 30} 820V566Q${x + 90} 546 ${x + 210} 566T${x + 440} 566T${x + 660} 562T${x + 790} 566V820Z`.replace(/T(\d+) (\d+)/g, 'Q$1 $2 $1 $2'));
  line('white', `M${x + 10} 590Q${x + 50} 574 ${x + 90} 590M${x + 560} 600Q${x + 610} 582 ${x + 660} 600M${x + 130} 616Q${x + 170} 602 ${x + 210} 616M${x + 640} 578Q${x + 670} 566 ${x + 700} 578`, 6);
  for (const [i, shirt] of [[0, 'red'], [1, 'yellow'], [2, 'red'], [3, 'cyan']]) {
    const px = x + 292 + i * 54;
    line('wood', `M${px - 26} 470L${px + 22} 588`, 7);
    add(shirt, `M${px - 20} 562V514Q${px - 18} 494 ${px} 494Q${px + 18} 494 ${px + 20} 514V562Z`);
    add('skin', oval(px, 480, 15));
    add('white', `M${px - 19} 480Q${px - 20} 454 ${px} 454Q${px + 20} 454 ${px + 19} 480Z`);
  }
  add('orange', `M${x + 232} 532Q${x + 240} 556 ${x + 276} 554H${x + 470}Q${x + 506} 556 ${x + 514} 532Q${x + 534} 540 ${x + 524} 568Q${x + 510} 594 ${x + 470} 594H${x + 276}Q${x + 236} 594 ${x + 222} 568Q${x + 212} 540 ${x + 232} 532Z`);
  line('white', `M${x + 214} 600Q${x + 250} 582 ${x + 290} 602T${x + 370} 602T${x + 450} 602T${x + 540} 598`.replace(/T(\d+) (\d+)/g, 'Q$1 $2 $1 $2'), 9);
  add('steel', rect(x - 20, 322, 800, 18));
  add('steel', rect(x - 20, 634, 800, 26));
  for (let i = 0; i <= 5; i++) {
    const bx = x + i * 152;
    add('steel', rect(bx - 8, 322, 16, 338));
    if (i < 5) line('steel', i % 2 ? `M${bx} 636L${bx + 152} 336` : `M${bx} 336L${bx + 152} 636`, 11);
  }
}

function motorela(x) {
  add('dark', oval(x + 34, 770, 48));
  add('metal', oval(x + 34, 770, 20));
  add('dark', oval(x + 268, 770, 48));
  add('metal', oval(x + 268, 770, 20));
  add('red', `M${x + 326} 734V462H${x + 60}L${x + 6} 612L${x - 14} 640V700Q${x - 12} 716 ${x + 34} 716Q${x + 84} 716 ${x + 90} 740H${x + 212}Q${x + 222} 706 ${x + 268} 706T${x + 326} 734Z`.replace(/T(\d+) (\d+)/, 'Q$1 $2 $1 $2'));
  add('glass', poly([x + 74, 480], [x + 116, 480], [x + 116, 596], [x + 32, 596]));
  add('dark', rect(x + 136, 480, 172, 116));
  person(x + 178, 520, 'white', 'seated');
  person(x + 256, 520, 'yellow', 'seated');
  add('red', rect(x + 120, 596, 206, 112));
  line('yellow', `M${x + 8} 636H${x + 326}M${x + 100} 660H${x + 326}`, 8);
  add('yellow', `M${x + 34} 462Q${x + 38} 432 ${x + 70} 430H${x + 318}Q${x + 346} 432 ${x + 346} 462Z`);
  add('white', rect(x + 96, 390, 180, 44));
  text(x + 186, 412, 27, 'CARMEN');
  add('yellow', oval(x + 2, 640, 15));
}

function laundry(x) {
  add('wall', rect(x, 520, 190, 300));
  add('roof', poly([x - 26, 524], [x + 24, 432], [x + 172, 432], [x + 216, 524]));
  for (let i = 0; i < 7; i++) line('ink', `M${x + 36 + i * 21} 436L${x + 4 + i * 30} 520`, 4);
  add('glass', rect(x + 30, 556, 58, 66));
  add('dark', rect(x + 118, 580, 54, 240));
  add('hair', `M${x + 70} 432Q${x + 66} 398 ${x + 88} 392L${x + 90} 376L${x + 101} 386H${x + 110}L${x + 121} 376L${x + 122} 394Q${x + 150} 402 ${x + 152} 432Z`);
  add('pole', rect(x + 238, 420, 10, 400));
  add('pole', rect(x + 500, 420, 10, 400));
  line('wire', `M${x + 243} 440Q${x + 370} 470 ${x + 505} 440`, 4);
  [['cyan', 262], ['red', 340], ['yellow', 420]].forEach(([m, a]) => {
    const b = x + a;
    add(m, `M${b + 14} 452H${b + 46}L${b + 66} 472L${b + 54} 490L${b + 46} 484V552H${b + 14}V484L${b + 6} 490L${b - 6} 472Z`);
  });
}

function farm(x) {
  add('leaf2', `M${x - 40} 820V640Q${x + 90} 560 ${x + 260} 574Q${x + 440} 560 ${x + 560} 650V820Z`);
  add('hide', `M${x + 118} 590L${x + 122} 520Q${x + 126} 474 ${x + 190} 466H${x + 292}Q${x + 346} 470 ${x + 350} 528L${x + 356} 594H${x + 326}L${x + 318} 546H${x + 166}L${x + 150} 592Z`);
  add('hide', `M${x + 138} 486Q${x + 96} 476 ${x + 74} 500L${x + 54} 540Q${x + 60} 560 ${x + 82} 556L${x + 130} 528Z`);
  line('ink', `M${x + 104} 486Q${x + 62} 470 ${x + 66} 432M${x + 118} 482Q${x + 150} 454 ${x + 126} 424`, 11);
  line('ink', `M${x + 350} 500Q${x + 376} 530 ${x + 368} 566`, 6);
  add('white', `M${x + 226} 466Q${x + 214} 440 ${x + 236} 432Q${x + 246} 404 ${x + 234} 390L${x + 216} 392L${x + 236} 380Q${x + 256} 380 ${x + 256} 404Q${x + 256} 428 ${x + 282} 446Q${x + 262} 460 ${x + 244} 456V466Z`);
  for (let i = 0; i < 4; i++) {
    const b = x + 396 + i * 44;
    line('leaf', `M${b} 640V560`, 7);
    add('leaf', `M${b} 580Q${b - 30} 574 ${b - 32} 548Q${b - 4} 548 ${b} 580Z`);
    add('leaf', `M${b} 570Q${b + 28} 562 ${b + 28} 536Q${b + 2} 538 ${b} 570Z`);
  }
}

add('walk', rect(-10, 806, WIDTH + 20, 70));
for (let i = 0; i < WIDTH / 90; i++) add(i % 2 ? 'white' : 'dark', rect(i * 90, 846, 90, 24));
for (let i = -1; i < 8; i++) post(420 + i * 720);
for (const x of [420, 2580, 4740]) bunting(x, 214, 720, 40, 13);
store(30);
cathedral(560);
palm(1240, 210, 60);
palm(1360, 296, -30);
mango(1530);
cart(1700);
motorela(1886);
hoop(2492);
campus(2640);
river(3330);
palm(4180, 236, 40);
farm(4340);
laundry(4930);
palm(5610, 250, -50);

layer = far;
const wave = (y, a, b, c) => {
  const p = [];
  for (let i = 0; i <= 66; i++) {
    const t = (i / 66) * Math.PI * 2;
    p.push([(i * FAR_WIDTH) / 66, y + a * Math.sin(t * 2 + c) + b * Math.sin(t * 5 + c * 2)]);
  }
  return poly(...p, [FAR_WIDTH, 870], [0, 870]);
};
for (const [x, y, s] of [[160, 120, 1], [820, 210, 0.8], [1360, 96, 1.2], [1960, 190, 0.9]]) add('cloud', `M${x} ${y}Q${x + 6 * s} ${y - 40 * s} ${x + 58 * s} ${y - 38 * s}Q${x + 84 * s} ${y - 78 * s} ${x + 132 * s} ${y - 50 * s}Q${x + 188 * s} ${y - 52 * s} ${x + 190 * s} ${y}Z`);
add('hill', wave(420, 46, 14, 0.4));
add('hill2', wave(500, 30, 16, 2.1));
let bx = 30;
for (let i = 0; bx < FAR_WIDTH - 110; i++) {
  const w = 56 + ((i * 37) % 60);
  const h = 60 + ((i * 53) % 110);
  add('block', rect(bx, 590 - h, w, 300 + h));
  if (i % 3 === 0) add('block', rect(bx + 10, 562 - h, 26, 30));
  for (let r = 0; r < Math.floor(h / 34); r++) for (let c = 0; c < Math.floor(w / 24); c++) add('pane', rect(bx + 9 + c * 23, 604 - h + r * 32, 10, 14));
  bx += w + 8 + ((i * 71) % 90);
}

export const shapes = { near, far };

// Hyuse in the terminal window: headphones on, phone held up as a microphone.
export const rider = [];
layer = rider;
add('hide', 'M30 210Q32 160 82 146H142Q192 160 194 210Z');
add('skin', rect(96, 126, 32, 26));
add('skin', oval(112, 84, 42, 50));
add('hair', 'M64 92C58 28 86 14 112 14C138 14 166 28 160 92L150 62Q112 44 74 62Z');
add('ink', rect(92, 76, 8, 14));
add('ink', rect(124, 76, 8, 14));
line('yellow', 'M64 84Q58 8 112 6Q166 8 160 84', 11);
add('yellow', 'M48 62H76V112H48Z');
add('yellow', 'M148 62H176V112H148Z');
add('skin', 'M10 210L22 150H50L46 210Z');
add('white', rect(24, 88, 32, 63));
add('dark', rect(28, 98, 24, 42));

const object = draw => {
  layer = [];
  draw();
  return layer;
};

// Roof load: Adrian's seedlings and yarn.
export const garden = object(() => {
  for (const [x, y, k] of [[40, 128, 1], [76, 128, 1.25], [112, 128, 0.95], [148, 128, 1.15], [66, 72, 1], [106, 72, 1.2], [142, 72, 0.9]]) {
    line('ink', `M${x} ${y}V${y - 36 * k}`);
    add('sprout', `M${x} ${y - 14 * k}Q${x - 20 * k} ${y - 16 * k} ${x - 21 * k} ${y - 36 * k}Q${x - 2 * k} ${y - 36 * k} ${x} ${y - 14 * k}Z`);
    add('sprout', `M${x} ${y - 22 * k}Q${x + 18 * k} ${y - 24 * k} ${x + 19 * k} ${y - 44 * k}Q${x + 1 * k} ${y - 44 * k} ${x} ${y - 22 * k}Z`);
  }
  add('wood', rect(50, 72, 112, 54));
  add('wood', rect(20, 128, 156, 68));
  for (const d of ['M50 98H162', 'M20 162H176', 'M62 128V196', 'M134 128V196']) line('ink', d);
  add('yarn', oval(262, 88, 34));
  add('sprout', oval(326, 94, 27));
  for (const d of ['M232 76Q262 84 290 66', 'M230 96Q266 102 296 82', 'M302 86Q326 92 350 80']) line('white', d);
  add('hide', 'M214 120H372L354 196H232Z');
  line('ink', 'M206 120H380', 9);
  line('yarn', 'M290 106C330 62 390 152 430 110C452 88 500 84 540 122', 6);
});

// One of Adrian's six cats. Steps 0 to 3 are a walk to the right, 4 sits.
export const cat = step => object(() => {
  if (step === 4) {
    line('hair', 'M96 100Q130 104 122 78', 11);
    add('hair', 'M46 108Q40 56 74 52Q110 56 104 108Z');
    add('white', 'M62 108Q58 70 75 66Q92 70 88 108Z');
    add('hair', 'M48 34L46 4L62 16H88L104 4L102 34Q102 60 75 60Q48 60 48 34Z');
    add('yellow', oval(64, 34, 6));
    add('yellow', oval(86, 34, 6));
    return;
  }
  const swing = foot => {
    const t = ((step + foot) / 4) * Math.PI * 2;
    return [Math.cos(t) * 14, Math.max(0, Math.sin(t)) * 10];
  };
  const bob = step % 2 ? -3 : 0;
  [[104, 0], [44, 1], [112, 2], [52, 3]].forEach(([x, foot], i) => {
    const [dx, up] = swing(foot);
    line(i < 2 ? 'far' : 'hair', `M${x - 4} ${66 + bob}L${x + dx} ${104 - up}`, 11);
  });
  line('hair', `M36 ${52 + bob}C14 ${48 + bob} 22 ${18 + bob} 6 ${12 - bob}`, 11);
  add('hair', `M26 ${60 + bob}Q24 ${36 + bob} 52 ${38 + bob}H98Q124 ${38 + bob} 122 ${58 + bob}Q120 ${78 + bob} 100 ${78 + bob}H48Q28 ${78 + bob} 26 ${60 + bob}Z`);
  add('hair', `M106 ${36 + bob}L104 ${6 + bob}L119 ${17 + bob}L134 ${6 + bob}L144 ${26 + bob}Q156 ${40 + bob} 138 ${50 + bob}Q112 ${58 + bob} 106 ${36 + bob}Z`);
  add('white', `M126 ${50 + bob}Q124 ${36 + bob} 146 ${38 + bob}Q150 ${46 + bob} 138 ${50 + bob}Z`);
  add('yellow', oval(127, 30 + bob, 5));
});

// Hyuse's wheel and fender. The star needs 6 steps for one arm to reach the next.
export const wheel = step => object(() => {
  const star = Array.from({ length: 10 }, (_, i) => {
    const angle = ((i * 36 - step * 12 - 90) * Math.PI) / 180;
    const r = i % 2 ? 18 : 46;
    return [92 + Math.cos(angle) * r, 100 + Math.sin(angle) * r];
  });
  add('yellow', 'M0 100C0 46 40 4 92 4C144 4 184 46 184 100H166C166 58 134 24 92 24C50 24 18 58 18 100Z');
  add('dark', oval(92, 100, 76));
  add('off', oval(92, 100, 52));
  add('orange', poly(...star));
});

// The name on the roof. w = width of the letter with its shadow, on a sheet that is 178 high.
const [D, E, Z, C, O, R] = [
  ['M0 0L62 0C100 0 118 30 118 75C118 120 100 150 62 150L0 150L10 132L10 18Z', 'M46 34L56 34C72 34 77 50 77 75C77 100 72 116 56 116L46 116Z', 142],
  ['M0 0L98 0L102 46L87 34L46 34L46 57L66 57L77 46L77 102L66 91L46 91L46 116L89 116L105 101L101 150L0 150L10 132L10 18Z', '', 128],
  ['M4 0L103 0L103 32L50 114L84 114L100 99L101 150L0 150L0 118L53 36L26 36L6 52Z', '', 127],
  ['M112 2L113 58L98 48C93 38 83 33 73 33C55 33 46 50 46 75C46 102 56 117 75 117C87 117 95 110 103 97L118 111C106 138 87 153 62 153C24 153 0 122 0 75C0 28 24 -3 62 -3C77 -3 88 1 97 10Z', '', 140],
  ['M62 -3C100 -3 124 28 124 75C124 122 100 153 62 153C24 153 0 122 0 75C0 28 24 -3 62 -3Z', 'M62 33C50 33 45 50 45 75C45 100 50 117 62 117C74 117 79 100 79 75C79 50 74 33 62 33Z', 148],
  ['M0 0L66 0C98 0 115 16 115 45C115 64 106 78 91 84L105 128L121 150L73 150L57 94L46 94L46 132L54 150L0 150L10 132L10 18Z', 'M46 32L46 65L56 65C66 65 71 58 71 48C71 38 66 32 56 32Z', 142],
];
export const title = [['D', D], ['E', E], ['E', E], ['Z', Z], ['C', C], ['O', O], ['R', R], ['D', D]].map(([name, [outer, hole, w]]) => ({ name, outer, d: outer + hole, w }));

export const sun = object(() => add('sun', oval(110, 110, 104)));
export const seven = 'M66 58H156V84L116 168H82L122 88H66Z';
export const hump = object(() => add('hump', 'M62 4H132L78 132H8Z'));
