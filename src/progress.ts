// 進み具合の保存と、どの問題が開いているか
import { DEBUG } from './debug.ts';
import { keep, recover } from './host.ts';
import { LAP, locate, type Move } from './logic.ts';

// 保存。moves を持っておき、再読み込みしても途中から続けられる
interface Save {
  n: number;                      // 最後に開いた問題の番号
  done: Record<string, 1>;        // クリア済み。キーは「コース-番号」
  sage: Record<string, 1>;        // 賢者の解を出した問題。キーは done と同じ
  moves: Move[];
  skip: Record<string, 1>;        // 師匠に通してもらい、まだ解いていない問題
  tries: Record<string, number>;  // まだ解いていない問題で、やり直したり諦めたりした回数
  told?: 1;                       // 物語の始まりを、もう見たか
  caught?: 1;                     // 天球の終わりで、鳥をつかまえたことがあるか
  made: number;                   // 問題の作りの版。変わると、解きかけの手順は捨てる
}
const KEY = 'pyro-2', MADE = 4;
export const S: Save = { n: 1, done: {}, sage: {}, moves: [], skip: {}, tries: {}, made: MADE };
if (!DEBUG) try {
  const old = JSON.parse(localStorage.getItem(KEY) ?? await recover() ?? 'null') || {};
  const same = old.made === MADE || old.made === 3 && old.n <= LAP;   // 4 で変わったのは、2周目から
  Object.assign(S, { n: old.n || 1, done: old.done || {}, sage: old.sage || {}, moves: same && old.moves || [], skip: old.skip || {}, tries: old.tries || {}, told: old.told, caught: old.caught });
} catch {}
export const save = () => {
  if (DEBUG) return;
  const json = JSON.stringify(S);
  try { localStorage.setItem(KEY, json); } catch {}
  keep(json);
};

const keyOf = (n: number) => { const { course, no } = locate(n); return `${course}-${no}`; };
export const isDone = (n: number) => !!S.done[keyOf(n)];
export const isSage = (n: number) => !!S.sage[keyOf(n)];
export const sages = () => Object.keys(S.sage).length;
export const isSkipped = (n: number) => !!S.skip[keyOf(n)];
export const markSage = (n: number) => { S.sage[keyOf(n)] = 1; };
export const markDone = (n: number) => { const key = keyOf(n); delete S.tries[key]; delete S.skip[key]; S.done[key] = 1; };
export const triesOf = (n: number) => S.tries[keyOf(n)] || 0;
export const again = (n: number) => { if (!isDone(n)) S.tries[keyOf(n)] = triesOf(n) + 1; };
// 師匠に通してもらう。残しておけるのは3問まで。鳥をどうするかを選ぶ問題だけは、飛ばせない
export const SPARE = 3;
export const skipped = () => Object.keys(S.skip).length;
export const skip = (n: number) => { S.skip[keyOf(n)] = 1; delete S.tries[keyOf(n)]; S.moves = []; save(); };
export const mayPass = (n: number): 'pass' | 'behind' | 'alone' => n === LAP ? 'alone' : skipped() < SPARE ? 'pass' : 'behind';
export const reach = (n: number) => { S.done = {}; S.sage = {}; S.skip = {}; S.tries = {}; for (let k = 1; k < n; k++) markDone(k); };   // 開発用。n 問目の手前まで解いたことにする
const isPast = (n: number) => isDone(n) || isSkipped(n);
export const isOpen = (n: number) => DEBUG || n === 1 || isPast(n) || isPast(n - 1);
export const frontier = () => { let n = 1; while (isPast(n)) n++; return n; };   // まだ着いていない最初の問題
export const oldest = () => { let n = 1; while (!isSkipped(n)) n++; return n; };   // 残してきた問題のうち、いちばん手前
