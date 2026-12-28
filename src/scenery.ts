// 絵地図に置くもの。どれも足もとの中央が原点
import { C, INK, curve, flat, fuse, glow, ink, oval, path, pick, puff, put, range, rnd, seg, side, solid, spikes, spine, tex, tube, type P } from './ink.ts';

// ---- 地面 ----
export const shadow = (w: number) => flat(oval(w * .15, 0, w, w * .19), '#27172d', .27) + tex(oval(0, 0, w, w * .16), 'cross', .6);
export const grass = (n: number, x0: number, x1: number, y0: number, y1: number, c = INK, o = .6) =>
  ink(range(n, () => { const x = rnd(x0, x1), y = rnd(y0, y1); return `M${x.toFixed(1)} ${y.toFixed(1)}l-1.6-4m1.6 4l.3-5.4m-.3 5.4l2.3-3.8`; }).join(''), .7, c, o);
export const flowers = (n: number, x0: number, x1: number, y0: number, y1: number) => range(n, () => {
  const x = rnd(x0, x1), y = rnd(y0, y1);
  return ink(`M${x} ${y}v5m0-1l2-2`, .6) + path(oval(x, y, 1.7), pick([C.red, C.gold, C.cream, C.blue]), .5);
}).join('');
export function hill(x0: number, x1: number, y: number, up: number, base: number, f: string, furrow: 0 | 1 | 2 = 0): string {
  const fall = (u: number) => (x0 <= 0 ? u : 1 - u) ** 6 * Math.min(52, base - y);   // 内側の端は、崖にせず坂で下ろす
  const top = range(17, (k): P => [x0 + (x1 - x0) * k / 16, y - Math.sin(k / 16 * Math.PI) * up + fall(k / 16) + rnd(-1, 1)]);
  const d = curve(top) + `L${x1} ${base}H${x0}Z`;
  const line = range(furrow ? 12 : 5, k => {
    const u = (k + .5) / (furrow ? 12 : 5), x = x0 + (x1 - x0) * u, yy = y - Math.sin(u * Math.PI) * up + fall(u);
    return furrow === 1 ? curve([[x, yy + 3], [x + (u - .5) * 26, yy + 22], [x + (u - .5) * 66, yy + 60]])
      : furrow === 2 ? curve([[x0 + (x0 > 0 ? 34 : 0), y + 8 + k * 6], [(x0 + x1) / 2, y - up * 1.3 + 8 + k * 7], [x1 - (x0 > 0 ? 0 : 34), y + 8 + k * 6]])
      : curve([[x, yy + 4], [x + 7, yy + 10], [x + 9, yy + 19]]);
  }).join('');
  return path(d, f, 1.1) + ink(line, .6, INK, .5) + tex(d, 'grain', .5);
}
export const rock = (w: number, h: number) => {
  const p: P[] = [[-w / 2, 0], [-w * .42, -h * .6], [-w * .12, -h], [w * .22, -h * .86], [w * .46, -h * .4], [w / 2, 0]];
  return path(seg(p, true, 1.4), C.stone, 1) + tex(seg([p[2], p[3], p[4], p[5], [w * .04, 0], [w * .02, -h * .5]], true, 1), 'hatch', .9) + ink(seg([p[2], [w * .02, -h * .5], [w * .04, 0]], false), .7);
};

// ---- 木 ----
export function oak(f = C.green, s = 1): string {
  const w = 21 * s, h = 19 * s, y = -36 * s;
  const lobes = [puff(-w * .5, y + 6, w * .62, h * .62, 8), puff(w * .5, y + 7, w * .6, h * .6, 8), puff(0, y - 5, w * .78, h * .8, 10)];
  const leaves = range(30, () => { const t = rnd(0, 6.28), r = Math.sqrt(rnd()) * .92; return `M${(Math.cos(t) * w * r * 1.02).toFixed(1)} ${(y + Math.sin(t) * h * r).toFixed(1)}q1.6 2.6 3.4 .2`; }).join('');
  return shadow(w * .9) + path(`M-3 0Q-1.6-10-4-20H4Q2-9 4.4 0Q0-2-3 0Z`, C.wood, 1) + ink('M-1-2V-16M1.6-3V-13M-2-14l-5-7M2-15l6-7', .7)
    + fuse(lobes, f, 2) + ink(`M${-w * .9} ${y + 3}q1-7 6-7M-9 ${y - 7}q2-7 7-6M2 ${y - 11}q5 0 6 5`, 1, C.cream, .38) + tex(puff(w * .34, y + 5, w * .66, h * .78, 9), 'hatch', .85) + ink(leaves, .75) + ink(puff(-w * .3, y - 6, w * .3, h * .28, 5), .6, INK, .5);
}
export function pine(f = C.greenDark, h = 58): string {
  const tiers = range(5, k => { const y = -8 - k * h * .17, w = h * .27 * (1 - k * .17); return seg([[0, y - h * .27], [w * .45, y - h * .1], [w, y + 2], [w * .55, y - 1], [w * .2, y + 3], [-w * .2, y - 1], [-w * .6, y + 3], [-w, y + 1], [-w * .5, y - h * .1]], true, .9); });
  const strokes = range(26, () => { const u = rnd(), w = h * .24 * (1 - u * .86), x = rnd(-.2, .95) * w; return `M${x.toFixed(1)} ${(-10 - u * h * .85).toFixed(1)}l${(x * .16 + .6).toFixed(1)} 4.4`; }).join('');
  return shadow(h * .24) + path(seg([[-2, 0], [-1.6, -12], [1.6, -12], [2.2, 0]]), C.woodDark, .9) + tiers.map(d => path(d, f, 1)).join('') + ink(strokes, .8);
}
export const bush = (f = C.green) => fuse([puff(-7, -5, 8, 6, 7), puff(6, -5, 8, 6, 7), puff(0, -9, 8, 6, 7)], f, 1.8) + ink('M-9-4q1.5 2 3 0M-2-9q1.5 2 3 0M5-5q1.5 2 3 0M1-3q1.5 2 3 0M8-8q1.5 2 3 0', .7);
export const fern = ink(range(7, k => { const a = -2.6 + k * .35, x = Math.cos(a) * 15, y = Math.sin(a) * 15; return `M0 0Q${(x * .4).toFixed(1)} ${(y * .9).toFixed(1)} ${x.toFixed(1)} ${(y * .8).toFixed(1)}`; }).join(''), 3) + ink(range(7, k => { const a = -2.6 + k * .35, x = Math.cos(a) * 15, y = Math.sin(a) * 15; return `M0 0Q${(x * .4).toFixed(1)} ${(y * .9).toFixed(1)} ${x.toFixed(1)} ${(y * .8).toFixed(1)}`; }).join(''), 1.7, '#7e9154');

// ---- 建物 ----
const win = (x: number, y: number, w = 5, h = 7, arch = false, lit = false) => {
  const d = arch ? `M${x - w / 2} ${y}V${y - h + w / 2}Q${x - w / 2} ${y - h} ${x} ${y - h - 1.5}Q${x + w / 2} ${y - h} ${x + w / 2} ${y - h + w / 2}V${y}Z` : seg([[x - w / 2, y], [x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2, y]], true, .2);
  return path(d, lit ? '#f4bf55' : '#3a2a1e', .8) + ink(`M${x} ${y}V${y - h}M${x - w / 2} ${y - h * .5}H${x + w / 2}`, .6, lit ? INK : C.gold);
};
export const smoke = ink(curve([[0, 0], [-4, -8], [3, -15], [-3, -24], [5, -32]]) + curve([[3, -2], [0, -9], [7, -17], [2, -25], [10, -31]]), .8, INK, .5);
interface House { w?: number; h?: number; d?: number; roof?: string; wall?: string; style?: 'timber' | 'stone'; thatch?: boolean; smoke?: boolean; lit?: boolean }
export function house({ w = 26, h = 20, d = 26, roof = C.red, wall = C.cream, style = 'timber', thatch = false, smoke: sm = false, lit = false }: House = {}): string {
  const g = w * .72, e = d * .2, a = w / 2;
  const front: P[] = [[-a, 0], [-a, -h], [0, -h - g], [a, -h], [a, 0]], flank: P[] = [[a, 0], [a, -h], [a + d, -h - e], [a + d, -e]];
  const top: P[] = [[-1, -h - g - 2], [d - 1, -h - g - e - 2], [a + d + 3, -h - e + 3], [a + 3, -h + 3]];
  const beams = style === 'timber' ? seg([[-a, -h], [a, -h]], false, .3) + seg([[-a, -h * .5], [a, -h * .5]], false, .3) + seg([[-a * .5, -h - g * .5], [a * .5, -h - g * .5]], false, .3) + seg([[0, -h], [0, -h - g + 2]], false, .2)
    + seg([[-a, -h * .5], [-a * .4, -h]], false, .3) + seg([[a, -h * .5], [a * .4, -h]], false, .3) + range(4, k => seg([[a + d * (k + .5) / 4, -e * (k + .5) / 4], [a + d * (k + .5) / 4, -h - e * (k + .5) / 4]], false, .2)).join('') + seg([[a, -h * .5], [a + d, -h * .5 - e]], false, .3) : '';
  const F = seg(front), S = seg(flank), T = seg(top);
  return tex(seg([[-a, 1], [a + d, -e + 1], [a + d + 9, -e + 5], [a + 4, 6]]), 'cross', .7)
    + (sm ? put(d * .62, -h - g - e - 9, .8, smoke) : '') + solid(seg([[d * .5, -h - g * .5], [d * .5, -h - g - e - 9], [d * .5 + 6, -h - g - e - 10], [d * .5 + 6, -h - g * .5]]), C.stoneDark, 'brick', .7, .9)
    + path(S, wall) + flat(S, '#623338', .27) + (style === 'stone' ? tex(S, 'brick', .7) : '') + tex(S, 'hatch', .75) + path(F, wall) + (style === 'stone' ? tex(F, 'brick', .5) : '') + (beams && ink(beams, 1.7, C.woodDark))
    + win(-a * .5, -h * .56, w * .17, h * .3, false, lit) + win(a * .5, -h * .56, w * .17, h * .3, false, lit) + win(a + d * .5, -h * .3 - e * .5, d * .16, h * .34, false, lit)
    + path(`M${-w * .1} 0V${-h * .34}Q0 ${-h * .52} ${w * .1} ${-h * .34}V0Z`, C.woodDark, .8)
    + solid(T, roof, thatch ? 'thatch' : 'tile', .85, 1.1) + ink(seg([[-a - 3, -h + 4], [0, -h - g - 2], [a + 3, -h + 4]], false, .3), 2.6) + ink(seg([[-a - 3, -h + 4], [0, -h - g - 2], [a + 3, -h + 4]], false, .3), 1.1, roof);
}
export const flag = (x: number, y: number, f = C.red) => ink(`M${x} ${y}v-13`, 1) + path(`M${x} ${y - 13}q5-3 9 0t8-1l-4 4 4 3q-5 2-9 0t-8 1Z`, f, .8);
export function tower(w: number, h: number, f = C.stone, roof = C.blue, cone = 1.5): string {
  const a = w / 2, B = seg([[-a, 0], [-a, -h], [a, -h], [a, 0]]);
  return tex(seg([[-a, 1], [a, 1], [a + h * .2, 6], [a, 6]]), 'cross', .7) + path(B, f) + tex(B, 'brick', .75) + tex(seg([[a * .1, 0], [a * .1, -h], [a, -h], [a, 0]], true, .2), 'hatch', .9)
    + win(-a * .1, -h * .3, w * .2, h * .13, true) + win(-a * .1, -h * .68, w * .2, h * .13, true)
    + path(seg([[-a - 2.5, -h], [-a - 2.5, -h - 4], [a + 2.5, -h - 4], [a + 2.5, -h]]), f, .9) + ink(range(5, k => `M${-a + k * w / 4} ${-h}v3.4`).join(''), 1.2)
    + solid(seg([[-a - 4, -h - 3], [0, -h - w * cone - 4], [a + 4, -h - 3]]), roof, 'tile', .85, 1.1) + tex(seg([[1, -h - 3], [0, -h - w * cone - 4], [a + 4, -h - 3]], true, .2), 'hatch', .8);
}
// 大聖堂。双塔と薔薇窓、控え壁の並ぶ身廊
export function cathedral(): string {
  const spire = (x: number, h: number) => put(x, 0, 1, path(seg([[-14, 0], [-14, -h], [14, -h], [14, 0]]), C.cream) + tex(seg([[-14, 0], [-14, -h], [14, -h], [14, 0]]), 'brick', .55) + tex(seg([[4, 0], [4, -h], [14, -h], [14, 0]], true, .1), 'hatch', .9)
    + ink(`M-14 ${-h * .36}H14M-14 ${-h * .39}H14M-14 ${-h * .68}H14M-14 ${-h * .71}H14M-10 0V${-h}M10 0V${-h}`, .8)
    + path(`M-8 ${-h * .74}V${-h * .74 - 16}Q0 ${-h * .74 - 28} 8 ${-h * .74 - 16}V${-h * .74}Z`, '#33241a', 1.1) + path(`M-5 ${-h * .74 - 4}Q-3 ${-h * .74 - 8}-3 ${-h * .74 - 13} 0 ${-h * .74 - 17} 3 ${-h * .74 - 13} 3 ${-h * .74 - 8} 5 ${-h * .74 - 4}Z`, C.gold, .9) + win(-4, -h * .43, 4.6, 15, true) + win(4, -h * .43, 4.6, 15, true)
    + solid(seg([[-15, -h], [0, -h - 58], [15, -h]]), C.blue, 'tile', .8, 1.2) + tex(seg([[2, -h], [0, -h - 58], [15, -h]], true, .1), 'hatch', .9)
    + ink(range(7, k => `M${-15 + k * 2.05} ${-h - k * 8}l-3.2-2.4M${15 - k * 2.05} ${-h - k * 8}l3.2-2.4`).join(''), 1.4)
    + [-14, 14].map(a => path(seg([[a - 3, -h], [a, -h - 17], [a + 3, -h]], true, .2), C.cream, .9)).join('') + ink(`M0 ${-h - 57}v-11M-3.6 ${-h - 64}h7.2`, 1.5));
  const nave: P[] = [[40, 0], [40, -58], [128, -70], [128, -10]];
  const rose = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => { const t = k * Math.PI / 6; return path(oval(Math.cos(t) * 8, -72 + Math.sin(t) * 8, 2.2), k % 2 ? C.blue : C.red, .6) + ink(`M0-72L${(Math.cos(t + .26) * 12).toFixed(1)} ${(-72 + Math.sin(t + .26) * 12).toFixed(1)}`, .6); }).join('');
  return tex(seg([[-44, 1], [40, 1], [128, -9], [150, 0], [60, 14]]), 'cross', .75)
    + solid(seg(nave), C.cream, 'brick', .5) + tex(seg(nave), 'hatch', .7) + solid(seg([[0, -118], [96, -124], [130, -68], [36, -56]]), C.blueDark, 'tile', .8, 1.2)
    + range(4, k => { const x = 54 + k * 22, y = -(x - 40) * .11; return path(seg([[x - 3, y], [x - 3, y - 48], [x, y - 62], [x + 3, y - 48], [x + 3, y]], true, .3), C.cream, .9) + tex(seg([[x, y], [x, y - 50], [x + 3, y - 48], [x + 3, y]], true, .1), 'hatch') + ink(`M${x + 1} ${y - 46}q-3-12-12-14`, 1.6) + (k < 3 ? win(x + 11, y - 14, 7, 26, true) : ''); }).join('')
    + path(seg([[-22, 0], [-22, -92], [0, -124], [22, -92], [22, 0]]), C.cream, 1.1) + tex(seg([[-22, 0], [-22, -92], [0, -124], [22, -92], [22, 0]]), 'brick', .4) + ink('M-22-92H22M-22-52H22M-22-55H22', .9)
    + range(9, k => path(`M${-20 + k * 4.5} -43v-7q2-3 3.6 0v7Z`, '#5b4630', .5)).join('')
    + path(oval(0, -72, 14), C.goldLight, 1.4) + path(oval(0, -72, 11.6), '#3a2a1e', .7) + rose + path(oval(0, -72, 3), C.gold, .7)
    + [13, 10, 7].map((a, k) => path(`M${-a} 0V-22Q${-a} ${-34 + k * 2} 0 ${-42 + k * 4}Q${a} ${-34 + k * 2} ${a} -22V0Z`, k === 2 ? C.woodDark : C.stone, .9)).join('') + ink('M0 0V-31', .9)
    + spire(-31, 116) + spire(31, 116);
}
export function chapel(): string {
  const n: P[] = [[10, 0], [10, -20], [46, -27], [46, -7]];
  return solid(seg(n), C.cream, 'brick', .5) + tex(seg(n), 'hatch', .7) + win(22, -5, 4, 10, true) + win(34, -7, 4, 10, true) + solid(seg([[0, -37], [38, -44], [49, -25], [12, -18]]), C.red, 'tile', .85, 1.1)
    + path(seg([[-12, 0], [-12, -20], [0, -38], [12, -20], [12, 0]]), C.cream) + tex(seg([[-12, 0], [-12, -20], [0, -38], [12, -20], [12, 0]]), 'brick', .4) + path(oval(0, -23, 3.4), C.blue, .8) + path('M-4 0V-9Q0-15 4-9V0Z', C.woodDark, .9)
    + put(0, -33, 1, path(seg([[-5, 0], [-5, -13], [5, -13], [5, 0]]), C.cream) + win(0, -2, 4, 8, true) + solid(seg([[-7, -13], [0, -30], [7, -13]]), C.blue, 'tile', .8) + ink('M0-30v-8M-2.6-35h5.2', 1.2));
}
export const millBody = shadow(24) + path(seg([[-15, 0], [-10, -52], [10, -52], [15, 0]]), C.cream) + tex(seg([[-15, 0], [-10, -52], [10, -52], [15, 0]]), 'plank', .7) + tex(seg([[2, 0], [2, -52], [10, -52], [15, 0]], true, .2), 'hatch', .9)
  + solid(`M-12-50Q-11-70 1-72Q13-69 12-50Z`, C.red, 'tile', .8, 1.1) + win(-3, -32, 5, 7) + path('M-5 0V-12Q0-17 5-12V0Z', C.woodDark, .9) + ink('M-15-24H15M-13.4-36H13', .8);
export const millSails = range(4, k => put(0, 0, 1, ink('M0 0V-46', 2) + path(seg([[1, -9], [1, -45], [12, -45], [12, -9]]), C.cream, .9) + ink(range(8, i => `M1 ${-9 - i * 4.6}H12`).join('') + 'M6.5-9V-45', .7), false, k * 90 + 12)).join('') + path(oval(0, 0, 3.4), C.woodDark, 1);
export const well = shadow(12) + solid('M-10 0V-10H10V0Q0 4-10 0Z', C.stone, 'brick') + path(oval(0, -10, 10, 3), '#3a2a1e', 1) + ink('M-9-10V-28M9-10V-28M-9-22H9M0-22V-13', 1.6) + solid(seg([[-13, -26], [0, -36], [13, -26]]), C.wood, 'plank', .8);
export const stall = (f: string) => shadow(15) + ink('M-14 0V-20M14 0V-20', 1.4) + path(seg([[-13, -8], [13, -8], [13, 0], [-13, 0]]), C.wood) + tex(seg([[-13, -8], [13, -8], [13, 0], [-13, 0]]), 'plank') + range(6, k => path(oval(-10 + k * 4, -9.5, 2.1), pick([C.red, C.gold, C.olive]), .6)).join('')
  + range(6, k => path(`M${-16.5 + k * 5.5} -18l${2 + k * .3}-9h4.4l${1.6 - k * .2} 9q-2.7 4-5.5 0Z`, k % 2 ? C.cream : f, .8)).join('');
export const hay = shadow(11) + solid('M-11 0Q-12-10-5-18Q0-23 5-18Q12-10 11 0Q0 3-11 0Z', C.ochre, 'thatch', .9);
export const sheaf = path('M-4 0Q-1-6-6-14Q0-18 6-14Q1-6 4 0Z', C.gold, .8) + ink('M-3-7H3M-2 0-4-13M0 0V-15M2 0l2-13', .7);

// ---- 山 ----
export function peak(w: number, h: number, f = C.stone, snow = false): string {
  const tip: P = [rnd(-w * .08, w * .08), -h], L = range(5, (k): P => [-w / 2 + (tip[0] + w / 2) * (k / 5) + rnd(-2, 2), -h * (k / 5) ** 1.15 + rnd(-3, 2)]), Rr = range(5, (k): P => [w / 2 - (w / 2 - tip[0]) * (k / 5) + rnd(-2, 2), -h * (k / 5) ** 1.15 + rnd(-3, 2)]);
  const ridge: P[] = [tip, [tip[0] + w * .03, -h * .8], [tip[0] - w * .03, -h * .6], [tip[0] + w * .07, -h * .38], [tip[0] + w * .02, -h * .16], [tip[0] + w * .08, 0]];
  const dark = seg([...ridge, ...Rr], true, .3);
  const lines = (n: number, s: number) => range(n, k => { const u = (k + .5) / n, y = -h * (1 - u * .92), x = tip[0] + s * (w / 2) * u * rnd(.25, .9); return `M${x.toFixed(1)} ${y.toFixed(1)}l${(s * w * .035).toFixed(1)} ${(h * rnd(.07, .16)).toFixed(1)}l${(s * rnd(-1, 3)).toFixed(1)} ${(h * .05).toFixed(1)}`; }).join('');
  return path(seg([...L, tip, ...Rr.slice().reverse()], true, .2), f, 1.3) + flat(dark, C.stoneDark, .65) + tex(dark, 'hatch', 1) + tex(dark, 'cross', .35)
    + (snow ? path(seg([tip, [tip[0] + w * .11, -h * .76], [tip[0] + w * .05, -h * .72], [tip[0] + w * .02, -h * .64], [tip[0] - w * .04, -h * .75], [tip[0] - w * .12, -h * .72]], true, .6), C.cream, .9) : '')
    + ink(seg(ridge, false, .3), 1.1) + ink(lines(16, -1), .75) + ink(lines(10, 1), .8);
}

// 峰の形。針、肩、双子、傾き
const CRAG: P[][] = [
  [[-.3, .34], [-.1, .66], [0, 1], [.12, .62], [.26, .4]], [[-.46, .3], [-.32, .62], [-.16, .66], [0, 1], [.2, .7], [.34, .34]],
  [[-.36, .4], [-.2, .84], [-.08, .68], [.04, 1], [.22, .56], [.4, .3]], [[-.44, .28], [-.24, .52], [-.05, .9], [.1, 1], [.17, .6], [.36, .36]],
];
// 連なる山なみ。すそは地面に溶ける
export function ridge(x0: number, x1: number, h: number, near: number, snow: boolean): string {
  const tone = near > .7 ? 'near' : near > .4 ? 'mid' : 'far', top: P[] = [], tips: { x: number; w: number; h: number }[] = [];
  for (let x = x0; x < x1;) {
    const w = h * rnd(.75, 1.3), t = h * rnd(.6, 1.1), c = x + w * .46;
    for (const [a, b] of pick(CRAG)) { top.push([c + a * w + rnd(-1.5, 1.5), -t * b + rnd(-2, 2)]); if (b === 1) tips.push({ x: top[top.length - 1][0], w, h: -top[top.length - 1][1] }); }
    x += w * rnd(.8, .95);
  }
  const line = seg(top, false, .3), end = top[top.length - 1];
  const body = `<path d="${line}L${end[0]} 14H${top[0][0]}Z" fill="url(#rock-${tone})"/>`;
  return body + tips.map(({ x, w, h: t }) => {
    const edge: P[] = [[x, -t], [x + w * .03, -t * .8], [x - w * .03, -t * .62], [x + w * .06, -t * .42], [x + w * .01, -t * .26]];
    const dark = seg([...edge, [x + w * .2, -t * .1], [x + w * .36, -t * .28], [x + w * .2, -t * .58]], true, .8);
    const crags = range(9, () => { const u = rnd(.14, .8), a = x - w * .36 * u * rnd(.2, 1); return `M${a.toFixed(1)} ${(-t * (1 - u)).toFixed(1)}l${rnd(-4, -1).toFixed(1)} ${rnd(5, 11).toFixed(1)}l${rnd(-1, 3).toFixed(1)} ${rnd(3, 6).toFixed(1)}`; }).join('');
    return flat(dark, '#4c4034', .28 + near * .2) + tex(dark, 'hatch', .55 + near * .45) + ink(seg(edge, false, .4), .8 + near * .4) + ink(crags, .5 + near * .35)
      + (snow ? path(seg([[x, -t], [x + w * .1, -t * .8], [x + w * .05, -t * .75], [x + w * .02, -t * .68], [x - w * .04, -t * .77], [x - w * .1, -t * .74]], true, .6), C.cream, .8) : '');
  }).join('') + ink(line, .8 + near * .9) + ink(range(Math.round((x1 - x0) / 9), () => { const x = rnd(x0, x1), y = rnd(-6, 12); return `M${x.toFixed(1)} ${y.toFixed(1)}l${rnd(-5, -2).toFixed(1)} ${rnd(2, 5).toFixed(1)}m5-3l2 4`; }).join(''), .7, INK, .6);
}
// 絵巻のような、端の巻いた霧
export const mist = (w: number) => { const bar = (x: number, y: number, a: number) => `M${x - a} ${y - 5}H${x + a}a5 5 0 0 1 0 10H${x - a}a5 5 0 0 1 0-10Z`; return fuse([bar(0, 0, w), bar(w * .22, -8, w * .55), bar(-w * .3, 8, w * .5)], C.cream, 1.8) + ink(`M${-w * .9} 1q4-5 8 0-1 4-4 2M${w * .9} 1q-4-5-8 0 1 4 4 2M${-w * .2}-8H${w * .5}M${-w * .5} 0H${w * .4}M${-w * .6} 8H${w * .02}`, .8, INK, .6); };
// 竜の眠る洞
export const cave = (() => {
  const out: P[] = [[-134, 22], [-136, -96], [-118, -142], [-86, -150], [-70, -176], [-34, -168], [-6, -186], [22, -164], [58, -160], [84, -128], [108, -112], [116, -70], [136, -44], [146, 18]];
  const mouth = curve([[-128, 26], [-126, -70], [-100, -122], [-40, -146], [30, -140], [82, -108], [106, -60], [122, 24]], false, 1), d = seg(out, false, 1);
  const vault = 'M-128 21L-115-79-93-101-58-126-22-123-5-136 25-122 47-126 76-98 91-65 105-42 119 14Z';
  const teeth = 'M-97-112L-83-122-76-103-68-129-51-135-42-119-35-136-24-140-16-110-10-132 2-141 7-121 12-139 34-133 39-123 48-129 60-116 67-119 77-104 64-108 56-91 40-107 29-97 9-106-14-96-24-109-48-103-58-114-79-98Z';
  return flat(d + 'Z', C.stoneDark) + tex(d + 'Z', 'cross', .7) + ink(d, 2.2)
    + flat(mouth + 'Z', '#4a342c') + flat(vault, '#2e2125') + tex(vault, 'hatch', .38)
    + flat(teeth, '#543831') + ink(mouth, 1.8)
    + path('M-84-126L-79-100-74-114-71-108-65-133ZM-46-140L-38-127-35-136-26-111-20-141ZM16-140L22-124 26-133 33-129 37-111 45-134ZM58-127L65-104 72-115Z', C.stoneDark, 1.2)
    + flat('M-81-125L-79-111-74-128ZM-32-136L-26-117-26-138ZM37-116L43-133 37-134Z', C.stone)
    + ink('M-76-132L-71-147-62-150-57-161M-42-142L-38-154-22-166M-3-142L-8-150 1-161M25-140L33-148 32-155M58-127L61-137 70-141M74-119L83-125M102-68L110-76 107-93M107-47L116-55M119 4L130-9 127-23', 1.3)
    + glow(126, .74, 5, 9) + glow(48, .48, 85, -80);
})();
// 階段破風の商館と、看板を出した宿
export function hall(roof: string, wall: string, lit = false): string {
  const F = 'M-14 0V-34H-10V-41H-6V-48H-2.500V-54H2.500V-48H6V-41H10V-34H14V0Z', S = seg([[14, 0], [14, -32], [32, -36], [32, -4]]);
  return tex(seg([[-14, 1], [32, -3], [42, 1], [18, 6]]), 'cross', .7) + path(S, wall) + tex(S, 'hatch') + solid(seg([[4, -50], [24, -53], [35, -34], [14, -31]]), roof, 'tile', .85, 1.1) + path(F, wall, 1.2) + tex(F, 'brick', .5) + range(3, r => range(3, k => win(-8 + k * 8, -14 - r * 10, 4, 6, r === 2, lit && (r + k) % 2 === 0)).join('')).join('') + path('M-4 0V-8Q0-12 4-8V0Z', C.woodDark, .9) + ink('M-14-11H14M-14-33H14', .9) + win(23, -14, 5, 8, true);
}
export const inn = (roof: string) => house({ w: 30, h: 30, d: 30, roof, smoke: true }) + ink('M-15-17H-25', 1.6) + path('M-29-16H-19V-9Q-20-5-24-3-28-5-29-9Z', C.red, 1.2) + path('M-26-13H-22V-7H-26Z', C.cream, .7) + ink('M-22-12q3 1 0 4', .8);
export const orchard = path(seg([[-20, 0], [22, -3], [26, -22], [-14, -20]]), '#7f8a4c', .9) + ink(seg([[-20, 0], [22, -3], [26, -22], [-14, -20]]), 2.2, C.woodDark) + put(-6, -9, .42, oak('#6f8450')) + put(12, -10, .42, oak(C.olive)) + put(2, -3, .42, oak(C.green));
// 薬屋。ランビキの看板が下がる
export const apothecary = house({ w: 30, h: 38, d: 30, roof: '#4c6a58' }) + ink('M-15-26H-30', 2) + path('M-29-25H-22V-20Q-15-16-17-9-20-5-26-5-33-6-34-10-34-17-29-20Z', C.blue, 1.4) + path('M-33-13Q-26-10-18-13-17-6-25-5-33-6-33-13Z', C.gold, .8) + glow(16, .8, -26, -12);
// 焼け焦げた木。火の鳥が通った跡
export const scorched = shadow(13) + glow(26, .9, 0, -26) + ink('M-3-1Q-8 0-12 3M3-1Q8 0 11 3M0 0l1 4', 2.6, '#2a1d18') + path(tube([[0, 0], [-1, -16], [2, -30], [-2, -42]], [4, 2.600, 2, .8], 14), '#2a1d18', 1.2) + ink('M0-18Q-8-22-10-32M2-26Q9-30 10-38M-6-25l-6 0M7-31l6 1', 2.4, '#2a1d18') + range(6, k => path(oval([-10, 10, -2, -12, 13, 3][k], [-33, -39, -44, -25, -30, -12][k], 1.700), k % 2 ? C.gold : '#e0662c', .5)).join('') + put(0, -44, .6, smoke);
// 枯れた大木。火の鳥の止まり木
export const deadOak = (() => { const t = tube([[0, 0], [-6, -36], [4, -70], [-5, -100], [8, -140]], [11, 7, 6, 5, 1.500], 26); return shadow(18) + ink('M2-72Q16-84 18-104M-3-92Q-16-108-16-126M-4-44Q12-52 20-66M4-112Q14-120 14-132', 5) + ink('M2-72Q16-84 18-104M-3-92Q-16-108-16-126M-4-44Q12-52 20-66M4-112Q14-120 14-132', 3, C.wood) + path(t, C.wood, 1.6) + tex(t, 'hatch') + ink('M-10 0Q-16 2-22 0M9 0Q14 3 22 1M-4-20q3 8 1 14M-3-58q4 8-1 16', 1.4); })();
// 谷にかかる吊り橋
export const gorge = `<path d="M-78-10L-86 96H86L80-10 30 22-6 60-24 30Z" fill="url(#rock-mid)"/>` + path(seg([[-44, -8], [44, -10], [30, 22], [14, 52], [-6, 60], [-24, 30]], true, 1), '#33262a', 1.2) + ink('M-26 10l8 20M-10 6l6 34M10 8l-2 36M26 4l-8 24', .9, C.stone, .6) + path(seg([[-78, -14], [-42, -10], [-24, 28], [-8, 60], [-50, 44], [-74, 20]], true, 1.5), C.stone, 1.6) + tex(seg([[-46, -10], [-42, -10], [-24, 28], [-8, 60], [-40, 30]]), 'cross') + path(seg([[42, -12], [80, -14], [74, 18], [48, 40], [8, 58], [28, 24]], true, 1.5), C.stone, 1.6) + tex(seg([[60, -13], [80, -14], [74, 18], [48, 40], [52, 10]]), 'cross')
  + ink('M-46-12Q0 12 46-14', 5) + ink('M-46-12Q0 12 46-14', 3, C.wood) + ink(range(12, k => { const u = (k + .5) / 12, x = -46 + u * 92, y = -12 + 44 * u * (1 - u) - 2 * u; return `M${x.toFixed(1)} ${(y - 2).toFixed(1)}v4M${x.toFixed(1)} ${y.toFixed(1)}v-11`; }).join('') + 'M-46-24Q0 0 46-26M-46-10V-27M46-12V-29', 1.1);
// 岩壁を二段に落ちる滝と、滝つぼ
export const falls = (() => {
  const cliff: P[] = [[-46, 10], [-42, -34], [-30, -58], [-26, -92], [-12, -116], [0, -110], [16, -122], [28, -98], [34, -62], [46, -44], [50, 10]], d = seg(cliff, false, 1), dark = seg([[14, -108], [16, -122], [28, -98], [34, -62], [46, -44], [50, 0], [26, -2], [22, -50], [12, -70]]);
  const shelf = 'M-29-56L-20-67-9-69 6-66 20-69 31-51 13-48 0-51-18-44Z';
  const pool = curve([[-48, 6], [-26, -5], [0, -9], [33, -3], [47, 6], [24, 17], [-23, 16]], true);
  // 二段の水は岩棚で一度受け、下の段で左右に分かれて落ちる
  const foam = path('M-26 3Q-31-2-24-3Q-24-10-17-7Q-13-12-9-5Q-4-6-3-2Q2-6 5-4Q9-12 14-8Q22-13 23-5Q31-5 27 2Q25 6 16 4T-4 5Q-14 8-26 3Z', '#dce4d5', 1)
    + flat('M-26 1Q-25-4-20-2Q-15-7-11-2Q-6-1-8 1Q-16-1-18 2ZM3 2Q6-3 11-2Q13-7 19-4L17-3Q16 0 22 1Q16 3 12 0Q10 3 3 2Z', '#87b1b2')
    + flat(oval(-27, -8, 1.6) + oval(-24, -13, 1) + oval(7, -10, 1.5) + oval(25, -10, 2) + oval(29, -6, 1.2), C.cream);
  return flat(d + 'Z', 'url(#rock-near)') + flat(dark, '#4c4034', .5) + tex(dark, 'cross') + ink(d, 1.7)
    + flat('M-27-85L-14-109-19-87-15-80-26-54-25-71ZM-38-28L-24-51-17-44-28-2-33-18-39-8ZM0-112L16-122 9-98 17-92 15-70 9-63 4-74Z', '#76654f')
    + path(shelf, C.stoneDark, 1.3) + tex(shelf, 'hatch')
    + ink('M-22-88L-17-76-25-62M-30-54L-21-58M-40-27L-34-17-37-5M-27-41L-23-34-30-11M18-109L25-97 20-87 26-70M32-54L29-37 40-6', 1.1)
    + path('M-12-114Q-3-110 6-114Q3-84 10-64L-12-65Q-6-96-12-114Z', '#6498a3', 1.4)
    + flat('M-10-112Q-7-110-4-112L-7-68-10-65Q-6-82-10-112ZM-2-111L4-112 4-69 1-82 0-76Z', '#d6e6db')
    + path(curve([[-19, -63], [-11, -70], [0, -65], [10, -71], [23, -64], [8, -58], [-8, -59]], true), '#7eaaa9', 1.2)
    + put(0, -68, .55, foam) + path(pool, '#477782', 1.5)
    + path(curve([[-38, 5], [-25, -2], [0, -5], [28, -4], [38, 5], [20, 11], [-19, 11]], true), '#78a6a4', .7)
    + path('M-15-64Q-1-60 14-64Q23-46 23 0H-23Q-22-43-15-64Z', '#55939e', 1.4)
    + flat('M-14-63Q-7-60-3-62Q-13-34-10 0H-19L-16-34-21-13Q-20-45-14-63ZM1-61L12-62Q20-43 20-9L14-30 16-3H7L9-19 5-13Q10-35 1-61Z', '#bfd7d2')
    + ink('M-12-59Q-17-43-17-25M7-57Q12-47 11-24M-1-50Q-4-30-4-11M3-45V-31M-8-107L-8-91M2-91L3-79', 1.5, '#edf2de')
    + path('M-6-2L1-22 7-14 9-1Z', '#635849', 1)
    + foam + ink('M-39 5H-29M-18 10H-9M12 7Q22 10 33 5M5 12H13', 1.3, C.cream)
    + put(-34, -2, .62, fern) + put(36, 0, .55, fern);
})();
// 谷川
export const stream = (p: P[]) => ink(curve(p), 12) + ink(curve(p), 9, '#5f8f96') + ink(curve(p.map(([x, y]): P => [x + 1, y - 1])), 1, C.cream, .9);
// 昔の竜の骨
export const bones = (() => {
  const back: P[] = [[-50, -4], [-34, -22], [-10, -30], [14, -26], [28, -14]], rib = (x: number, y: number, h: number) => `M${x} ${y}Q${x + 11} ${y + h * .35} ${x + 3} ${y + h}`;
  const ribs = range(7, k => rib(-32 + k * 8, -22 - Math.sin((k + 1) / 8 * 3.1) * 7, 21 + Math.sin((k + 1) / 8 * 3.1) * 8)).join('');
  return shadow(50) + ink(ribs, 5) + ink(ribs, 2.900, C.bone) + ink(curve(back), 7.500) + ink(curve(back), 5, C.bone) + ink(spine(back, 16).map(a => { const p = side(a, 2.600), q = side(a, -2.600); return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`; }).join(''), 1)
    + path('M22-20Q26-32 40-29L58-15Q62-9 56-7L44-8 40-2 32-3Q20-8 22-20Z', C.bone, 1.7) + path(oval(36, -19, 4.200, 3.600), '#33241a', .8) + path(oval(54, -12, 1.500), '#33241a', 0) + ink('M44-8l2 4 2-4 2 4 2-4 2 4', 1.2) + path('M28-27Q16-38 4-39 16-31 23-20Z', C.bone, 1.4) + put(-20, 1, .7, fern) + put(12, 2, .6, fern);
})();
// 岩にまぎれて眠る石の巨人
export const giant = (() => {
  const d = seg([[-34, 12], [-36, -28], [-28, -52], [-30, -74], [-12, -92], [12, -94], [28, -80], [30, -56], [36, -36], [38, 12]], false, 1), dark = seg([[14, -92], [28, -80], [30, -56], [36, -36], [38, 0], [20, -4], [18, -40], [22, -62]]);
  return `<path d="${d}Z" fill="url(#rock-near)"/>` + flat(dark, '#4c4034', .4) + tex(dark, 'cross') + ink(d, 1.8) + path('M-24-62Q-14-72-3-63L-4-57Q-14-62-23-56ZM4-63Q14-72 24-62L23-56Q14-62 5-57Z', C.stoneDark, 1.2) + ink('M-19-51q6 5 12 0M7-51q6 5 12 0M-16-48v2M-12-47v2M10-47v2M14-47v2', 1.6) + path('M-4-58L-8-38Q0-32 8-38L4-58Z', C.stone, 1.3) + tex('M0-58L2-36 8-38 4-58Z', 'hatch') + ink('M-10-27Q0-23 10-27', 1.700)
    + fuse([puff(-14, -18, 11, 9, 7), puff(14, -18, 11, 9, 7), puff(0, -10, 14, 12, 8)], C.olive, 2) + ink('M-16-20q2 6 0 10M-6-16q2 8 0 12M4-15q2 8 0 12M14-20q2 6 0 9', .9) + put(-14, -88, .5, pine()) + put(2, -92, .62, pine()) + put(18, -86, .46, pine()) + ink('M30-88q5-5 9 0M38-98q4-4 7 0', 1.2);
})();
// 光る水晶
export const crystal = (f: string) => glow(24, .7, 0, -9) + [[-9, 11, -24], [8, 13, 22], [0, 22, 0]].map(([x, h, t]) => put(x, 0, 1, path(`M-4 0V${-h * .7}L0 ${-h} 4 ${-h * .7}V0Z`, f, 1.2) + path(`M0 ${-h}L4 ${-h * .7}V0H1Z`, INK, 0, 'opacity=".25"') + ink(`M0 ${-h}V0`, .7), false, t)).join('');
// 坑口から延びる線路と、鉱石を積んだ車
export const rails = (p: P[]) => { const s = spine(p, 22), at = (d: number) => s.map((a, k) => { const q = side(a, d); return `${k ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`; }).join(''); return ink(s.map(a => { const q = side(a, 6), r = side(a, -6); return `M${q[0].toFixed(1)} ${q[1].toFixed(1)}L${r[0].toFixed(1)} ${r[1].toFixed(1)}`; }).join(''), 2.200, C.woodDark) + ink(at(3.500) + at(-3.500), 1.6); };
export const oreCart = shadow(12) + path('M-12-5L-14-18H14L12-5Z', C.wood, 1.4) + tex('M-12-5L-14-18H14L12-5Z', 'plank') + range(6, k => path(oval(-9 + k * 3.6, -19 - (k % 2) * 2.500, 3.200), pick([C.gold, C.goldLight, '#7fb0ae']), .8)).join('') + path(oval(-7, -3, 3.600) + oval(7, -3, 3.600), C.stoneDark, 1.2);

// 都の堀割と、道の通る石橋、小舟
export const bridge = path('M-40 12V-8Q0-24 40-8V12H26Q22-4 0-5-22-4-26 12Z', C.stone, 1.6) + tex('M-40 12V-8Q0-24 40-8V12H26Q22-4 0-5-22-4-26 12Z', 'brick', .8);
const hull = 'M-21-9Q1-4 22-10Q18 0 10 4H-10Q-18 1-21-9Z';
export const boat = path(hull, C.wood, 1.3) + tex(hull, 'plank', .65)
  + flat('M-16-2Q0 2 16-1L10 4H-10Z', C.woodDark, .85)
  + path('M-22-10Q1-5 22-11L21-8Q1-2-21-7Z', C.ochre, 1)
  + ink('M-15-3Q-2 1 14-3M-10-6L-8 1M-7-6L-5 1M15-7L12-1', .75)
  + flat(oval(-17, -7.5, .75) + oval(-2, -6, .75) + oval(18, -8, .75), INK)
  + path('M-1-11L12-3 16-2 21 2 19 4 13 1 11-2-2-9Z', C.stone, .85);
export const whirl = flat(oval(0, 0, 34, 16), C.blueDark, .4) + ink(range(3, k => { const o = k * 2.09; return curve(range(22, (i): P => { const r = 4 + i * 1.75, t = o + i * .42; return [Math.cos(t) * r, Math.sin(t) * r * .5]; }), false, 0); }).join(''), 2.6, C.cream, .8) + ink(range(3, k => { const o = k * 2.09 + .5; return curve(range(22, (i): P => { const r = 4 + i * 1.75, t = o + i * .42; return [Math.cos(t) * r, Math.sin(t) * r * .5]; }), false, 0); }).join(''), 1.3) + path(oval(0, 0, 7, 3.500), '#16243c', 1);
// 間口の狭い家が軒を接して並ぶ、運河沿いや広場の家並み。破風の形と壁の色が1軒ずつ違う
export function terrace(n: number, walls: string[], roofs: string[], lit = false): string {
  let x = 0, out = '';
  const hs = range(n, () => ({ w: rnd(17, 23), h: rnd(26, 44), kind: Math.floor(rnd(0, 4)) }));
  const all = hs.reduce((t, a) => t + a.w, 0);
  hs.forEach(({ w, h, kind }, i) => {
    const l = x - all / 2, r = l + w, m = (l + r) / 2, wall = walls[i % walls.length], roof = roofs[(i + kind) % roofs.length], g = w * .62;
    // 0: 三角破風 1: 階段破風 2: 鐘形の破風 3: 平入りの屋根
    const top = kind === 0 ? `L${m} ${-h - g}` : kind === 1 ? `V${-h - 3}H${l + 3}V${-h - 8}H${l + 6}V${-h - 13}H${r - 6}V${-h - 8}H${r - 3}V${-h - 3}H${r}` : kind === 2 ? `Q${l + 5} ${-h - 2} ${l + 5} ${-h - 8}Q${m} ${-h - 20} ${r - 5} ${-h - 8}Q${r - 5} ${-h - 2} ${r} ${-h}` : '';
    const d = `M${l} 0V${-h}${top}L${r} ${-h}V0Z`;
    out += (kind === 3 ? solid(seg([[l - 1, -h + 1], [l + 3, -h - g], [r - 3, -h - g], [r + 1, -h + 1]]), roof, 'tile', .85, 1.1) + path(seg([[m - 3, -h - 3], [m - 3, -h - 9], [m, -h - 12], [m + 3, -h - 9], [m + 3, -h - 3]]), wall, .9) + win(m, -h - 3.500, 3, 4, false, lit) : solid(seg([[l + 2, -h - 1], [m, -h - g - 3], [m + 7, -h - g - 3], [r + 2, -h - 1]]), roof, 'tile', .85, 1.1))
      + path(d, wall, 1.2) + (i % 3 === 1 ? tex(d, 'brick', .6) : i % 3 === 2 ? ink(`M${l} ${-h}H${r}M${l} ${-h * .55}H${r}M${m} ${-h}V${-h * .55}M${l} ${-h * .55}L${l + 5} ${-h}M${r} ${-h * .55}L${r - 5} ${-h}`, 1.5, C.woodDark) : ink(`M${l} ${-h * .5}H${r}`, .8)) + tex(seg([[r - w * .3, 0], [r - w * .3, -h], [r, -h], [r, 0]]), 'hatch', .7)
      + (kind === 0 ? ink(`M${l - 2} ${-h + 2}L${m} ${-h - g - 1}L${r + 2} ${-h + 2}`, 2.8) + ink(`M${l - 2} ${-h + 2}L${m} ${-h - g - 1}L${r + 2} ${-h + 2}`, 1.3, roof) : '')
      + range(Math.floor((h - 12) / 11), row => win(l + w * .3, -15 - row * 11, 3.6, 6, row % 2 === 1, lit && (row + i) % 2 === 0) + win(r - w * .3, -15 - row * 11, 3.6, 6, row % 2 === 1, lit && (row + i) % 3 === 0)).join('')
      + path(`M${m - 3} 0V-8Q${m}-12 ${m + 3}-8V0Z`, pick([C.woodDark, C.redDark, C.blueDark]), .9) + (rnd() < .4 ? path(`M${l + 2}-11H${r - 2}L${r} -7H${l}Z`, pick([C.red, C.blue, C.olive]), .8) : '');
    x += w;
  });
  return tex(oval(4, 2, all / 2 + 4, 5), 'cross', .8) + out;
}
// 市庁舎。1階は吹き抜けの拱廊、屋根に小塔
export const cityHall = (() => {
  const B = seg([[-36, 0], [-36, -36], [36, -36], [36, 0]]), T = seg([[-40, -35], [-28, -58], [28, -58], [40, -35]]);
  return tex(oval(4, 2, 44, 6), 'cross') + path(B, C.cream, 1.7) + tex(B, 'brick', .5) + range(5, k => path(`M${-31 + k * 13.4} 0V-11Q${-26.200 + k * 13.4}-19 ${-21.400 + k * 13.4}-11V0Z`, '#3a2a1e', 1)).join('') + ink('M-37-19H37M-37-21.500H37', .9) + range(6, k => win(-29 + k * 11.6, -24, 4.600, 8, true, k % 2 === 0)).join('')
    + solid(T, C.red, 'tile', .85, 1.6) + range(3, k => { const x = -18 + k * 18; return path(seg([[x - 5, -40], [x - 5, -48], [x, -54], [x + 5, -48], [x + 5, -40]]), C.cream, 1) + win(x, -41, 3.600, 5); }).join('')
    + path('M-6-57V-70H6V-57Z', C.cream, 1.2) + win(0, -59, 5, 8, true) + solid(seg([[-9, -69], [0, -86], [9, -69]]), C.blue, 'tile', .85, 1.2) + flag(0, -85, C.gold) + put(-30, -30, .7, flag(0, 0, C.red)) + put(30, -30, .7, flag(0, 0, C.blue));
})();
// 荷揚げの踏み車クレーン
export const crane = shadow(18) + path(seg([[-14, 0], [-11, -32], [11, -32], [14, 0]]), C.wood, 1.5) + tex(seg([[-14, 0], [-11, -32], [11, -32], [14, 0]]), 'plank') + path(oval(0, -15, 9), '#3a2a1e', 1.2) + ink(oval(0, -15, 6) + 'M-9-15H9M0-24V-6M-6-21L6-9M6-21L-6-9', 1.1, C.ochre) + solid(seg([[-15, -31], [-3, -48], [6, -48], [15, -31]]), C.redDark, 'tile', .85, 1.3)
  + ink('M4-40L38-62', 4.6) + ink('M4-40L38-62', 2.6, C.wood) + ink('M37-61V-28', 1) + path('M31-28H43V-18H31Z', C.ochre, 1.1) + ink('M31-23H43M37-28V-18', .8);
// 鍛冶屋。炉が赤く光る
export const smithy = put(0, 0, 1, house({ w: 30, h: 22, d: 30, roof: '#6d4a38', style: 'stone', smoke: true })) + glow(26, 1, 0, -8) + path('M-9 0V-13Q0-20 9-13V0Z', '#2a1712', 1.1) + path('M-6 0Q-7-7-2-6 0-13 3-7 7-7 6 0Z', '#e0662c', .8) + path('M-2 0Q-2-6 1-7 4-4 3 0Z', C.goldLight, .5) + put(-24, 3, 1, path('M-7-9H8L5-5H2V-2H5V0H-5V-2H-2V-5H-4Z', C.stoneDark, 1.1));
// 普請中の家。足場と梁だけの屋根
export const building = (() => { const B = seg([[-18, 0], [-18, -26], [18, -26], [18, 0]]); return shadow(24) + path(B, C.stone, 1.2) + tex(B, 'brick') + win(-8, -9, 5, 8) + win(8, -9, 5, 8) + ink('M-18-26L0-48 18-26M-9-37H9M-18-26H18M0-48V-26M-10-26V-36M10-26V-36', 2.8) + ink('M-18-26L0-48 18-26M-9-37H9M-18-26H18M0-48V-26M-10-26V-36M10-26V-36', 1.4, C.ochre) + ink('M-24 0V-40M24 0V-40M-26-14H-16M16-14H27M-26-28H-16M16-28H27M-24-14L-18 0M24-28L18-14', 1.6, C.woodDark) + ink('M26 0L34-30M31 0L38-30M27-6h5M29-13h5M31-20h5', 1.1); })();
// 広場の噴水
export const fountain = shadow(18) + solid('M-18-2Q-18-9 0-9T18-2V2Q18 8 0 8T-18 2Z', C.stone, 'brick', .7, 1.4) + path(oval(0, -3, 16, 4.500), '#5c8d95', 1) + path('M-3-3L-2-22H2L3-3Z', C.stone, 1.1) + path('M-8-22Q0-15 8-22Z', C.stone, 1.1) + path('M-3-24Q-4-31 0-34 4-31 3-24Z', C.gold, 1) + ink('M-6-22Q-13-22-12-6M6-22Q13-22 12-6M-3-22Q-7-20-6-5M3-22Q7-20 6-5', 1.4, '#dcebe6');
// 洗濯物のひも
export const laundry = (w: number) => ink(`M${-w / 2}-14Q0-7 ${w / 2}-14`, 1) + range(5, k => { const u = (k + .7) / 5.4, x = -w / 2 + w * u, y = -14 + 14 * u * (1 - u); return path(`M${x - 3} ${y}H${x + 3}L${x + 3.4} ${y + 8}H${x - 3.4}Z`, [C.cream, C.red, C.cream, C.blue, C.ochre][k], .8); }).join('');
// 回廊のある中庭
export const cloister = path(seg([[-30, 6], [-22, -16], [30, -16], [36, 6]]), '#76874a', 1.4) + ink(seg([[-24, 2], [-18, -13], [26, -13], [31, 2]]), 1, C.cream) + ink('M2-13L4 2M-21-6H29', 2.6, C.paper) + path(oval(3, -6, 4, 2), C.blue, .9) + range(4, k => put([-12, 16, -14, 20][k], [-8, -8, 0, 0][k], .5, bush(C.green))).join('') + ink(range(9, k => `M${-30 + k * 8.200} 7V-2q4-5 8 0`).join('') + 'M44 7V-2', 2.600) + ink(range(9, k => `M${-30 + k * 8.200} 7V-2q4-5 8 0`).join('') + 'M44 7V-2', 1.3, C.cream);

// 都の門の塔。旗と松明がある
export const gate = put(0, 0, 1, squareTower(32, 62, C.stone, C.red)) + glow(18, 1, 0, -20) + path('M-3-17Q-5-24 0-29 5-23 3-17Z', C.gold, 1) + ink('M0-17v7', 2.2) + flag(0, -77, C.blue);
// 岩棚に建つ修道院
export const abbey = (() => {
  const cliff = seg([[-58, -34], [-20, -39], [30, -37], [60, -32], [50, -10], [38, 12], [10, 6], [-22, 14], [-46, 4]]);
  return path(cliff, C.stone, 1.8) + tex(seg([[14, -37], [60, -32], [50, -10], [38, 12], [16, 7], [22, -14]]), 'cross') + ink('M-44-30l5 14-3 12M-26-34l4 18-4 16M-6-36l3 14 5 10-4 12M28-32l6 14-3 14', 1)
    + put(4, -35, .95, house({ w: 24, h: 18, d: 40, roof: C.blue, wall: C.stone, style: 'stone' })) + put(-26, -36, 1, squareTower(18, 44, C.stone, C.blue)) + put(48, -34, .5, pine());
})();
export function squareTower(w: number, h: number, f = C.stone, roof = C.red): string {
  const a = w / 2, B = seg([[-a, 0], [-a, -h], [a, -h], [a, 0]]);
  return path(B, f, 1.3) + tex(B, 'brick', .75) + tex(seg([[a * .2, 0], [a * .2, -h], [a, -h], [a, 0]]), 'hatch') + win(-a * .15, -h * .3, w * .2, h * .16, true) + win(-a * .15, -h * .66, w * .2, h * .16, true) + solid(seg([[-a - 4, -h + 2], [-a * .3, -h - w * .5], [a * .3, -h - w * .5], [a + 4, -h + 2]]), roof, 'tile', .85, 1.2);
}
export const lighthouse = path(seg([[-10, 0], [-7, -52], [7, -52], [10, 0]]), C.cream, 1.3) + tex(seg([[-10, 0], [-7, -52], [7, -52], [10, 0]]), 'brick') + tex(seg([[1, 0], [1, -52], [7, -52], [10, 0]]), 'hatch') + path('M-9.500-14H9.500L9-24H-9ZM-8.600-34H8.600L8-44H-8Z', C.red, .9) + path('M-11-52H11L9-58H-9Z', C.woodDark, 1) + glow(32, 1, 0, -66) + path('M-7-58Q-10-68-3-68-2-76 2-80 3-72 7-70 10-62 7-58Z', C.red, 1) + path('M-4-58Q-4-66 0-70 5-64 4-58Z', C.gold, .7);
// 森の庵。茅葺きに小さな鐘
export const hermitage = house({ w: 28, h: 18, d: 38, thatch: true, roof: C.ochre, smoke: true }) + ink('M-5-40V-52M5-40V-52M-8-51L0-59 8-51', 2.6) + path('M-3.500-43Q-3-50 0-50 3-50 3.500-43Z', C.gold, 1) + ink('M0-59v-8M-2.600-64h5.200', 1.3);
// 十分の一税の大納屋
export const barn = house({ w: 40, h: 22, d: 58, thatch: true, roof: C.ochre });
// 鐘楼。上の階は吹き抜けで、鐘が見える
export const belfry = (() => {
  const B = seg([[-19, 0], [-19, -92], [19, -92], [19, 0]]);
  return tex(seg([[-19, 1], [19, 1], [44, 8], [19, 8]]), 'cross') + path(B, C.cream, 1.8) + tex(B, 'brick', .7) + tex(seg([[6, 0], [6, -92], [19, -92], [19, 0]]), 'hatch') + ink('M-20-40H20M-20-43H20', 1) + path('M-6 0V-13Q0-21 6-13V0Z', C.woodDark, 1.1) + win(-8, -24, 5, 10, true) + win(8, -24, 5, 10, true)
    + path(seg([[-23, -92], [23, -92], [23, -97], [-23, -97]]), C.stone, 1.2) + path(seg([[-21, -97], [-21, -140], [21, -140], [21, -97]]), '#33241a', 1.6) + path('M-21-97V-140H-16V-97ZM16-97V-140H21V-97ZM-21-140H21V-135Q0-148-21-135Z', C.cream, 1.2) + solid(seg([[-26, -139], [0, -182], [26, -139]]), C.blue, 'tile', .85, 1.6) + tex(seg([[3, -139], [0, -182], [26, -139]]), 'hatch') + ink('M0-181v-12M-4-189H4', 1.7);
})();

// ---- 生き物 ----
export const sheep = (f = C.bone) => ink('M-5-4V0M-1-4V0M4-4V0M7-4V0', 1.5) + path(puff(1, -8, 9, 6, 9), f, 1) + ink('M-4-9q1.5 2 3 0M1-6q1.5 2 3 0M3-10q1.5 2 3 0', .7) + path(oval(-9, -10, 3.2, 2.5), '#5d4534', .9);
export const birds = (n: number) => ink(range(n, k => { const x = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 11, y = Math.ceil(k / 2) * 5 + rnd(-2, 2); return `M${x - 5} ${y - 2.5}q3-2.5 5 1q2-3.5 5-1`; }).join(''), 1.4);

const crown = path('M-10 4L-12-7-6-2 0-11 6-2 12-7 10 4Q0 7-10 4Z', C.goldLight, 1.3) + path(oval(0, 0, 2), C.red, .7) + path(oval(-6, 1, 1.4) + oval(6, 1, 1.4), C.blue, .6);
const goblet = path('M-6-14H6Q6-4 1.500-3V3H5V6H-5V3H-1.500V-3Q-6-4-6-14Z', C.gold, 1.2) + tex('M1-14H6Q6-4 1.500-3V6H5V3H1Z', 'hatch');
// 洞の竜。黒い輪郭で翼の指骨を通し、腹の甲と爪が金貨に埋もれないようにする
const wing = (() => {
  const web = 'M10-49Q-6-87-22-115Q-61-140-103-121Q-84-111-103-83Q-77-91-85-57Q-56-73-51-46Q-30-59-10-40Z';
  const spars = 'M8-47Q-5-65-23-112Q-61-137-103-121M-23-112Q-65-121-103-83M-23-111Q-59-98-85-57M-23-111Q-47-84-51-46';
  return path(web, '#ab4029', 2)
    + flat('M-91-116Q-40-137-23-111Q-47-120-91-116M-94-88Q-59-112-25-110Q-56-102-94-88M-78-65Q-57-93-25-109Q-61-72-78-65M-47-54Q-43-92-22-108L1-54Q-28-78-47-54Z', '#dc6930')
    + tex('M-92-87Q-44-101-24-111Q-54-100-78-67L-53-83-51-51Q-36-70-4-48L-25-110Z', 'hatch', .55)
    + ink(spars, 3.6) + ink(spars, 1.5, '#c1974d')
    + path('M-27-111Q-32-122-20-129L-21-117-14-111-20-106Z', C.bone, 1.4)
    + path('M-22-104Q-13-61 4-44L14-53Q-5-66-16-109Z', C.green, 1.6);
})();

const dragonBody = (() => {
  const hide = 'M-91-42C-121-12-94-13-66-29Q-42-52-11-50C21-46 19-67 16-83Q8-113 47-116L49-97Q34-94 42-76C63-27 11-2-28-11Q-52-16-76-7C-112 7-127-24-91-42Z';
  const chest = 'M47-99C17-89 57-64 28-38Q5-16-45-17Q-2-2 28-24Q57-46 43-77Q35-92 49-96Z';
  return path('M-95-40L-99-46-82-48-89-34-90-39ZM-38-41L-36-54-23-45-16-57-6-50 3-62 8-59 4-72 16-70 4-84 16-83 3-99 16-96 10-112 22-109 20-123 39-112Z', C.red, 1.6)
    + path(hide, '#647c4b', 2.3) + tex(hide, 'scale', .7)
    + flat('M-105-23C-100-7-70-36-61-27L-43-23Q-77-19-88-8Q-107-5-105-23M18-99Q15-75 30-67C15-54-4-40-39-40Q20-66 13-78Z', C.greenDark, .8)
    + path(chest, '#dbac5f', 1.5)
    + ink('M35-87L40-85M33-79L42-78M35-71L45-70M36-63L46-61M36-55L46-50M34-48L43-42M30-41L40-35M25-36L34-29M18-31L26-24M11-27L17-19M1-23L5-15M-10-20L-8-13M-22-18V-13', 1.2)
    + ink('M-100-13Q-92-9-78-16M20-93Q17-86 22-78M27-103L23-100', 1.6, '#adb277');
})();
const talons = path('M-6-5Q-1-6 1 1L-7-1ZM0-6Q5-8 8 1L0-1ZM6-7Q13-9 15-2L7-3Z', C.bone, 1.25);
const legs = solid('M-51-17Q-63-43-41-43Q-21-43-31-25L-43-13-33-8Q-24-9-20-3L-43-2-58-11Z', C.green, 'scale', .6, 2)
  + solid('M8-54Q23-58 23-42L14-29 26-12 39-9 41-4 20-4 1-26Q-3-30 4-44Z', C.green, 'scale', .6, 2)
  + flat('M-51-18L-38-25-47-13-34-6-51-10ZM4-27L10-34 8-27 21-9Z', C.greenDark)
  + ink('M-51-30Q-50-40-40-39M8-41Q10-49 16-49', 2, '#b7b677')
  + put(-30, -2, 1, talons) + put(33, -3, 1, talons);

const dragonHead = path('M44-107Q30-113 17-142Q44-133 56-111ZM57-115Q47-127 44-144Q60-139 67-116Z', C.bone, 1.9)
  + ink('M28-126L34-129M34-121L42-124M49-129L54-132M52-124L58-127', 1)
  + path('M47-105L94-103 90-95 78-90 94-79Q79-76 57-88Z', C.redDark, 1.5)
  + path('M45-101Q60-91 74-90L93-84Q96-77 90-77L63-82 52-80 55-88 38-84Z', C.green, 1.8)
  + path('M33-101Q31-119 52-121L61-126 78-112 91-114Q103-112 95-101L67-102 59-94 40-92 43-98 24-92Z', C.green, 2.1)
  + path('M44-106Q29-102 16-116L33-115 22-126Q45-122 50-111Z', C.red, 1.6)
  + ink('M46-107L34-111 30-115M41-111L33-120M72-111L76-109M63-98L59-99 55-96', 1.1)
  + path('M52-111Q60-117 69-107Q57-102 52-111Z', '#ffc449', 1.6)
  + ink('M46-116L55-116 69-110M60-112L60-108M83-111L88-113M92-109L90-107M64-86L80-82', 2)
  + flat('M40-103Q50-102 53-108L62-103 55-99 45-98ZM64-118L78-112 85-112 77-109Z', '#a1a95b')
  + path('M67-102L69-94 73-102ZM77-102L79-97 83-102ZM87-102L92-92 94-101ZM77-89L80-95 82-87ZM58-84L57-75 64-82Z', C.bone, 1);
const breath = glow(31, .7, 113, -94)
  + path('M83-96C101-106 109-90 125-108Q124-100 118-97Q134-100 146-87Q130-92 120-84L124-79Q110-78 103-90Z', '#c34822', 1.3)
  + flat('M86-96Q99-98 106-95L116-98 111-92Q119-94 131-90Q118-91 111-86Q103-93 86-96Z', '#ffbd37')
  + flat('M87-96L107-93 104-91Z', '#ffec9b');

export function dragon(): string {
  const coins = range(120, () => { const t = rnd(-1, 1), y = -rnd() * (1 - t * t) * 44 + 8; return path(oval(t * 118, y, 4, 2.3), pick([C.gold, C.goldLight, C.ochre]), .6); }).join('');
  const mound = curve([[-130, 12], [-112, -8], [-70, -30], [-10, -40], [50, -32], [104, -10], [128, 12]]) + 'Q0 24-130 12Z';
  return tex(oval(0, 6, 128, 12), 'cross', .8) + path(mound, C.ochre, 1.6) + coins + put(70, -20, 1, goblet)
    + path('M6-47Q-8-94-19-98Q-4-100 2-90L4-106Q12-91 26-75Z', C.redDark, 1.6)
    + ink('M4-103L12-63M-10-96L10-63', 1.4) + dragonBody + legs + wing + dragonHead + breath
    + range(46, () => { const t = rnd(-1, 1); return path(oval(t * 112, rnd(0, 11), 4.4, 2.6), pick([C.gold, C.goldLight, C.ochre]), .7); }).join('')
    + put(-75, 5, .9, crown, false, -12) + put(100, 4, 1.1, goblet);
}
// 海蛇。波間に胴の輪が見える
export function serpent(): string {
  const loop = (x: number, r: number, w: number) => { const p = range(9, (k): P => [x - Math.cos(k / 8 * Math.PI) * r, -Math.sin(k / 8 * Math.PI) * r * 1.25 + 4]); return path(spikes(p, [w * .8, w, w * .8], 12, 6), C.red, 1) + fuse([tube(p, [w * .8, w, w * .8])], C.green, 2.2, 'scale') + tex(tube(p.map(([a, b]): P => [a, b + w * .45]), [w * .3, w * .45, w * .3]), 'hatch', .9); };
  const neck: P[] = [[38, 6], [36, -22], [46, -48], [36, -70], [48, -86], [62, -82]], w = [10, 9, 8, 7, 7, 6];
  return loop(-78, 14, 5) + loop(-40, 19, 7.5) + loop(4, 22, 9) + path(spikes(neck, w, 18, 8, 0, .9), C.red, 1) + fuse([tube(neck, w, 40)], C.green, 3, 'scale')
    + ink('M42 5Q40-20 49-39Q56-50 44-68Q42-78 53-81', 3.8, C.gold)
    + ink('M32-11L32-21M33-24L38-37M39-45L36-55', 1.6, C.cream, .7)
    + path('M52-93Q64-100 76-90L96-86Q100-80 92-79L78-78 92-71Q86-67 78-68L62-72Q50-78 52-93Z', C.green, 1.4) + tex('M52-93Q64-100 76-90L78-78 62-72Q50-78 52-93Z', 'scale', .8) + path('M56-95Q52-108 42-112 47-101 50-90Z', C.red, 1) + path('M58-88Q45-95 38-86Q46-87 52-81L44-79Q49-74 60-77Z', C.gold, 1.1) + ink('M45-88L57-82M49-78L55-80', 1) + path(oval(69, -87, 3.2, 2.8), C.gold, 1) + ink('M69-89v4M64-92l8 1', 1.2) + ink('M92-76q9 0 12 5l4-3m-4 3l2 4', 1.4, C.red) + path('M80-78l1.5 4 2-4ZM86-79l1.5 4 2-4Z', C.cream, .6);
}
export function whale(): string {
  const d = 'M-66-6Q-74-40-34-48Q10-54 40-26Q56-14 70-22Q80-42 96-44Q90-30 96-20Q82-14 74-12Q50 4 20 6H-50Z';
  return path(d, C.blue, 1.5) + tex(d, 'hatch', .8) + flat('M-66-6Q-60-16-30-14T30-4L20 6H-50Z', C.bone, .9) + ink(range(9, k => `M${-58 + k * 8} ${-9 + k * .6}q3 7 9 14`).join(''), .9) + ink('M-66-9Q-46-22-26-14', 1.5) + path('M-14-12Q2-10 16 8-2 10-16 0Z', C.blueDark, 1.2) + ink('M-8-8Q2-4 8 4', .8, C.stone)
    + path(oval(-40, -26, 4.6, 3.6), C.gold, 1.1) + path(oval(-40, -26, 1.6), INK, 0) + ink('M-47-31q7-4 13 0', 1.3) + ink('M-24-49q-2-14-14-15M-22-49q0-17 0-21M-20-49q2-14 14-15M-38-64q-5 0-5 5M-6-64q5 0 5 5', 1.5, C.blueDark);
}
// 帆船
export function ship(): string {
  const hull = 'M-58-22Q-52 2-36 8H36Q54 0 62-26L40-17H-38Z', sail = 'M-34-92Q-22-88 0-88T36-93Q46-66 34-36Q16-44 0-42T-32-36Q-22-64-34-92Z';
  const castle = (x: number, y: number, w: number) => solid(seg([[x, y], [x - 2, y - 13], [x + w + 2, y - 13], [x + w, y]]), C.wood, 'plank', .8) + path(range(4, k => `M${x - 2 + k * (w + 4) / 4} ${y - 13}v-5h${(w + 4) / 7}v5Z`).join(''), C.ochre, .8);
  return ink('M0-10V-118', 4) + ink('M0-10V-118', 2, C.wood) + ink('M-36-20 0-108 40-20M-26-18 0-108 28-18M-14-18 0-108 14-18' + range(5, k => `M${-30 + k * 5} ${-34 - k * 13}H${32 - k * 5}`).join(''), .6)
    + path(sail, C.cream, 2) + flat('M-7-88.5Q0-88 7-88.5Q10-64 7-42.5Q0-42-7-42.5Q-3-66-7-88.5ZM-29-73Q0-68 41-74L41.5-62Q0-56-26-61Z', C.red, .92) + tex('M10-90Q24-90 36-93Q46-66 34-36Q22-40 12-42Q20-66 10-90Z', 'hatch', .8) + ink('M-37-93Q0-88 39-95', 3) + ink('M-37-93Q0-88 39-95', 1.3, C.wood) + ink('M-20-90Q-10-66-20-39M20-91Q30-66 20-40', .6)
    + solid('M-6-106-4-116H6L8-106Z', C.wood, 'plank') + path('M1-119q12-7 22 0t20-2l-7 6 7 6q-12 3-22 0t-20 2Z', C.red, 1)
    + path('M0-81L12-66 0-52-12-66Z', C.gold, 1.1) + path(oval(0, -66, 6), C.blueDark, 1) + flat('M0-72L2-67 6-66 2-65 0-60-2-65-6-66-2-67Z', C.goldLight)
    + castle(-56, -22, 24) + castle(36, -23, 24) + solid(hull, C.wood, 'plank', .9, 2.1) + tex('M-44-6Q-40 4-36 8H36Q46 4 52-6Q0 4-44-6Z', 'hatch', .9) + ink('M-52-11Q0 1 56-14', 2) + ink('M-52-18Q0-5 55-20M-41 0Q0 10 46-3', 1.4, C.goldLight) + range(6, k => path(oval(-32 + k * 13, -10 + Math.abs(k - 2.5) * .6, 3.6), k % 2 ? C.red : C.gold, 1) + ink(`M${-35.5 + k * 13}-10h7m-3.5-3.5v7`, .6)).join('');
}
export const fish = (f: string) => path('M-5-3Q-1-10 7-9L5-6 8-6 6-3M-1 4L4 8 5 4M10 0Q13-5 19-7L17-1 20 6Q14 5 10 1Z', f, .9)
  + ink('M0-4L3-7M2-4L5-7M12 0L17-4M13 1L17 4', .6)
  + path('M-13 0Q-7-8 2-5Q10-1 13-1V1C5 2-2 11-13 0Z', f, 1)
  + flat('M-12 0Q-4 4 7 2Q-4 9-12 0Z', C.cream, .8)
  + ink('M-5-5Q-1 0-5 4M-12 1L-10 1M0-4Q3-3 1-1M3-3Q6-2 4 0M6-2Q9-1 7 1M1-1Q4 0 2 2M4 0Q7 1 5 2', .6)
  + path(oval(-8, -1, 1.8), C.cream, .6) + flat(oval(-8.4, -1, .95), INK)
  + path('M-3 0Q-1-1 2 2L-2 3Z', C.ochre, .6);
export const splash = ink('M-22 2q5-7 10 0t10 0 10 0 10 0M-16 6q5-6 10 0t10 0 10 0', 1.2, C.cream) + ink('M-24 0q5-7 10 0t10 0 10 0 12 0', .8);

// ---- 天と図 ----
export const rays = (n: number, r0: number, r1: number) => range(n, k => { const t = k / n * Math.PI * 2, w = Math.PI / n * .8, at = (a: number, r: number) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  return k % 2 ? path(`M${at(t - w, r0)}Q${at(t - w * 1.8, (r0 + r1) / 2)} ${at(t, r1 * .94)}Q${at(t + w * .3, (r0 + r1) / 2)} ${at(t + w, r0)}Z`, C.red, .9) : path(`M${at(t - w, r0)}L${at(t, r1)}L${at(t + w, r0)}Z`, C.gold, .9) + ink(`M${at(t, r0)}L${at(t, r1 * .92)}`, .6); }).join('');
export const face = ink('M-15-8q6-5 11-1M4-9q6-4 11 1M-1-6Q-3 5-5 8Q-1 12 4 8M-9 17Q0 23 9 17M-7 17.5Q0 15 7 17.5', 1.5) + path('M-15-3q5-5 10 0q-5 4-10 0ZM5-3q5-5 10 0q-5 4-10 0Z', C.cream, 1) + path(oval(-10, -3, 1.5) + oval(10, -3, 1.5), INK, 0) + tex(oval(-14, 8, 5, 4) + oval(14, 8, 5, 4), 'hatch', .8);
export const sunFace = path(oval(0, 0, 33), C.gold, 1.6) + tex('M6-32A33 33 0 0 1 6 32Q30 0 6-32Z', 'hatch', .8) + ink(oval(0, 0, 29.5), .8) + put(0, 0, 1.2, face);
// 三日月。唇の下から月の先まで、あごの線を折り返さずひとつの弧でつなぐ
const brow = 'M18-46C-2-44-15-30-15-16';
const profile = 'C-15-13-17.7-12-16.8-9C-16-6-12.9-2.4-12.7-.5Q-12.5 1.3-16.9 1.4Q-18.2 3.3-16.7 5.4Q-16.1 6.4-18 7Q-16.6 9-19 10.5Q-20.7 11.3-20 13.4';
const lowerArc = 'C-12.5 36 8 46 30 38';
const crescent = brow + profile + lowerArc + 'A50 50 0 1 1 18-46Z';
const penumbra = 'M18-46A50 50 0 1 0 30 38C-11 51-44 26-42-6C-41-32-15-48 18-46Z';
export const moon = flat(crescent, '#f4e2b4')
  + flat(penumbra, '#a87b3d', .62) + tex(penumbra, 'hatch', .65)
  + ink('M-48-6Q-43-36-12-46M-48 1Q-48 19-33 31M-29 34Q-14 45 5 45', .85, '#fff1b4')
  + flat(brow + 'Q-19-21-16-26Q-6-44 18-46ZM-17-8Q-16.2-4-17-1L-13 .1ZM-20 13.4' + lowerArc + 'C8 50-16 37-20 13.4Z', '#fff6db')
  + ink(crescent, 1.55)
  // 半開きの目。小さな月でも視線がわかるよう、鼻側に瞳を寄せて白目を残す
  + flat('M-34-14Q-28-19.5-21-15Q-20-13.5-22-14Q-28-16.6-34-14ZM-33-10Q-27-9-21.5-11Q-23-9.5-23.8-5.5Q-28-5.7-33-10Z', INK)
  + flat('M-17.7 7Q-23 7.8-25.7 5.4Q-21 6.2-17.7 7ZM-16 1.3Q-18 .5-20.5 1.3Q-19-.9-17 .1Z', INK)
  + flat('M-29.5-8.8Q-26.4-8.6-24-9.5L-24.5-6.4Q-27-6.6-29.5-8.8Z', '#fff6db') + flat(oval(-24.9, -7.9, 1.05, 1.65), INK)
  + ink('M-41 6L-39 3M-41 10L-36 4M-40 13L-34 6M-38 15L-35 11M-30 18L-35 22M-27 21L-31 25M-25 24L-28 27M-23 27L-25 29', .7, INK, .58)
  + put(-26, -26, 1, path('M0-6L1-1 5 0 1 1 0 6-1 1-5 0-1-1Z', C.gold, .85) + flat(oval(-5, -4, .75) + oval(4, 4, .75), INK));
export const star = (r: number, n = 8) => path(range(n * 2, k => { const t = k / n * Math.PI, a = k % 2 ? r * .36 : k % 4 ? r * .72 : r; return `${k ? 'L' : 'M'}${(Math.sin(t) * a).toFixed(1)} ${(-Math.cos(t) * a).toFixed(1)}`; }).join('') + 'Z', C.gold, .7);
export const cloud = (w = 1) => { const d = [puff(-20 * w, 0, 17 * w, 11, 7), puff(20 * w, 1, 18 * w, 11, 7), puff(0, -7, 21 * w, 14, 8)]; return fuse(d, C.cream, 2) + ink(`M${-24 * w} 2q4-8 11-4q5 4 1 8q-5 1-5-4M${8 * w}-8q6-7 12-1q3 6-3 8q-5 0-4-5M${22 * w} 4q4-6 9-2M${-8 * w}-14q5-5 10-1`, 1) + tex(oval(4, 7, 34 * w, 5), 'hatch', .7); };
export const compass = (r: number) => path(oval(0, 0, r), C.cream, 1.4) + ink(oval(0, 0, r * .9) + oval(0, 0, r * .56), .8) + ink(range(48, k => { const t = k * Math.PI / 24; return `M${(Math.cos(t) * r * .9).toFixed(1)} ${(Math.sin(t) * r * .9).toFixed(1)}L${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`; }).join(''), .7)
  + range(16, k => { const t = (k < 8 ? k * 45 + 22.5 : (k - 8) * 45), long = k < 8 ? .54 : (k - 8) % 2 ? .78 : 1.08; return `<g transform="rotate(${t})">` + path(`M0 0L${-r * .11} ${-r * .2}L0 ${-r * long}Z`, k < 8 ? C.gold : C.red, .8) + path(`M0 0L${r * .11} ${-r * .2}L0 ${-r * long}Z`, C.cream, .8) + '</g>'; }).join('') + path(oval(0, 0, r * .1), C.gold, 1) + path(`M0 ${-r * 1.08}q-6-5-3-9q3 1 3-6q0 7 3 6q3 4-3 9Z`, C.blue, .8);
export function armillary(): string {
  const ring = (a: number, b: number, t: number, f = C.gold) => `<g transform="rotate(${t})">` + ink(oval(0, 0, a, b), 4.6) + ink(oval(0, 0, a, b), 2.6, f) + ink(range(30, k => { const s = k * Math.PI / 15; return `M${(Math.cos(s) * (a - 1.5)).toFixed(1)} ${(Math.sin(s) * (b - 1.5)).toFixed(1)}L${(Math.cos(s) * (a + 1.5)).toFixed(1)} ${(Math.sin(s) * (b + 1.5)).toFixed(1)}`; }).join(''), .5) + '</g>';
  return shadow(26) + path('M-22 0Q-20-7-6-9L-4-24H4L6-9Q20-7 22 0Z', C.wood, 1.2) + tex('M0 0-0-24H4L6-9Q20-7 22 0Z', 'hatch') + `<g transform="translate(0 -62)">` + ink('M-20 42 20-42', 2.4) + ring(40, 40, 0) + ring(40, 13, -26, C.red) + ring(14, 40, -26) + ring(37, 24, 30, C.blue) + path(oval(0, 0, 8), C.blue, 1.2) + tex(oval(2, 1, 6), 'hatch') + ink('M-6-2q4-3 7 0t5 1', .8, C.green) + '</g>';
}
export function wind(): string {
  return fuse([puff(-20, -8, 15, 13, 7), puff(-24, 10, 14, 12, 7), puff(-6, -20, 15, 11, 7)], C.cream, 2) + path('M-16-16Q0-26 14-14Q18-8 16-4L24 0 17 4Q22 7 17 10 16 20 2 21-14 20-18 8Z', C.flesh, 1.4) + ink('M4-9q5-4 9 0M14 5q5 0 4 3', 1.3) + path(oval(8, -5, 1.9), INK, 0) + tex(oval(0, 8, 9, 7), 'hatch', .9) + ink('M26 2Q44-6 60-2T96-6M27 5Q46 4 64 8T104 6M26 8Q42 14 58 18T90 20', 1.3, C.cream) + ink('M-17-18q8-6 14-2M-19-10q6-6 12-4M-20 0q4-5 10-5', 1);
}
export const banner = (name: string) => { const cjk = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7a3]/.test(name), size = Math.min(17, 106 / ([...name].length * (cjk ? 1.1 : .5))).toFixed(1); return path('M-58-4-74 2-64 9-74 17H-50V2ZM58-4 74 2 64 9 74 17H50V2Z', C.redDark, 1.2) + path('M-60-14Q-30-22 0-17T60-14V8Q30 0 0 5T-60 8Z', C.cream, 1.5) + ink('M-57-11Q-30-18.5 0-14T57-11M-57 5Q-30-2 0 2T57 5', .7, C.red)
  + `<text x="0" y="0" text-anchor="middle" style="font-family:var(--font),serif" font-size="${size}" font-weight="800"${cjk ? ' letter-spacing="2"' : ''} fill="${INK}">${name}</text>`; };
