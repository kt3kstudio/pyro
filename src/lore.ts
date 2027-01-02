// 地図を貫く物語の絵。旅人は火の鳥を追って海から天へ登り、鳥は天で燃えて卵になり、また海へ落ちる
import { C, INK, curve, flat, glow, ink, oval, path, put, range, rnd, seg, tex, tube, type P } from './ink.ts';

const FIRE = ['#8b1d33', '#d83724', '#ff701d', '#ffb831', '#fff09a'];
// 羽先には切り込みを入れ、片側だけ明るくする
const feather = (x: number, y: number, turn: number, len: number, w: number, f: string) => {
  const tip = w * .65;
  const d = `M0 0Q${w} ${-len * .27} ${w * .72} ${-len * .54}L${w * .38} ${-len * .49}Q${w} ${-len * .7} ${tip} ${-len}Q${-w * .4} ${-len * .74} ${-w * .52} ${-len * .42}L${-w * .2} ${-len * .5}Q${-w * .7} ${-len * .22} 0 0Z`;
  return put(x, y, 1, path(d, f, .95)
    + flat(d, 'url(#feather)', .55)
    + flat(`M0-2Q${-w * .5} ${-len * .43} ${tip * .84} ${-len * .91}Q0 ${-len * .43} 0-2Z`, FIRE[4], .92), false, turn);
};
const plume = (p: P[], f: string) => {
  const [x, y] = p[p.length - 1], [a, b] = p[p.length - 2];
  return path(tube(p, [3, 2.6, 1.8, 2], 22), f, 1)
    + ink('M' + p.map(point => point.join(' ')).join('L'), .85, FIRE[4], .78)
    + put(x, y, 1, path('M0 6Q-10 1-5-7L-4-4Q0-8 0-14Q10-1 4 4Z', 'url(#feather)', 1)
      + path(oval(0, -1, 3.2, 4), '#224768', .7) + flat(oval(-.7, -1, 1.6, 2.5), '#66efcf'), false, Math.atan2(x - a, b - y) * 180 / Math.PI);
};
export function firebird(): string {
  const wing = range(9, k => feather(6 + k * 3.6, -5 - k * 2.3, 122 - k * 12, 31 + k * 2.3, 10, FIRE[k % 2 ? 1 : 2])).join('')
    + path('M2-9Q17-28 40-26Q32-12 22-7Q10 2 1 1Z', FIRE[1], 1.2)
    + range(7, k => feather(4 + k * 3.7, -4 - k * 2, 116 - k * 13, 23, 7.5, FIRE[3])).join('')
    + ink('M5-6Q14-26 34-25', 3.6) + ink('M5-6Q14-26 34-25', 2, FIRE[4]);
  return glow(84, .9)
    + plume([[-2, 14], [-14, 34], [-10, 56], [-28, 74]], FIRE[1]) + plume([[2, 14], [12, 36], [6, 58], [20, 80]], FIRE[1]) + plume([[0, 14], [2, 40], [-10, 66], [-4, 96]], FIRE[2])
    + put(0, 0, 1, wing, true) + wing
    + path('M0 23C-11 6-14-4-6-19L0-28Q3-20 9-11Q14 2 0 23Z', 'url(#feather)', 1.6)
    + tex('M0 18Q-9 6-6-8H6Q9 6 0 18Z', 'scale', .74)
    + path('M-8-15L0-21 8-15 7-6 0 1-8-7Z', FIRE[3], 1.1) + path('M-4-10L0-15 4-10 0-4Z', '#246778', 1)
    + put(1, -28, 1.06, headRight(0, 0), false, -14)
    + range(6, () => { const x = rnd(-44, 44), y = rnd(34, 96); return path(`M${x} ${y}q3 4 0 8q-3-4 0-8Z`, FIRE[4], .6); }).join('');
}
// 背景に紛れないよう、輪郭を明るく縁取る
const rim = (art: string) => `<g stroke="${C.cream}" stroke-width="5">${art.replace(/<path[^>]*url\([^>]*>/g, '').replace(/ stroke="[^"]*" stroke-width="[^"]*"/g, '')}</g>` + art;
const headRight = (x: number, y: number) => put(x, y, 1,
  path('M-5-4Q-12-4-18-12Q-9-7-4-9Q-11-13-12-21Q-4-14 1-13L-1-22Q5-17 4-7', 'url(#feather)', 1)
  + path('M-7 6Q-9-8 1-10Q8-9 8-3L15 0 6 4Q3 10-2 9', FIRE[3], 1.3)
  + path('M7-4Q15-4 16 2L13 1 6 3Z', FIRE[4], 1)
  + flat('M-6-5Q0-2 6-5Q5 4 0 2Z', FIRE[0]) + path(oval(2, -2, 1.9), INK, .7)
  + flat(oval(2.6, -2.6, .76), '#fff') + ink('M-3 3L0 6 4 4', 1.4, FIRE[4]));
const plumes = (list: P[][]) => list.map((p, k) => plume(p, FIRE[k % 2 + 1])).join('');
// 低く滑るように飛ぶ
const glide = () => plumes([[[-14, 2], [-36, 10], [-56, 4], [-78, 14]], [[-14, 0], [-38, -2], [-58, -10], [-82, -4]], [[-14, 4], [-32, 18], [-52, 20], [-66, 32]]]) + range(7, k => feather(-6 + k * 2.4, -4, -64 + k * 13, 46 - Math.abs(k - 2) * 3, 7, FIRE[k % 2 ? 1 : 2])).join('')
  + path(tube([[-16, 2], [-2, 1], [12, -4], [20, -13], [25, -17]], [2, 8, 7, 4, 4], 24), FIRE[2], 1.6) + tex(tube([[-12, 3], [0, 3], [12, -2]], [2, 6, 5], 14), 'scale', .8) + range(5, k => feather(-2 + k * 2.6, -2, -58 + k * 15, 25, 6, FIRE[3])).join('') + headRight(28, -19);
// 枝で羽を休め、こちらを振り返る
const perch = () => ink('M-52 34Q-20 22 10 27T60 16M22 26Q34 36 50 38M-26 27Q-34 16-46 14', 7) + ink('M-52 34Q-20 22 10 27T60 16M22 26Q34 36 50 38M-26 27Q-34 16-46 14', 4.4, C.wood)
  + plumes([[[-6, 20], [-18, 42], [-12, 64], [-30, 84]], [[0, 22], [-2, 48], [8, 68], [0, 92]], [[-10, 18], [-30, 34], [-34, 54], [-50, 66]]]) + path('M-14 22Q-24 0-8-16 6-24 14-12 18 8 2 26-6 30-14 22Z', FIRE[2], 1.7) + tex('M4-16Q16-8 13 4 10 16 2 25-2 8 4-16Z', 'scale')
  + path('M-18 26Q-26 0-10-12 2-12 2 4-2 20-18 26Z', FIRE[1], 1.4) + ink('M-10-4Q-6 8-14 20M-4-4Q0 8-9 21M-15 2Q-12 12-17 21', 1.1, FIRE[4]) + path('M0-12Q-2-24 4-28L14-22Q14-14 10-8Z', FIRE[2], 1.4) + put(6, -28, 1, headRight(0, 0), true) + ink('M-2 26v5M5 25v5', 2);
// 屋根に降り立ち、翼を半ばたたむ
const land = () => plumes([[[-14, 6], [-32, 16], [-42, 36], [-62, 42]], [[-12, 8], [-24, 26], [-28, 46], [-44, 62]]]) + range(6, k => feather(-4 + k * 2, -6, -84 + k * 11, 42 - k * 2, 7, FIRE[k % 2 ? 1 : 2])).join('') + path(tube([[-16, 8], [-4, 4], [8, -6], [13, -18], [18, -24]], [3, 9, 8, 4.500, 4], 24), FIRE[2], 1.6) + tex(tube([[-10, 8], [0, 3], [8, -4]], [3, 7, 6], 14), 'scale', .8)
  + range(4, k => feather(0 + k * 2, -6, -78 + k * 16, 24, 6, FIRE[3])).join('') + headRight(20, -26) + ink('M-2 12v9m0 0l-4 2m4-2l4 2M5 9v11m0 0l-4 2m4-2l4 2', 1.8);
export const bird = [
  () => glow(84, .8) + rim(glide()) + ink('M-60 44q8-5 16 0t16 0 16 0 16 0M-40 52q8-5 16 0t16 0 16 0', 1.6, C.goldLight) + path('M-22 48Q0 42 26 48 0 56-22 48Z', FIRE[3], 0, 'opacity=".6"'),
  () => glow(84, .8) + rim(perch()), () => glow(90, .9) + rim(firebird()), () => glow(84, .9) + rim(land()), () => glow(96, 1) + rim(firebird()),
];
// 道ばたに落ちた、まだ光っている羽根
export const fallen = (turn: number) => {
  const a = turn * Math.PI / 180, x = -Math.sin(a) * 11, y = Math.cos(a) * 11;   // 羽根のまん中を原点に
  return glow(18, 1) + feather(x, y, turn, 22, 6, FIRE[2]) + feather(x, y, turn + 5, 13, 4, FIRE[4]);
};
const shell = glow(32, .7) + path('M0-15Q11-12 11 2 10 13 0 13-10 13-11 2-11-12 0-15Z', C.gold, 1.5) + flat(oval(-4, -9, 1.6, 3), '#fffce0') + tex('M2-14Q11-11 11 2 10 13 0 13 8 4 2-14Z', 'hatch') + path(oval(0, 6, 2.6), '#185873', .8) + ink('M-10-1l5 4 5-4 5 4 5-4M-8-7l4 3 4-3 4 3 4-3', 1.1, FIRE[0]);
export const egg = shell;

// 火の鳥のひな。右上にはごはんの印が来る。大きな目と開いたくちばしをそこへ向ける
const tuft = 'M-7-10Q-13-13-13-17Q-10-15-7-15Q-10-18-8-21Q-6-17-2-17Q-1-17-2-20Q2-19 2-13Z';
const fluff = 'M-11-4Q-9-5-9-8Q-8-14.5-1-14.5Q4.5-14.5 8.8-6.6Q11-4 9-2C11 4 6 8-1 8Q-10 8-12 0Z';
const tail = 'M-10 2Q-17 1-18-5L-15.5-4Q-18-8-16-11Q-15-8-10-7L-8-2Z';
const bill = 'M8-6Q10-9 15-7.7L11-5L14.5-3.8Q11.5-.4 9-2Z';
const toes = 'M-5.5 6V10Q-8 10-8 12L-5.6 11.6Q-4.5 13-3.5 11.8L-1.3 12Q-1.3 10-4 10L-3.6 6ZM3 6V10Q.8 10 .8 12L3.1 11.6Q4 13 5 11.8L7.6 12Q7.5 10 4.5 10L4.5 6Z';
const nestling = ink(tuft + fluff + tail + bill, 2.1, '#ffefac')
  + path(tail, 'url(#feather)', 1.1) + flat('M-16-8Q-14-6-10-5L-10-2Q-14-4-16-8ZM-16.5-3L-11-1Q-14-.5-16.5-3Z', FIRE[4])
  + path(tuft, 'url(#silk)', 1.15) + flat('M-10-15Q-6-13-4-14L-6-18Q-3-15 0-16L0-12-6-12Z', FIRE[3])
  + path(fluff, FIRE[3], 1.3)
  + flat('M-10-3Q-5 3 2 4Q7 4 8.8 0Q8 7 0 7.3Q-10 7-11-1Z', FIRE[2])
  + flat('M-7.8-8Q-6-14 0-13.7Q3-13.5 5-11Q1-13-2-10L-2.5-11Q-6-10-7.8-8Z', FIRE[4])
  + flat('M-3-6Q-1-5.6 .5-8Q3-12 7-8Q9-6 9-4L7-1Q10 4 2 6Q-2 6-4 2L-1 2Q-3 1-4-2L-1-1Q-3-3-3-6Z', '#fff2b2')
  + flat(oval(-.5, -3.6, 1.85, 1.18), '#ff8541') + ink('M-1.4-3.5l.45-.65m.75.8.45-.65', .45, FIRE[4])
  + flat(oval(3.4, -7.3, 2.5, 2.7), INK) + flat('M1.8-6.5Q3-5 5.2-6.6Q4-4 1.8-6.5Z', '#b96021')
  + flat(oval(4.1, -8.5, .85) + oval(2.3, -7.2, .35), '#fff')
  + path(bill, FIRE[2], 1.05) + flat('M7.8-5.5L14-7.45 11-5 14-3.8Q10-3.3 7.8-5.5Z', INK)
  + flat('M9.2-5Q10.4-5.5 11.5-4.2Q10-4.2 9.2-5Z', '#f66949')
  + flat('M9-6Q10-8 13.6-7.5Z', FIRE[4]);

// 立っているときは親鳥と同じ胸の印。かえったばかりのときは羽を殻の手前に出す
const bib = flat('M-.5 .3Q2 1.4 5-.5L4.5 .8 7-.3Q6 2 3 3.2L2 2.5 1 3Q-.4 2-.5.3Z', FIRE[3])
  + path('M1 1.2L2.8 .1 4.4 1.4 2.6 3Z', '#24707d', .48) + flat('M1.6 1.2L2.8 .5 2.5 1.6Z', '#77f2d8');
const wing = path('M-2-1Q-4-5-9-2Q-11-1-14-1Q-13 1-10 1.5L-12 2Q-10 4-7 3.7L-7.6 4.8Q-3 5.3-2 2Q-1 1-2-1Z', 'url(#feather)', 1.05)
  + flat('M-11-.25Q-6-4-3.5-.5Q-6-2-8 .2L-6 .8Q-9 1-11-.25ZM-9 2Q-6 2.4-4 1Q-5 3.6-9 2Z', FIRE[4]);
export const chick = glow(29, .8) + path(toes, FIRE[2], 1) + nestling + bib + wing;

// 浜でかえったところ。元の卵と同じ金の殻に、朱の山形と青い石を残す
const cracked = 'M-12 1L-9 4-6 .5-2 4.5 2 1 6 4 9-.5 12 2Q11 12 0 13Q-11 12-12 1Z';
export const hatching = glow(30) + nestling
  + path(cracked, 'url(#leaf-gold)', 1.2)
  + tex('M-11 3Q-9 8-3 11L-.5 12.3Q-9 11.5-11 3Z', 'hatch', .75)
  + ink('M-10.8 5L-8 7.5-5 5-1 8 3 5 6.5 7.5 10.9 4', .9, FIRE[0])
  + path(oval(1.4, 8.8, 2.2, 2.45), '#185873', .8) + flat(oval(2, 8, .75), '#a1fff5')
  + ink('M6.2 9.6L8.4 7.8', .9, '#fff9d5') + wing;
export const shellPiece = path('M-10 0L-7-7-3-3 1-9 5-3 9-6Q11 2 0 4-9 4-10 0Z', 'url(#leaf-gold)', 1.3)
  + ink('M-7-1L-3 1 1-2 5 0 8-2', 1.1, FIRE[0]) + flat(oval(1, -5, .8, 1.2), '#fff9d5');

export const ripples = ink([22, 31, 41].map(r => oval(0, 0, r, r * .72)).join(''), 1.1, C.goldLight, .7);

// 6つの印。各世界の5問目あたりの見どころに1つずつ隠れていて、最後の世界でそろう。水・土・風・水銀・火・金
const SIGN = ['M-6-4H6L0 6Z', 'M-6-4H6L0 6ZM-6 2H6', 'M-6 5H6L0-5ZM-6-1H6', 'M-3.500 0a3.500 3.500 0 1 1 7 0a3.500 3.500 0 1 1-7 0M0 3.500V8M-2.600 5.800H2.600M-4-7Q0-1 4-7', 'M-6 5H6L0-5Z', 'M-5 0a5 5 0 1 1 10 0a5 5 0 1 1-10 0M-.5 0h1'];
export const sigil = (k: number) => glow(24, .9) + ink(range(12, i => { const a = i * Math.PI / 6 + .26, c = Math.cos(a), q = Math.sin(a), e = i % 2 ? 19 : 16; return `M${(c * 13.500).toFixed(1)} ${(q * 13.500).toFixed(1)}L${(c * e).toFixed(1)} ${(q * e).toFixed(1)}`; }).join(''), 1.4, C.goldLight) + path(oval(0, 0, 11), C.gold, 1.5) + ink(oval(0, 0, 9), .7) + ink(SIGN[k], 1.7);
// 石に彫り込んだ印
export const carved = (k: number) => put(0, 0, 1.24, path(oval(0, 0, 12.500), C.stone, 1.4) + tex(oval(0, 0, 12.500), 'cross', .5)) + sigil(k);
// 畑や屋根に落ちる、飛ぶ鳥の影
export const shade = `<g transform="scale(1 .55)" opacity=".34">${firebird().replace(/<path[^>]*url\([^>]*>/g, '').replace(/fill="[^"]*"/g, 'fill="#2b2018"').replace(/stroke="[^"]*"/g, 'stroke="#2b2018"')}</g>`;
// 遊ぶ画面と同じ変成陣の六芒星。中央で火の鳥が燃える
export function finale(r: number): string {
  const at = (k: number, q = r): P => [Math.sin(k * Math.PI / 3) * q, -Math.cos(k * Math.PI / 3) * q], tri = (o: number) => seg([at(o), at(o + 2), at(o + 4)], true, 0);
  const d = oval(0, 0, r) + oval(0, 0, r * 1.12) + tri(0) + tri(1) + oval(0, 0, r * .5);
  const flames = path(`M0 ${r * .42}Q${-r * .5} ${r * .3} ${-r * .34} ${-r * .06}Q${-r * .2} ${r * .04} ${-r * .2} ${-r * .3}Q0 ${-r * .16} 0 ${-r * .56}Q${r * .2} ${-r * .2} ${r * .2} ${-r * .34}Q${r * .24} 0 ${r * .38} ${-r * .1}Q${r * .5} ${r * .3} 0 ${r * .42}Z`, FIRE[1], 1.4) + path(`M0 ${r * .38}Q${-r * .3} ${r * .28} ${-r * .2} 0Q${-r * .06} 0 0 ${-r * .3}Q${r * .08} 0 ${r * .2} ${-r * .02}Q${r * .3} ${r * .28} 0 ${r * .38}Z`, FIRE[3], 1);
  return glow(r * 1.6, .7) + flat(oval(0, 0, r * 1.12), '#141d3c', .75) + ink(d, 3.6) + ink(d, 1.8, C.goldLight) + flames + put(0, r * .02, r / 150, firebird()) + range(6, k => put(...at(k), .8, sigil(k))).join('');
}
// 麦畑に倒れた跡として現れる六芒星
export const cropMark = (r: number) => { const at = (k: number): P => [Math.sin(k * Math.PI / 3) * r, -Math.cos(k * Math.PI / 3) * r * .46], tri = (o: number) => seg([at(o), at(o + 2), at(o + 4)], true, 0), d = oval(0, 0, r * 1.14, r * .53) + tri(0) + tri(1); return ink(d, 5, '#7b6a2e') + ink(d, 3, '#f0dc9c') + ink(d, .7, INK, .6); };
// 錬金炉。山の頂で赤く燃え、煙が星になる
export const athanor = path(seg([[-16, 0], [-14, -26], [14, -26], [16, 0]]), C.stone, 1.6) + tex(seg([[-16, 0], [-14, -26], [14, -26], [16, 0]]), 'brick') + tex(seg([[3, 0], [3, -26], [14, -26], [16, 0]]), 'hatch') + path('M-14-26Q-13-42 0-44 13-42 14-26Z', C.redDark, 1.5) + tex('M-14-26Q-13-42 0-44 13-42 14-26Z', 'brick') + path('M-4-43V-52H4V-43Z', C.stoneDark, 1.2)
  + glow(30, 1, 0, -8) + path('M-8 0V-10Q0-20 8-10V0Z', FIRE[0], 1.3) + path('M-5 0Q-6-8-2-7 0-15 2-8 6-9 5 0Z', FIRE[3], .8) + path(oval(0, -33, 4), FIRE[4], 1)
  + ink(curve([[0, -53], [-8, -64], [8, -74], [-6, -86], [10, -98]]), 5, INK, .5) + ink(curve([[0, -53], [-8, -64], [8, -74], [-6, -86], [10, -98]]), 3, C.cream, .9);
export const bell = ink('M0 0V5', 3) + path('M-4 5Q-7 8-8 18-9 24-13 27H13Q9 24 8 18 7 8 4 5 0 3-4 5Z', C.gold, 1.6) + tex('M2 4Q7 8 8 18 9 24 13 27H4Q6 14 2 4Z', 'hatch') + ink('M-10 23H10M-7 13H7', .9) + path(oval(0, 29, 3), C.woodDark, 1);
// 羽ばたける火の鳥。奥の翼、体、手前の翼の順に重ねる
const side = (d: number, n = 1) => range(8, k => feather(-7 + k * 2.4, -3, -70 + k * 11 + d, (61 - Math.abs(k - 4) * 3) * n, 9, FIRE[k % 2 ? 1 : 2])).join('') + range(6, k => feather(-3 + k * 2.6, -2, -64 + k * 13 + d, 31 * n, 7, FIRE[3])).join('');
const edge = (a: string) => `<g stroke="${C.cream}" stroke-width="5">${a.replace(/<path[^>]*url\([^>]*>/g, '').replace(/ stroke="[^"]*" stroke-width="[^"]*"/g, '')}</g>`;
export const flyer = () => {
  const tail = plumes([[[-14, 2], [-36, 10], [-56, 4], [-78, 14]], [[-14, 0], [-38, -2], [-58, -10], [-82, -4]], [[-14, 4], [-32, 18], [-52, 20], [-66, 32]]]);
  const trunk = path(tube([[-16, 2], [-2, 1], [12, -4], [20, -13], [25, -17]], [2, 9, 8, 4.5, 4], 24), FIRE[2], 1.6) + tex(tube([[-12, 3], [0, 3], [12, -2]], [2, 6, 5], 14), 'scale', .8) + headRight(28, -19);
  const far = side(14, 1.12), near = side(-6);
  return glow(84, .8) + `<g class="flap far">${edge(far)}${far}</g>` + edge(tail + trunk) + tail + trunk + `<g class="flap">${edge(near)}${near}</g>`;
};
