// Makes the pictures of the toy for the site. Run: CHROME=/path/to/chrome node art/bake.mjs [picture]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defs, pictures } from './toy.mjs';

const site = new URL('../site/', import.meta.url);
const font = readFileSync(new URL('fonts/carter.woff2', site)).toString('base64');
const tmp = mkdtempSync(join(tmpdir(), 'toy-'));
for (const [name, [view, body, scale = 2, quality = 38]] of Object.entries(pictures)) {
  if (process.argv[2] && process.argv[2] !== name) continue;
  const [, , w, h] = view.split(' ').map(Number);
  const [page, shot] = [join(tmp, 'page.html'), join(tmp, 'shot.png')];
  writeFileSync(page, `<style>@font-face{font-family:Carter;src:url(data:font/woff2;base64,${font})}body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="${w}" height="${h}">${defs}${body}</svg>`);
  execFileSync(process.env.CHROME ?? 'google-chrome-stable', ['--headless=new', '--run-all-compositor-stages-before-draw', '--hide-scrollbars', `--force-device-scale-factor=${scale}`, '--default-background-color=00000000', '--virtual-time-budget=2000', `--window-size=${w},${h}`, `--screenshot=${shot}`, page], { stdio: 'ignore' });
  execFileSync('magick', [shot, '-crop', `${w * scale}x${h * scale}+0+0`, '+repage', '-define', 'heic:speed=2', '-quality', `${quality}`, new URL(`${name.includes('/') ? name : `parts/${name}`}.avif`, site).pathname]);
  console.log(name, w * scale, h * scale);
}
