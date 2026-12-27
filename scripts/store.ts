// ストアに出す画像を、dist/ を実際に動かして撮る。Playwright が要る: npm run build && npm i --no-save playwright && node scripts/store.ts [ja en]
// ゲームの画面は加工せず、上に短い説明を添えるだけ。大きさの決まりは docs/app.md
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname } from 'node:path';
import { DEFS } from '../src/ink.ts';
import { el, locate, play, solve, stage } from '../src/logic.ts';
import { firebird } from '../src/lore.ts';
import { cloud, dragon, moon, pine } from '../src/scenery.ts';
import { sprite } from '../src/elements.ts';

Object.assign(globalThis, { matchMedia: () => ({ matches: false }) });   // hero.ts が、読み込むだけで使う
const { figure } = await import('../src/hero.ts');
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = new URL('../', import.meta.url).pathname;
const SIZES = { iphone: [440, 956, 3], android: [360, 640, 3] } as const;   // 1320×2868 と 1080×1920
const FONT: Record<string, string> = { ja: 'Kaisei Tokumin', en: 'Alegreya' };
const TEXT: Record<string, Record<string, string>> = {
  ja: { board: '隣り合う元素を\n2つずつ重ねよう', map: '火の鳥を追って\n6つの世界へ', dragon: '注文どおりに作って\n竜に食べさせよう', sage: '限界まで練り上げる\n「賢者の解」', tale: '見習いと火の鳥の\n絵本のような物語', quiet: '時間制限なし\nじっくり考えよう' },
  en: { board: 'Fuse neighbours,\ntwo at a time', map: 'Follow the firebird\nthrough six worlds', dragon: 'Make what the dragon\nwants to eat', sage: 'Reach the limit:\nthe Sage\'s Answer', tale: 'A storybook tale of\nan apprentice and a bird', quiet: 'No time limit.\nTake it slow and think' },
};
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.txt': 'text/plain' };
const server = createServer((q, r) => {
  const path = new URL(q.url!, 'http://x').pathname.replace(/\/$/, '/index.html');
  try { const body = readFileSync(ROOT + 'dist' + path); r.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body); } catch { r.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise(done => server.once('listening', done));
const URL0 = `http://127.0.0.1:${(server.address() as { port: number }).port}/`;

// 説明に使う字だけのフォント
async function face(family: string, text: string) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replaceAll(' ', '+')}:wght@800&text=${encodeURIComponent([...new Set(text)].join(''))}`, { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36' } })).text();
  const url = css.match(/url\(([^)]+)\)/)![1];
  return `@font-face{font-family:Cap;src:url(data:font/woff2;base64,${Buffer.from(await (await fetch(url)).arrayBuffer()).toString('base64')})}`;
}
const save = (n: number, extra = {}) => JSON.stringify({ done: Object.fromEntries(Array.from({ length: n }, (_, k) => { const { course, no } = locate(k + 1); return [`${course}-${no}`, 1]; })), made: 3, told: 1, ...extra });

const browser = await chromium.launch();
type Page = Awaited<ReturnType<typeof browser.newPage>>;
async function open(lang: string, [width, height, deviceScaleFactor]: readonly number[], query: string, json?: string): Promise<Page> {
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: true, hasTouch: true })).newPage();
  await page.addInitScript(([l, s]: string[]) => { localStorage.setItem('pyro-lang', l); if (s) { localStorage.setItem('pyro-2', s); sessionStorage.setItem('pyro-in', '1'); } }, [lang, json ?? '']);
  await page.goto(URL0 + query);
  await page.addStyleTag({ content: '#lab,#debug{display:none!important}' });
  return page;
}
// 問題 n の、はじめの k 手を動かした盤面。すぐ始めるボタンは、デバッグ用の道具箱のもの
async function board(page: Page, n: number, k: number) {
  await page.waitForTimeout(500);
  await page.evaluate((n: number) => { const $ = (s: string) => document.querySelector<HTMLInputElement>(s)!; $('#lab-open').click(); $('#lab-no').value = n + ''; $('[data-stage=now]').click(); }, n);
  await page.waitForTimeout(900);
  const { cells, w, goal, feed } = stage(n);
  let now = cells;
  for (const [i, j] of solve(cells, w, feed ? { feed } : goal)!.slice(0, k)) {
    await page.focus(`#board .tile:not(.gone)[data-i="${i}"]`);
    await page.keyboard.press(j < 0 ? 'Tab' : j === i - 1 ? 'ArrowLeft' : j === i + 1 ? 'ArrowRight' : j < i ? 'ArrowUp' : 'ArrowDown');
    if (j < 0) await page.click('#dragon');
    now = play(now, i, j, w)!;
    await page.waitForTimeout(900);
  }
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  return { now, w, next: solve(now, w, goal)?.[0] };
}
const SHOTS: [name: string, text: string, draw: (lang: string, size: readonly number[]) => Promise<Page>][] = [
  ['title', '', async (l, s) => { const p = await open(l, s, ''); await p.waitForTimeout(9500); await p.addStyleTag({ content: '#about-open{display:none}' }); return p; }],
  ['board', 'board', async (l, s) => {
    const p = await open(l, s, '?debug'), { next } = await board(p, 24, 1), at = async (i: number) => { const b = (await p.locator(`#board .tile:not(.gone)[data-i="${i}"]`).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2]; };
    const [a, b] = [await at(next![0]), await at(next![1])];           // 引いている途中の、できる元素の先見せ
    await p.mouse.move(a[0], a[1]); await p.mouse.down(); await p.mouse.move(a[0] + (b[0] - a[0]) * .2, a[1] + (b[1] - a[1]) * .2, { steps: 6 }); await p.waitForTimeout(400);
    return p;
  }],
  ['dragon', 'dragon', async (l, s) => { const p = await open(l, s, '?debug'); await board(p, 50, 6); await p.waitForTimeout(500); return p; }],
  ['map', 'map', async (l, s) => { const p = await open(l, s, '', save(42)); await p.waitForTimeout(1500); return p; }],
  ['sage', 'sage', async (l, s) => { const p = await open(l, s, '?debug'); await p.waitForTimeout(500); await p.evaluate(() => { document.querySelector<HTMLElement>('#lab-open')!.click(); document.querySelector<HTMLInputElement>('#lab-no')!.value = '35'; document.querySelector<HTMLElement>('[data-stage=sage]')!.click(); }); await p.waitForFunction(() => document.querySelector('#banner'), null, { timeout: 30000 }); await p.waitForTimeout(1100); return p; }],
  ['tale', 'tale', async (l, s) => { const p = await open(l, s, '', save(20)); await p.waitForTimeout(900); await p.click('#story'); await p.waitForTimeout(1200); await p.keyboard.press(l === 'ar' ? 'ArrowLeft' : 'ArrowRight'); await p.waitForTimeout(1500); return p; }],
  ['quiet', 'quiet', async (l, s) => { const p = await open(l, s, '', save(8)); await p.waitForTimeout(1500); return p; }],
];
async function shoot(lang: string, kind: keyof typeof SIZES, k: number, css: string) {
  const [name, text, draw] = SHOTS[k], size = SIZES[kind], [W, H, D] = size, page = await draw(lang, size);
  const raw = await page.screenshot({ type: 'png' }), path = `${ROOT}store/${kind}/${lang}/${k + 1}-${name}.jpg`;
  await page.context().close();
  mkdirSync(path.slice(0, path.lastIndexOf('/')), { recursive: true });
  const out = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: D })).newPage(), src = `data:image/png;base64,${raw.toString('base64')}`;
  const top = H * .17, high = H - top - H * .025, wide = high * W / H;
  await out.setContent(text ? `<style>${css}body{margin:0;height:100vh;background:radial-gradient(circle at 50% 8%,#4b2b45,#241a35 45%,#120e1f)}h1{position:absolute;inset:0 0 auto;height:${top}px;margin:0;display:grid;place-items:center;white-space:pre-line;text-align:center;font:800 ${W * (lang === 'ja' ? .066 : .074)}px/1.3 Cap,serif;color:#ffe6a3;text-shadow:0 2px 6px #000}img{position:absolute;left:${(W - wide) / 2}px;top:${top}px;width:${wide}px;height:${high}px;border-radius:14px;box-shadow:0 0 0 2px #d9a550,0 0 0 5px #3a2430,0 10px 30px #000a}</style><h1>${TEXT[lang][text]}</h1><img src="${src}">`
    : `<style>body{margin:0}img{display:block;width:100vw}</style><img src="${src}">`);
  await out.evaluate(() => document.fonts.ready);
  await out.screenshot({ path, type: 'jpeg', quality: 90 });
  await out.context().close();
  console.log(path.slice(ROOT.length), W * D, H * D);
}
// Google Play の横長の絵。文字は題名だけなので、どの言語でも同じ
async function feature() {
  const page = await open('en', [1024, 500, 1], '?debug');
  await page.evaluate(() => document.fonts.load('138px "Pirata One"', 'Pyro'));
  const put = (x: number, y: number, s: number, art: string, flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${art}</g>`;
  const peaks = (y: number, h: number, c: string, lit: string, step: number, off: number) => Array.from({ length: 12 }, (_, k) => { const x = k * step - off, t = h * (.7 + (k * 37 % 10) / 22); return `<path d="M${x - step} ${y}L${x} ${y - t}L${x + step} ${y}Z" fill="${c}"/><path d="M${x} ${y - t}L${x - step * .24} ${y - t * .76}L${x - step * .08} ${y - t * .8}L${x + step * .06} ${y - t * .7}L${x + step * .24} ${y - t * .76}Z" fill="${lit}"/>`; }).join('');
  const stars = Array.from({ length: 90 }, (_, k) => `<circle cx="${k * 389 % 1024}" cy="${k * 173 % 330}" r="${.7 + k % 4 * .45}" fill="#ffe9b8" opacity="${.35 + k % 5 * .13}"/>`).join('');
  const art = `<svg style="display:block" width="1024" height="500" viewBox="0 0 1024 500" stroke-linecap="round" stroke-linejoin="round"><defs><linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#171331"/><stop offset=".6" stop-color="#3a2c5c"/><stop offset="1" stop-color="#9a5148"/></linearGradient><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fffad2"/><stop offset=".43" stop-color="#ffe889"/><stop offset=".5" stop-color="#ed9d3a"/><stop offset=".76" stop-color="#ffdc7b"/><stop offset="1" stop-color="#cb742e"/></linearGradient><radialGradient id="ember"><stop stop-color="#ffb347" stop-opacity=".75"/><stop offset="1" stop-color="#e2541f" stop-opacity="0"/></radialGradient></defs>
<rect width="1024" height="500" fill="url(#dusk)"/>${stars}${put(150, 92, .8, moon)}${put(330, 70, .9, cloud())}${put(905, 175, 1, cloud(1.2))}${peaks(430, 210, '#3b3159', '#a9a2c4', 120, 40)}${peaks(450, 130, '#29213f', '#7f789e', 92, 10)}
<path d="M-9 418Q260 388 520 416T1024 404V500H-9Z" fill="#1d1629" stroke="#d9a550" stroke-width="2"/>${[36, 88, 262, 640, 690, 990].map((x, k) => put(x, 428 + k % 3 * 8, 1.1 + k % 2 * .3, pine())).join('')}
<circle cx="740" cy="112" r="150" fill="url(#ember)"/>${put(750, 112, 1.45, firebird())}${put(850, 452, 1.55, dragon(), true)}
<g font-family="Pirata One" font-size="215" text-anchor="middle"><text x="440" y="262" fill="#7b382a" stroke="#1a1025" stroke-width="16" paint-order="stroke" transform="translate(0 7)">Pyro</text><text x="440" y="262" fill="url(#gold)" stroke="#1a1025" stroke-width="12" paint-order="stroke">Pyro</text></g></svg>`;
  await page.evaluate(([defs, art, tiles, hero]: string[]) => {
    document.body.innerHTML = `<div style="position:absolute;width:0;height:0;overflow:hidden">${defs}</div><div style="position:fixed;inset:0;direction:ltr">${art}<div style="position:absolute;left:300px;top:310px;display:flex;gap:16px">${tiles}</div><div style="position:absolute;left:120px;top:262px;width:150px">${hero}</div></div>`;
  }, [DEFS, art, '', figure]);
  const tiles = [[0, 1], [1, 2], [2, 3]].map(([f, n]) => `<div style="width:82px;height:82px">${sprite(el(f, n))}</div>`).join('');
  await page.evaluate((t: string) => { document.querySelector<HTMLElement>('div[style*="gap"]')!.innerHTML = t; }, tiles);
  await page.addStyleTag({ content: 'body{margin:0;padding:0}svg{overflow:visible}div[style*="gap"] svg{width:100%;height:100%}div[style*="150px"] svg{width:100%;height:auto}' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: ROOT + 'store/feature-1024x500.png' });
  await page.context().close();
  console.log('store/feature-1024x500.png');
}
const langs = process.argv.slice(2).filter(a => a in TEXT), jobs: (() => Promise<void>)[] = [feature];
for (const l of langs.length ? langs : Object.keys(TEXT)) {
  const css = await face(FONT[l], Object.values(TEXT[l]).join(''));
  for (const kind of Object.keys(SIZES) as (keyof typeof SIZES)[]) SHOTS.forEach((_, k) => jobs.push(() => shoot(l, kind, k, css)));
}
await Promise.all([0, 1, 2].map(async () => { for (let job; job = jobs.shift();) await job(); }));   // 3つずつ
await browser.close();
server.close();
