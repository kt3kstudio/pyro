// 合成ルール・ステージ生成・ヒント探索。画面には依存しない。
// マスの値: 0 = 空き、1〜27 = 族(0:丸 1:六角 2:八角) * 9 + 数字(1〜9)、28〜36 = 水銀の1〜9、40 = 岩、42 = ひな。蔦のからんだ元素は、元の値 + 64
export type Move = [from: number, to: number];              // to が FEED なら、合成ではなく竜に食べさせる
export const FEED = -1;
export interface Stage {
  w: number;        // 横のマス数
  cells: number[];
  goal: number;     // 0 = 全部消す、それ以外 = その元素1つだけ残す
  feed?: number[];  // 竜の注文。この順に作って食べさせれば、何が残っていてもよい
  top?: number;     // 賢者の解。この盤面から作れる、一番大きい数字。これを1つだけ残せば、形は問わない
  brood?: number[]; // ひなのごはん。この順にひなの隣で作ると、ひなが食べる。全部食べさせて、何も残さない
  caught?: number;  // 天球の終わりだけにある、もう1つの結末。この元素を残すと、鳥をつかまえたことになる
  tip?: 'tip1' | 'tip2' | 'tip3' | 'tip4' | 'tip5' | 'tip6' | 'tip7' | 'tip8' | 'tip9' | 'choose';     // 添える説明。文は locales にある
}

export const ROCK = 40;                                    // 動かず、落ちず、合成もできない
export const CHICK = 42;                                   // ひな。落ちはするが、動かせず、合成もできない
export const VINE = 64;                                    // 蔦。落ちはするが、合成はできない。隣で合成すると、ほどける
export const QUICK = 3;                                    // 水銀の族。相手と同じ形になって、足し算になる
export const tied = (v: number) => v > VINE;
export const bare = (v: number) => tied(v) ? v - VINE : v;
export const fam = (v: number) => Math.floor((bare(v) - 1) / 9);
export const num = (v: number) => (bare(v) - 1) % 9 + 1;
export const el = (f: number, n: number) => f * 9 + n;
export const count = (cells: number[]) => cells.reduce((n, v) => n + (v && v !== ROCK && v !== CHICK ? 1 : 0), 0);   // 残っている元素の数

// 合成結果。0 = 対消滅、-1 = 合成できない（10以上）
export function merge(a: number, b: number): number {
  const x = num(a), y = num(b);
  let f = fam(a), g = fam(b);
  if (f === QUICK) f = g; else if (g === QUICK) g = f;
  if (f === g) return x + y > 9 ? -1 : el(f, x + y);
  return x === y ? 0 : el(3 - f - g, Math.abs(x - y));
}

// 落下後に各マスへ来る元のマス番号（-1 = 空き）
export function fallMap(cells: number[], w: number): number[] {
  const h = cells.length / w, from: number[] = Array(cells.length).fill(-1);
  for (let c = 0; c < w; c++) {
    let k = h - 1;
    for (let r = h - 1; r >= 0; r--) {
      if (cells[r * w + c] === ROCK) k = r;                // 岩の上に積もる
      if (cells[r * w + c]) from[k-- * w + c] = r * w + c;
    }
  }
  return from;
}

const free = (v: number) => v > 0 && v < ROCK;
export const adjacent = (i: number, j: number, w: number) =>
  Math.abs(i % w - j % w) + Math.abs(Math.floor(i / w) - Math.floor(j / w)) === 1;

// i を j に重ね、j の隣の蔦をほどく。まだ落とさない
export function mix(cells: number[], i: number, j: number, w: number): number[] {
  const r = merge(cells[i], cells[j]);
  return cells.map((v, k) => k === i ? 0 : k === j ? r : tied(v) && adjacent(k, j, w) ? bare(v) : v);
}
// i を j に重ね、浮いた元素を落とす。できなければ null
export function play(cells: number[], i: number, j: number, w: number): number[] | null {
  if (j === FEED) {
    if (!free(cells[i])) return null;
    const t = cells.map((v, k) => k === i ? 0 : v);
    return fallMap(t, w).map(k => k < 0 ? 0 : t[k]);
  }
  if (!free(cells[i]) || !free(cells[j]) || !adjacent(i, j, w)) return null;
  if (merge(cells[i], cells[j]) < 0) return null;
  const t = mix(cells, i, j, w);
  return fallMap(t, w).map(k => k < 0 ? 0 : t[k]);
}

export function moves(cells: number[], w: number): Move[] {
  const out: Move[] = [];
  for (let i = 0; i < cells.length; i++) for (const d of [-w, -1, 1, w]) {
    const j = i + d;
    if (free(cells[i]) && free(cells[j]) && adjacent(i, j, w) && merge(cells[i], cells[j]) >= 0) out.push([i, j]);
  }
  return out;
}

// goal: 0 = 全部消す、それ以外 = その元素1つだけ残す、top = 形は問わず、その数字を1つだけ残す
export type Aim = number | { top: number } | { feed: number[]; w?: number };
// 竜の問題では、注文のうち、まだ食べさせていない分が目標になる
export const aimOf = ({ goal, feed, brood, w }: Stage, fed = 0): Aim => brood ? { feed: brood.slice(fed), w } : feed ? { feed: feed.slice(fed) } : goal;
// ひなの隣にある、ほしがっている元素の位置。なければ -1
export const bite = (cells: number[], w: number, want: number | undefined) => { const c = cells.indexOf(CHICK); return want ? cells.findIndex((v, i) => v === want && adjacent(i, c, w)) : -1; };
export function isClear(cells: number[], goal: Aim): boolean {
  if (typeof goal === 'object') return 'feed' in goal ? !goal.feed.length && (!goal.w || !count(cells)) : count(cells) === 1 && cells.some(v => free(v) && num(v) === goal.top);
  return goal ? count(cells) === 1 && cells.includes(goal) : count(cells) === 0;
}

// 結末ごとの易しさ。残り3個まででたらめに動かし、そこから先は読み切れる人が、その結末に着ける確率
const SIGHT = 3;
export function ease(start: number[], w: number): Map<number, number> {
  const n = count(start), fin = new Map<number, number>(), seen = new Map<string, Set<number>>();
  // この盤面から着ける結末
  const ends = (s: number[]): Set<number> => {
    const key = String.fromCharCode(...s), k = count(s);
    if (k <= 1) return new Set(k ? s.filter(free) : [0]);    // 蔦がからんだまま残ったら、行き止まり
    let out = seen.get(key);
    if (!out) { out = new Set(moves(s, w).flatMap(([i, j]) => [...ends(play(s, i, j, w)!)])); seen.set(key, out); }
    return out;
  };
  const levels = Array.from({ length: n + 1 }, () => new Map<string, number>());
  levels[n].set(String.fromCharCode(...start), 1);
  for (let k = n; k >= 0; k--) {
    for (const [key, p] of levels[k]) {
      const s = Array.from(key, c => c.charCodeAt(0));
      if (k <= SIGHT) { for (const g of ends(s)) fin.set(g, (fin.get(g) || 0) + p); continue; }
      const ms = moves(s, w);
      for (const [i, j] of ms) {
        const t = play(s, i, j, w)!, q = String.fromCharCode(...t), level = levels[count(t)];
        level.set(q, (level.get(q) || 0) + p / ms.length);
      }
    }
    levels[k].clear();
  }
  return fin;
}

// 今の盤面からクリアまでの手順。なければ null
export function solve(start: number[], w: number, goal: Aim): Move[] | null {
  const dead = new Set<string>(), chick = typeof goal === 'object' && 'feed' in goal && !!goal.w, feed = typeof goal === 'object' && 'feed' in goal ? goal.feed : null;
  const go = (s: number[], fed: number): Move[] | null => {
    if (feed ? fed === feed.length && (!chick || !count(s)) : isClear(s, goal)) return [];
    if (chick && count(s) < feed!.length - fed) return null;
    const key = fed + ':' + s.join();
    if (dead.has(key)) return null;
    const near = chick ? bite(s, w, feed![fed]) : -1;      // ひなは、隣にあればすぐに食べる
    const meals: Move[] = chick ? near < 0 ? [] : [[near, FEED]] : feed ? s.flatMap((v, i): Move[] => v === feed[fed] ? [[i, FEED]] : []) : [];
    for (const [i, j] of chick && meals.length ? meals : [...meals, ...moves(s, w)]) {
      const rest = go(play(s, i, j, w)!, fed + (j === FEED ? 1 : 0));
      if (rest) return [[i, j], ...rest];
    }
    dead.add(key);
    return null;
  };
  return go(start, 0);
}

function rng(seed: number): () => number {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const FIXED: Stage[] = [
  { w: 2, cells: [el(0, 3), el(0, 2)], goal: el(0, 5), tip: 'tip1' },
  { w: 2, cells: [el(0, 5), el(1, 2)], goal: el(2, 3), tip: 'tip2' },
  { w: 3, cells: [el(0, 1), el(0, 2), el(1, 3)], goal: 0, tip: 'tip3' },
  { w: 3, cells: [el(0, 3), el(0, 2), el(1, 1)], goal: el(2, 4), tip: 'tip4' },
];

// 1周は、10問ずつの世界が6つ
export const LEG = 10, LAP = LEG * 6;
// 賢者の解があるのは、都から先。鳥を放すかどうかを選ぶ問題と、ひなの問題にはない
export const deep = (n: number) => n > LEG * 3 && n !== LAP && !lair(n) && !raising(n);
// 鳥が卵にかえった次の周は、ひなを育てる旅。その次の周は、育った鳥をまた追う。1周おきにくり返す
export const raising = (n: number) => Math.floor((n - 1) / LAP) % 2 === 1 && !lair(n);
// 竜の峰の終わりは、竜との対決
export const lair = (n: number) => n % LAP === LEG * 5;
// n 問目の作り。易しさは周の終わりへ向けて下がり、世界の頭でひと息つき、終わりに山場が来る。2周目からは、難しめの範囲で同じ波を繰り返す
interface Recipe { w: number; h: number; n: number; rocks: number; vines: number; quick: number; ease: number }
const WAVE = [1.7, 1.1, 1, .9, .8, 1.5, 1, .85, .75, .6];
export function recipe(n: number, rand: () => number): Recipe {
  const at = (n - 1) % LAP, k = at % LEG, first = n <= LAP, t = at / (LAP - 1);
  const mean = first ? .62 * (.075 / .62) ** t : .2 * (.07 / .2) ** t;
  const size = first ? 4 + 3.6 * t : 6.2 + 1.8 * t;        // 元素の数。端数は、その割合で1つ多くする
  const world = Math.floor(at / LEG), more = first ? 1 : 2;   // 仕掛けは世界ごとに1つ。どちらも、2問目で初めて出る
  const vines = world === 1 && [1, 3, 4, 6, 7, 9].includes(k) ? more : 0, quick = world === 3 && [1, 2, 4, 6, 8, 9].includes(k) ? more : 0;
  const rocks = at < LEG && k % 2 && k > 4 || !first && at < LEG && k % 3 === 0 ? 1 : 0;   // 海には、ときどき岩がある
  const count = Math.max(4, Math.min(9, Math.floor(size + rand()) - (WAVE[k] > 1.2 ? 1 : 0)));
  const [w, h] = count + rocks <= 4 ? [2, 2] : count + rocks <= 6 ? [3, 2] : [3, 3];
  return { w, h, n: count, rocks, vines, quick, ease: Math.min(.85, mean * WAVE[k]) };
}

// 保存に使う名前。前からの記録を引き継ぐため、問題の作りを変えても、この割り振りは変えない
export function locate(n: number): { course: string; no: number } {
  if (n <= 10) return { course: 'basic', no: n };
  if (n <= 30) return { course: 'easy', no: n - 10 };
  if (n <= 60) return { course: 'normal', no: n - 30 };
  const k = n - 61, round = Math.floor(k / 6), r = k % 6;
  if (r === 2) return { course: 'easy', no: 21 + round };
  if (r === 5) return { course: 'normal', no: 31 + round };
  return { course: 'hard', no: round * 4 + (r < 2 ? r : r - 1) + 1 };
}

function board(rand: () => number, { w, h, n, rocks, vines, quick }: Recipe): number[] {
  const cells: number[] = Array(w * h).fill(0);
  for (let k = 0; k < rocks; k++) cells[w + Math.floor(rand() * w * (h - 1))] = ROCK;
  for (let k = 0; k < n;) {
    const c = Math.floor(rand() * w);
    let r = h - 1;
    while (r >= 0 && cells[r * w + c]) r--;                // 岩の下も、岩の上も、下から詰める
    if (r < 0) continue;
    cells[r * w + c] = el(Math.floor(rand() * 3), 1 + Math.floor(rand() * 5));
    k++;
  }
  const pickOne = () => { const at = cells.flatMap((v, i) => v < ROCK && v && fam(v) < QUICK ? [i] : []); return at[Math.floor(rand() * at.length)]; };
  for (let k = 0; k < quick; k++) { const i = pickOne(); cells[i] = el(QUICK, num(cells[i])); }
  for (let k = 0; k < vines; k++) cells[pickOne()] += VINE;
  return cells;
}

// 竜との対決。でたらめに動かしながら注文を拾うので、必ず応えられる。注文がたまたま揃う率で、難しさをそろえる
function feast(n: number, rand: () => number): Stage {
  const w = 4, h = 3, some = <T>(list: T[]) => list[Math.floor(rand() * list.length)];
  let best: Stage | null = null, gap = Infinity;
  for (let t = 0; t < 120 && gap > .12; t++) {
    const cells = board(rand, { w, h, n: n > LAP ? 10 : 9, rocks: 0, vines: 0, quick: 0, ease: 0 }), feed: number[] = [];
    let now = cells;
    for (let k = 0; k < 3; k++) {
      let made = 0;
      for (let q = 1 + Math.floor(rand() * 2); q > 0; q--) {
        const ms = moves(now, w);
        if (!ms.length) break;
        const [i, j] = some(ms);
        made = merge(now[i], now[j]); now = play(now, i, j, w)!;
      }
      if (!made || num(made) < 2) break;
      feed.push(made); now = play(now, now.indexOf(made), FEED, w)!;
    }
    if (new Set(feed).size < 3 || cells.includes(feed[0])) continue;   // 1つ目は、作らないと出せない
    let hits = 0;
    const RUNS = 300;
    for (let r = 0; r < RUNS; r++) for (let s = cells, fed = 0; ;) {
      const i = s.indexOf(feed[fed]), ms = i < 0 ? moves(s, w) : [];
      if (i >= 0) { if (++fed === 3) { hits++; break; } s = play(s, i, FEED, w)!; } else if (ms.length) s = play(s, ...some(ms), w)!; else break;
    }
    const miss = Math.abs(Math.log10((hits + .3) / RUNS / (n > LAP ? .012 : .022)));
    if (miss < gap) { gap = miss; best = { w, cells, goal: 0, feed, tip: 'tip8' }; }
  }
  return best!;
}

// ひなを育てる問題。ごはんを全部食べさせて、盤面を空にする。難しさは、人に近い遊び手が解ける割合でそろえる。
// 遊び手は、明らかに足りなくなる手を避け、残り3個からは読み切る。すぐ食べさせたがる人と、そうでない人の、よく解けるほうで測る
function nursery(n: number, rand: () => number): Stage {
  const at = (n - 1) % LAP, k = at % LEG, world = Math.floor(at / LEG), t = at / (LAP - 1), some = <T>(list: T[]) => list[Math.floor(rand() * list.length)];
  const easy = at < 3, want = easy ? .9 : Math.min(.85, .42 * (.09 / .42) ** t * WAVE[k]);   // 世界の中の波は、ほかの周と同じ
  const { rocks, vines, quick } = at < 10 && k < 3 ? { rocks: 0, vines: 0, quick: 0 } : recipe(n, rand);
  const size = easy ? at + 3 : Math.min(8 - rocks, Math.floor(5 + 3 * t + rand() * .9) + (world > 3 ? 1 : 0)), w = at < 1 ? 2 : world === 4 ? 4 : 3, h = 3;
  const meals = at < 2 ? 1 : world === 2 || world === 5 && k % 2 || size > 7 && k % 3 === 0 ? 3 : 2;      // 麦の村は、いつも3つ
  const sly = at >= 4 && (k > 5 || world > 2);             // すぐ食べさせると行き詰まる罠を、必ず仕込む
  type Now = { s: number[]; f: number };
  let best: Stage | null = null, gap = Infinity, found = 0;
  for (let t = 0; t < 8000 && !(gap < .12 || best && found >= 50); t++) {
    const cells = board(rand, { w, h, n: size + 1, rocks, vines, quick, ease: 0 });
    if (cells.some((v, i) => v === ROCK && !cells[i - w])) continue;
    cells[some(cells.flatMap((v, i) => free(v) && fam(v) < QUICK ? [i] : []))] = CHICK;
    // でたらめに動かし、ひなの隣に来たものを食べさせて、ごはんにする。ちょうど何も残らなければ使える
    const brood: number[] = [];
    for (let s = cells; ;) {
      const c = s.indexOf(CHICK), near = s.flatMap((v, i) => free(v) && fam(v) < QUICK && num(v) > 1 && adjacent(i, c, w) ? [i] : []), left = count(s);
      if (s !== cells && near.length && brood.length < meals && (left === 1 || rand() < .5)) { const i = some(near); brood.push(s[i]); s = play(s, i, FEED, w)!; continue; }
      const ms = moves(s, w);
      if (!ms.length) { if (left) brood.length = 0; break; }
      s = play(s, ...some(ms), w)!;
    }
    if (brood.length < meals || new Set(brood).size < meals || cells.includes(brood[0])) continue;
    const eat = ({ s, f }: Now): Now => { for (let i; (i = bite(s, w, brood[f])) >= 0; f++) s = play(s, i, FEED, w)!; return { s, f }; };
    const memo = new Map<string, boolean>(), can = ({ s, f }: Now) => { const key = f + String.fromCharCode(...s); let r = memo.get(key); if (r === undefined) memo.set(key, r = !!solve(s, w, { feed: brood.slice(f), w })); return r; };
    const start = { s: cells, f: 0 };
    if (!can(start)) continue;
    const next = ({ s, f }: Now) => moves(s, w).map(([i, j]) => eat({ s: play(s, i, j, w)!, f })).filter(x => count(x.s) >= meals - x.f);
    if (sly) {
      let trap = false;
      for (let r = 0; r < 25 && !trap; r++) for (let x: Now = start; can(x);) { const a = next(x); if (!a.length) break; if (a.some(y => y.f > x.f && !can(y))) { trap = true; break; } x = some(a); }
      if (!trap) continue;
    }
    const run = (greedy: boolean) => {
      let x: Now = start;
      while (count(x.s) > SIGHT) {
        let a = next(x);
        if (greedy) { const g = a.filter(y => y.f > x.f), g2 = g.length ? g : a.filter(y => next(y).some(z => z.f > x.f)); if (g2.length) a = g2; }
        if (!a.length) return 0;
        x = some(a);
      }
      return +can(x);
    };
    let eager = 0, calm = 0;
    for (let r = 0; r < 50; r++) { eager += run(true); calm += run(false); }
    found++;
    const miss = Math.abs(Math.log10((Math.max(eager, calm) / 50 + .005) / want));
    if (miss < gap) { gap = miss; best = { w, cells, goal: 0, brood }; }
  }
  if (easy) best!.tip = 'tip9';
  return best!;
}

// 同じ番号からは必ず同じ問題ができ、必ず解ける
export function stage(n: number): Stage {
  if (n <= FIXED.length) return FIXED[n - 1];
  const rand = rng(n * 7919 + 17);
  if (lair(n)) return feast(n, rand);
  if (raising(n)) return nursery(n, rand);
  const plan = recipe(n, rand), { w } = plan, last = n === LAP;
  const vanish = last || rand() < .3;                      // 「全部消す」は、3問に1問ほど
  const miss = (p: number) => Math.abs(Math.log10(p / plan.ease));
  let best: Stage | null = null, gap = Infinity;
  for (let t = 0; t < 400 && !(gap < .1 || best && t >= (vanish ? 40 : 16)); t++) {
    const cells = board(rand, plan);
    if (cells.some((v, i) => v === ROCK && !cells[i - w])) continue;   // 岩には必ず元素が載っていて、遊びに関わる
    const ends = ease(cells, w);
    if (deep(n) && ![...ends.keys()].some(v => v)) continue;   // 必ず何も残らない盤面には、賢者の解がない
    if (last) {                                            // 鳥をつかまえるほうが、放すよりも易しい
      const free = ends.get(0), [take, p] = [...ends].filter(([g]) => g).sort((a, b) => b[1] - a[1])[0] ?? [0, 0];
      if (free && p > free * 1.3 && miss(free) < gap) { gap = miss(free); best = { w, cells, goal: 0, caught: take, tip: 'choose' }; }
    } else for (const [goal, p] of ends) if (fam(goal) < QUICK && vanish === !goal && miss(p) < gap) { gap = miss(p); best = { w, cells, goal }; if (deep(n)) best.top = Math.max(...[...ends.keys()].map(v => v && num(v))); }
  }
  if (n === 6) best!.tip = 'tip5';                         // 岩がはじめて出る問題
  if (n === LEG + 2) best!.tip = 'tip6';                   // 蔦が、はじめて出る問題
  if (n === LEG * 3 + 2) best!.tip = 'tip7';               // 水銀が、はじめて出る問題
  return best!;
}
