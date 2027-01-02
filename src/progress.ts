// 進み具合の保存と、どの問題が開いているか
import { DEBUG } from './debug.ts';
import { keep, recover } from './host.ts';
import { LAP, deep, locate, type Move } from './logic.ts';

// 保存。moves を持っておき、再読み込みしても途中から続けられる
interface Save {
  n: number;                      // 最後に開いた問題の番号
  done: Record<string, 1>;        // クリア済み。キーは「コース-番号」
  sage: Record<string, 1>;        // 賢者の解を出した問題。キーは done と同じ
  moves: Move[];
  used: Record<string, number>;   // まだ解いていない問題で、もらったヒントの数
  told?: 1;                       // 物語の始まりを、もう見たか
  caught?: 1;                     // 天球の終わりで、鳥をつかまえたことがあるか
  made: number;                   // 問題の作りの版。変わると、解きかけの手順とヒントは捨てる
}
const KEY = 'pyro-2', MADE = 4;
export const S: Save = { n: 1, done: {}, sage: {}, moves: [], used: {}, made: MADE };
if (!DEBUG) try {
  const old = JSON.parse(localStorage.getItem(KEY) ?? await recover() ?? 'null') || {};
  const same = old.made === MADE || old.made === 3 && old.n <= LAP;   // 4 で変わったのは、2周目から
  Object.assign(S, { n: old.n || 1, done: old.done || {}, sage: old.sage || {}, moves: same && old.moves || [], used: same && old.used || {}, told: old.told, caught: old.caught });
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
const relight = (n: number) => { delete S.used[keyOf(n)]; };                 // ヒントの灯を戻す
export const markSage = (n: number) => { S.sage[keyOf(n)] = 1; if (isDone(n)) relight(n); };
// 賢者の解を探している間は、お題を解き直しても灯は戻らない
export const markDone = (n: number) => { if (!isDone(n) || !deep(n) || isSage(n)) relight(n); S.done[keyOf(n)] = 1; };
export const used = (n: number) => S.used[keyOf(n)] || 0;
export const use = (n: number) => { S.used[keyOf(n)] = used(n) + 1; save(); };
export const reach = (n: number) => { S.done = {}; S.sage = {}; S.used = {}; for (let k = 1; k < n; k++) markDone(k); };   // 開発用。n 問目の手前まで解いたことにする
export const isOpen = (n: number) => DEBUG || n === 1 || isDone(n) || isDone(n - 1);
export const frontier = () => { let n = 1; while (isDone(n)) n++; return n; };   // まだ解いていない最初の問題
