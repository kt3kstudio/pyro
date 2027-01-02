// 盤面の状態。画面には触らず、変化は Signal で知らせる
import { Signal } from '@kt3k/cell';
import { screen, showing } from './act.ts';
import { label } from './elements.ts';
import * as L from './logic.ts';
import { say } from './i18n.ts';
import { S, isDone, isSage, markDone, markSage, save, use, used } from './progress.ts';
import { play } from './sound.ts';
import { prepare, stageOf } from './stages.ts';

export interface Piece { id: number; v: number; born?: number }     // born は合成で生まれた地点
export type Board = (Piece | null)[];
export interface Game {
  run: number;          // 読み込むたびに変わる
  no: number;
  stage: L.Stage;
  board: Board;
  count: number;        // 手数
  fed: number;          // 竜や、ひなに食べさせた数
  meal: number;         // ひながこれから食べる元素の位置。なければ -1。食べ終わるまで、次の手は待つ
  won: boolean;
  stuck: boolean;
  retry: boolean;       // 「最初から」でやり直したか
  tries: number;        // これまでに、やり直したり諦めたりした回数
  done: boolean;        // この問題を一度でも解いたか
}
export const game = new Signal<Game | null>(null);
export const message = new Signal('');
export const hinted = new Signal<number[] | null>(null);          // ヒントで示す元素の位置
export const spoken = new Signal(false);                          // message が錬金術師の言葉か
const tell = (text: string, voice = false) => { spoken.update(voice); message.update(text); };
export const asking = new Signal(false);                         // 「諦める」を押して、どうするかを選んでいるか
// クリアの知らせ。opens は次の問題が新しく開くか
// caught は、天球の終わりで鳥をつかまえてしまったとき。解いたことにはならない
// goal は、残った元素。sage は賢者の解のこと。won = 今それで終わった、had = 前に出してある、open = まだ出していない
export const cleared = new Signal<{ no: number; goal: number; opens: boolean; caught: boolean; top?: number; sage?: 'won' | 'had' | 'open' } | null>(null);

// もう、どう動かしても解けない。陣の火が陰って知らせる。どの手が悪かったかは悟らせないように、解けなくなってからもう1手進み、さらに間を置く。その間に手を進めても、待ち時間は延びない
export const lost = new Signal(false);
export const faint = new Signal(false);                          // お題は解けても、賢者の解にはもう届かない
let judge: ReturnType<typeof setTimeout> | undefined, beyond = false, doomed = false;
// 賢者の解を狙えるのは、お題を一度解いてから
const summit = ({ top }: L.Stage) => top && isDone(S.n) ? { top } : null;
function foresee(cells: number[], stage: L.Stage, fed: number) {
  const { w, caught } = stage, sage = summit(stage), high = !!sage && !!L.solve(cells, w, sage);
  beyond = !!sage && !high;
  doomed = !high && !L.solve(cells, w, L.aimOf(stage, fed)) && !(caught && L.solve(cells, w, caught));
  return doomed && !lost.get() || beyond && !faint.get();
}

const quiet = () => { clearTimeout(judge); judge = undefined; };
function darken() {
  judge = undefined;
  if (screen.get() !== 'play') return;                     // 地図へ離れたら、戻ったときに数え直す
  if (showing.get()) { judge = setTimeout(darken, 1000); return; }
  faint.update(beyond);
  if (doomed) { lost.update(true); tell(say('dead')); play('dim'); }
}

let uid = 0, run = 0, retry = false;
const tries = new Map<number, number>();                   // 問題ごとの、やり直しと諦めの回数。解いたら忘れる
const again = () => tries.set(S.n, (tries.get(S.n) ?? 0) + 1);
export const values = (b: Board) => b.map(p => p ? p.v : 0);

// 1手進めた盤面を作る
function step(ps: Board, i: number, j: number, w: number): Board {
  if (j === L.FEED) return L.fallMap(values(ps).map((v, k) => k === i ? 0 : v), w).map(k => k < 0 ? null : ps[k]);
  const t = L.mix(values(ps), i, j, w).map((v, k): Piece | null => !v ? null : k === j ? { id: ++uid, v, born: j } : { ...ps[k]!, v });
  return L.fallMap(values(t), w).map(k => k < 0 ? null : t[k]);
}

const eaten = (moves: L.Move[]) => moves.filter(([, j]) => j === L.FEED).length;
// もう1手も動かせない。竜の注文が盤面にあれば、まだ食べさせられる
const jammed = (cells: number[], { w, feed, brood }: L.Stage, fed: number) => !(brood && L.bite(cells, w, brood[fed]) >= 0) && !L.moves(cells, w).length && !(feed && cells.includes(feed[fed]));
// prev は、1手前の盤面
function show(stage: L.Stage, board: Board, prev?: number[]) {
  const cells = values(board), steps = S.moves.length - (stage.brood ? eaten(S.moves) : 0), caught = !!stage.caught && L.isClear(cells, stage.caught);
  const fed = eaten(S.moves), before = eaten(S.moves.slice(0, -1));
  const sage = summit(stage), won = caught || L.isClear(cells, L.aimOf(stage, fed)) || !!sage && L.isClear(cells, sage);
  if (stage.top && L.isClear(cells, { top: stage.top })) markSage(S.n);      // お題より先に出してしまっても、覚えておく
  if (caught) { S.moves = []; S.caught = 1; }              // もう一度、同じ盤面から選び直せる
  else if (won) { tries.delete(S.n); markDone(S.n); prepare(S.n + 1); }
  save();
  asking.update(false);
  const meal = stage.brood && !won ? L.bite(cells, stage.w, stage.brood[fed]) : -1;
  if (meal >= 0) setTimeout(munch, 480, run, steps + fed);
  const stuck = !won && jammed(cells, stage, fed);
  game.update({ run, no: S.n, stage, board, count: steps, fed, meal, won, stuck, retry, tries: tries.get(S.n) ?? (used(S.n) ? 1 : 0), done: isDone(S.n) });
  if (won || stuck || !prev) { quiet(); lost.update(false); faint.update(false); }   // 手詰まりのときは、陣が割れる
  else if (!lost.get() && foresee(prev, stage, before) && !judge) judge = setTimeout(darken, 2000 + Math.random() * 1500);
  if (caught) tell('');
  else if (won) tell(say('cleared', { n: steps }));
  else if (stuck) tell(say('stuck'));
}

// ひなが、隣に来たほしい元素を食べる。合成が見えてから、ひと呼吸おいて
function munch(of: number, at: number) {
  const g = game.get()!;
  if (of !== run || at !== S.moves.length || screen.get() !== 'play') return;
  if (showing.get()) { setTimeout(munch, 200, of, at); return; }
  advance(g.meal, L.FEED, g.fed + 1 < g.stage.brood!.length ? 'おいしい！　次は' + label(g.stage.brood![g.fed + 1]) + 'がほしい。' : 'おなかいっぱい。あとは、何も残さないように。');
  play('chomp');
}

// S.n の問題を始める。keep なら保存した手順の続きから
export function load(keep = false) {
  const stage = stageOf(S.n), { w } = stage;
  const start = (): Board => stage.cells.map(v => v ? { id: ++uid, v } : null);
  let board = start(), prev: number[] | undefined;
  if (!keep) S.moves = [];
  for (const [i, j] of S.moves) {
    if (!L.play(values(board), i, j, w)) { S.moves = []; board = start(); prev = undefined; break; }
    prev = values(board);
    board = step(board, i, j, w);
  }
  // 手詰まりのまま離れた問題は、割れた陣ではなく、最初の盤面から始める
  if (keep && S.moves.length && !L.isClear(values(board), L.aimOf(stage, eaten(S.moves))) && jammed(values(board), stage, eaten(S.moves))) { again(); S.moves = []; board = start(); prev = undefined; }
  quiet(); lost.update(false); faint.update(false);
  run++; retry = !keep;
  if (!keep) again();
  tell(stage.brood ? 'ほしがる元素を、ひなの隣に作ろう。順番に全部食べさせて、最後は何も残さない。' : stage.nest ? '最後に残る1つを、卵の真下に置こう。卵は動かせないが、下が空くと落ちる。' : stage.tip ? say(stage.tip) : '');   // 卵は試作なので、日本語だけ
  show(stage, board, prev);
}

// 諦める。次に来たときは最初から始まる
export const forfeit = () => { again(); S.moves = []; save(); };

// i を j に合成する。できることは呼ぶ側が L.merge などで確かめておく
export function merge(i: number, j: number) {
  const { board } = game.get()!, r = L.merge(board[i]!.v, board[j]!.v);
  advance(i, j, r ? say('made', { x: label(r) }) : say('gone'));
}
// 竜の、いまの注文
export const order = () => { const g = game.get()!; return g.won ? undefined : (g.stage.brood ?? g.stage.feed)?.[g.fed]; };
export const feed = (i: number) => advance(i, L.FEED, say('ate', { x: label(game.get()!.board[i]!.v) }));
export const called = new Signal(0);                              // 竜が押された
function advance(i: number, j: number, text: string) {
  const { stage, board } = game.get()!, opens = !isDone(S.n) && !isDone(S.n + 1), { top } = stage;
  S.moves.push([i, j]);
  tell(text);
  show(stage, step(board, i, j, stage.w), values(board));
  if (!game.get()!.won) return;
  const caught = !!S.caught && !S.moves.length;            // つかまえたときだけ、手順が空に戻っている
  const left = values(game.get()!.board), goal = stage.feed ? 0 : left.find(v => v && v !== L.ROCK && !L.pet(v)) ?? 0;
  cleared.update({ no: S.n, goal, opens: opens && !caught, caught, top, sage: !top ? undefined : L.isClear(left, { top }) ? 'won' : isSage(S.n) ? 'had' : 'open' });
}

// ヒントは1問に3回まで。使うたびに詳しくなり、やり直しても回数は戻らない
export const HINTS = 3;
export const lights = () => HINTS - used(S.n);
export function hint() {
  const { stage, board, fed, won, meal: pending } = game.get()!, { w } = stage, step = used(S.n) + 1;
  if (won || pending >= 0 || step > HINTS) return;
  const path = L.solve(values(board), w, !isSage(S.n) && summit(stage) || L.aimOf(stage, fed));   // 解き直しのときは、賢者の解へ導く
  if (!path) { hinted.update([]); return tell(say('dead'), true); }        // 行き止まりを教えるだけなら、回数は減らない
  if (path[0][1] === L.FEED) { hinted.update([path[0][0]]); return tell(say('tip8'), true); }   // もう注文の品がある
  use(S.n);
  const [i, j] = path[0], x = label(board[i]!.v);
  hinted.update(step === 1 ? [] : step === 2 ? [i] : [i, j]);
  if (step === 1) {                                        // 解き方の終わりの形だけを教える
    const meal = path.findIndex(m => m[1] === L.FEED), way = meal < 0 ? path : path.slice(0, meal);   // 竜の問題では、次の注文まで
    const end = way.slice(0, -1).reduce((c, [a, b]) => L.play(c, a, b, w)!, values(board)), [a, b] = way[way.length - 1];
    tell(say(meal < 0 ? 'h1' : 'order', { a: label(end[a]), b: label(end[b]) }), true);
  } else if (step === 2) tell(say('h2', { x }), true);
  else tell(say('h3', { x, d: say(j === i - 1 ? 'left' : j === i + 1 ? 'right' : j < i ? 'up' : 'down') }), true);
}
export const refuse = (why: 'noPair' | 'over' | 'tip5' | 'tip6' | 'tip8') => tell(say(why));
export const unmoved = () => tell(game.get()!.stage.brood ? 'ひなは動かせない。下の元素が減ると落ちる。' : '卵は動かせない。下の元素を減らすと落ちる。');
