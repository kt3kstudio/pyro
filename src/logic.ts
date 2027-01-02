// 合成ルール・ステージ生成・ヒント探索。画面には依存しない。
// マスの値: 0 = 空き、1〜27 = 族(0:丸 1:六角 2:八角) * 9 + 数字(1〜9)、28〜36 = 水銀の1〜9、40 = 岩。蔦のからんだ元素は、元の値 + 64
export type Move = [from: number, to: number];              // to が FEED なら、合成ではなく竜に食べさせる
export const FEED = -1;
export interface Stage {
  w: number;        // 横のマス数
  cells: number[];
  goal: number;     // 0 = 全部消す、それ以外 = その元素1つだけ残す
  feed?: number[];  // 竜の注文。この順に作って食べさせれば、何が残っていてもよい
  top?: number;     // 賢者の解。この盤面から作れる、一番大きい数字。これを1つだけ残せば、形は問わない
  nest?: boolean;   // 試作。goal の元素を1つだけ、卵の真下に残す
  brood?: number[]; // 試作。ひなのほしがる元素。この順にひなの隣で作ると、ひなが食べる。全部食べさせて、何も残さない
  caught?: number;  // 天球の終わりだけにある、もう1つの結末。この元素を残すと、鳥をつかまえたことになる
  tip?: 'tip1' | 'tip2' | 'tip3' | 'tip4' | 'tip5' | 'tip6' | 'tip7' | 'tip8' | 'choose';     // 添える説明。文は locales にある
}

export const ROCK = 40;                                    // 動かず、落ちず、合成もできない
export const EGG = 41;                                     // 試作の卵。落ちはするが、動かせず、合成もできない
export const CHICK = 42;                                   // 試作のひな。卵と同じく、落ちはするが、動かせない
export const pet = (v: number) => v === EGG || v === CHICK;
export const VINE = 64;                                    // 蔦。落ちはするが、合成はできない。隣で合成すると、ほどける
export const QUICK = 3;                                    // 水銀の族。相手と同じ形になって、足し算になる
export const tied = (v: number) => v > VINE;
export const bare = (v: number) => tied(v) ? v - VINE : v;
export const fam = (v: number) => Math.floor((bare(v) - 1) / 9);
export const num = (v: number) => (bare(v) - 1) % 9 + 1;
export const el = (f: number, n: number) => f * 9 + n;
export const count = (cells: number[]) => cells.reduce((n, v) => n + (v && v !== ROCK && !pet(v) ? 1 : 0), 0);   // 残っている元素の数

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
export type Aim = number | { top: number } | { feed: number[]; w?: number } | { nest: number; w: number };
// 竜の問題では、注文のうち、まだ食べさせていない分が目標になる
export const aimOf = ({ goal, feed, nest, brood, w }: Stage, fed = 0): Aim => brood ? { feed: brood.slice(fed), w } : feed ? { feed: feed.slice(fed) } : nest ? { nest: goal, w } : goal;
// ひなの隣にある、ほしがっている元素の位置。なければ -1
export const bite = (cells: number[], w: number, want: number | undefined) => { const c = cells.indexOf(CHICK); return want ? cells.findIndex((v, i) => v === want && adjacent(i, c, w)) : -1; };
const under = (cells: number[], w: number) => cells[cells.indexOf(EGG) + w] ?? 0;   // 卵の真下
export function isClear(cells: number[], goal: Aim): boolean {
  if (typeof goal === 'object' && 'nest' in goal) return count(cells) === 1 && under(cells, goal.w) === goal.nest;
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
    if (k <= 1 && s.includes(EGG)) return new Set(k && free(under(s, w)) ? [under(s, w)] : []);   // 卵の下に残ったものだけが、結末になる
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
// 賢者の解があるのは、都から先。鳥を放すかどうかを選ぶ問題にはない
export const deep = (n: number) => n > LEG * 3 && n !== LAP && !lair(n);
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

// お題の元素を残せたのに卵の下ではなかった失敗のうち、最後の1手の向きだけで直せるものと、手順から考え直すものの割合
function slips(cells: number[], w: number, goal: number, rand: () => number): { flip: number; deep: number } {
  const aim = { nest: goal, w };
  let all = 0, flip = 0, deep = 0;
  for (let t = 0; t < 400 && all < 60; t++) {
    let now = cells, prev = cells, last: Move = [0, 0];
    for (let ms = moves(now, w); ms.length; ms = moves(now, w)) { last = ms[Math.floor(rand() * ms.length)]; prev = now; now = play(now, ...last, w)!; }
    if (count(now) !== 1 || !now.includes(goal)) continue;
    all++;
    if (!isClear(now, aim)) { if (isClear(play(prev, last[1], last[0], w)!, aim)) flip++; else deep++; }
  }
  return all ? { flip: flip / all, deep: deep / all } : { flip: 0, deep: 0 };
}
// 試作。最後の元素を、卵の下に残す問題。難しさの波は1周目と同じで、はじめの3問は小さい盤面で慣れる
export function nestling(n: number): Stage {
  const rand = rng(n * 7919 + 4242), plan = { ...recipe(n, rand), rocks: 0, vines: 0, quick: 0 };
  if (n <= 3) Object.assign(plan, { w: n < 2 ? 2 : 3, h: 3, n: n + 1, ease: .8 }); else Object.assign(plan, { w: 3, h: 3, n: Math.min(8, plan.n) });
  const { w } = plan, miss = (p: number) => Math.abs(Math.log10(p / plan.ease));
  let best: Stage | null = null, gap = Infinity;
  for (let t = 0; t < 600 && !(gap < .1 || best && t >= 120); t++) {
    const cells = board(rand, { ...plan, n: plan.n + 1 }), spots = cells.flatMap((v, i) => v && cells[i + w] ? [i] : []);
    if (!spots.length) continue;
    cells[spots[Math.floor(rand() * spots.length)]] = EGG;
    for (const [goal, p] of ease(cells, w)) if (miss(p) < gap && !(n > 3 && cells.includes(goal))) {
      if (n > 6) { const { flip, deep } = slips(cells, w, goal, rand); if (flip > .25 || deep < .5) continue; }   // 卵が飾りにならず、向きの間違いだけで負けにくいもの
      gap = miss(p); best = { w, cells, goal, nest: true }; }
  }
  return best!;
}

// 試作。ひなに注文を全部食べさせて、盤面を空にする問題。難しさは、人に近い遊び手が解ける割合でそろえる。
// 遊び手は、明らかに足りなくなる手を避け、残り3個からは読み切る。すぐ食べさせたがる人と、でたらめな人の、よく解けるほうで測る
export function nursing(n: number): Stage {
  const rand = rng(n * 7919 + 9001), some = <T>(list: T[]) => list[Math.floor(rand() * list.length)], plan = recipe(n, rand);
  const size = n <= 3 ? n + 2 : Math.min(8, Math.max(5, plan.n)), w = n < 2 ? 2 : 3, k = n <= 2 ? 1 : size > 7 || size > 6 && n % 2 ? 3 : 2;
  const want = n <= 3 ? .9 : Math.max(.04, plan.ease * .8), miss = (p: number) => Math.abs(Math.log10((p + .005) / want));
  type Now = { s: number[]; f: number };
  let best: Stage | null = null, gap = Infinity, found = 0;
  for (let t = 0; t < 6000 && !(gap < .12 || found >= 40); t++) {
    const cells = board(rand, { ...plan, w, h: 3, n: size + 1, rocks: 0, vines: 0, quick: 0 }), at = some(cells.flatMap((v, i) => v ? [i] : []));
    cells[at] = CHICK;
    // でたらめに動かし、ひなの隣に来たものを食べさせて、注文にする。ちょうど何も残らなければ使える
    const brood: number[] = [];
    for (let s = cells; ;) {
      const c = s.indexOf(CHICK), near = s.flatMap((v, i) => free(v) && num(v) > 1 && adjacent(i, c, w) ? [i] : []), left = count(s);
      if (s !== cells && near.length && brood.length < k && (left === 1 || rand() < .5)) { const i = some(near); brood.push(s[i]); s = play(s, i, FEED, w)!; continue; }
      const ms = moves(s, w);
      if (!ms.length) { if (left) brood.length = 0; break; }
      s = play(s, ...some(ms), w)!;
    }
    if (brood.length < k || new Set(brood).size < k || cells.includes(brood[0])) continue;
    const eat = ({ s, f }: Now): Now => { for (let i; (i = bite(s, w, brood[f])) >= 0; f++) s = play(s, i, FEED, w)!; return { s, f }; };
    const memo = new Map<string, boolean>(), can = ({ s, f }: Now) => { const key = f + String.fromCharCode(...s); let r = memo.get(key); if (r === undefined) memo.set(key, r = !!solve(s, w, { feed: brood.slice(f), w })); return r; };
    if (!can({ s: cells, f: 0 })) continue;
    const next = ({ s, f }: Now) => moves(s, w).map(([i, j]) => eat({ s: play(s, i, j, w)!, f })).filter(x => count(x.s) >= k - x.f);
    const run = (greedy: boolean) => {
      let x: Now = { s: cells, f: 0 };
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
    const p = Math.max(eager, calm) / 50;
    if (miss(p) < gap) { gap = miss(p); best = { w, cells, goal: 0, brood }; }
  }
  return best!;
}

// 同じ番号からは必ず同じ問題ができ、必ず解ける
export function stage(n: number): Stage {
  if (n <= FIXED.length) return FIXED[n - 1];
  const rand = rng(n * 7919 + 17);
  if (lair(n)) return feast(n, rand);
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
