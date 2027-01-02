// 実行: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import * as L from './logic.ts';
const { el } = L;

test('合成ルール', () => {
  assert.equal(L.merge(el(0, 3), el(0, 2)), el(0, 5));
  assert.equal(L.merge(el(0, 5), el(1, 2)), el(2, 3));
  assert.equal(L.merge(el(0, 2), el(1, 5)), el(2, 3));
  assert.equal(L.merge(el(0, 2), el(1, 2)), 0);
  assert.equal(L.merge(el(0, 5), el(0, 5)), -1);
});

test('隣同士だけ合成でき、浮いた元素は落ちる', () => {
  const s = [el(0, 1), 0, el(0, 2), el(1, 3)]; // 2×2
  assert.equal(L.play(s, 0, 3, 2), null);
  assert.deepEqual(L.play(s, 2, 3, 2), [0, 0, el(0, 1), el(2, 1)]);
});

test('岩は動かず、合成できず、上に元素が積もる', () => {
  const s = [el(0, 1), 0, L.ROCK, el(0, 2), el(1, 2), el(1, 3)]; // 2×3
  assert.equal(L.play(s, 0, 2, 2), null);
  assert.equal(L.play(s, 4, 2, 2), null);
  assert.deepEqual(L.fallMap([el(0, 1), 0, L.ROCK, 0, 0, 0], 2), [0, -1, 2, -1, -1, -1]);
  assert.ok(L.isClear([0, 0, L.ROCK, 0, 0, 0], 0));
  assert.ok(L.isClear([0, 0, L.ROCK, 0, el(0, 5), 0], el(0, 5)));
});

test('蔦のからんだ元素は動かせず、隣の合成でほどける', () => {
  const t = el(1, 3) + L.VINE;
  assert.deepEqual(L.moves([t, el(0, 1)], 2), []);
  assert.deepEqual(L.play([el(0, 1), el(0, 2), t], 0, 1, 3), [0, el(0, 3), el(1, 3)]);   // 重ねた先の隣だけ
  assert.deepEqual(L.play([el(0, 1), el(0, 2), t], 1, 0, 3), [el(0, 3), 0, t]);
  assert.deepEqual(L.fallMap([t, 0], 1), [-1, 0]);           // 落ちはする
  assert.ok(!L.isClear([t], el(1, 3)));
});

test('水銀は、相手と同じ形になって足し算になる', () => {
  const q = (n: number) => el(L.QUICK, n);
  assert.equal(L.merge(q(2), el(1, 3)), el(1, 5));
  assert.equal(L.merge(el(2, 3), q(3)), el(2, 6));
  assert.equal(L.merge(q(1), q(2)), q(3));
  assert.equal(L.merge(q(6), el(0, 5)), -1);
});

test('どの問題も解ける', () => {
  let max = 0;
  for (let n = 1; n <= 200; n++) {
    const t = performance.now(), s = L.stage(n);
    max = Math.max(max, performance.now() - t);
    if (s.feed) continue;
    for (const goal of s.caught ? [s.goal, s.caught] : [L.aimOf(s)]) {
      const path = L.solve(s.cells, s.w, goal);
      assert.ok(path, String(n));
      let b = s.cells;
      for (const [i, j] of path) b = L.play(b, i, j, s.w)!;
      assert.ok(L.isClear(b, s.brood ? { feed: [], w: s.w } : goal));
    }
  }
  console.log('最大', max.toFixed(0), 'ms');
});

test('難しさは坂道になり、「全部消す」が混ざる', () => {
  const every = Array.from({ length: L.LAP }, (_, k) => L.stage(k + 1)), all = every.map((s, k) => s.feed ? L.stage(k) : s);   // 竜の問題は、形が違うので除く
  const mean = all.map(s => L.ease(s.cells, s.w).get(s.goal)!);
  const world = (k: number) => mean.slice(k * L.LEG, (k + 1) * L.LEG).reduce((a, b) => a + b) / L.LEG;
  for (let k = 1; k < 6; k++) assert.ok(world(k) < world(k - 1) && world(k) > world(k - 1) * .4, `世界${k + 1}`);
  const none = all.filter(s => !s.goal).length / all.length;
  assert.ok(none > .2 && none < .45, String(none));
  assert.deepEqual(all.flatMap((s, k) => s.caught ? [k + 1] : []), [60]);
  assert.deepEqual(all.flatMap((s, k) => s.cells.includes(L.ROCK) && k % L.LAP >= L.LEG ? [k + 1] : []), []);   // 岩は海だけ
  const has = (test: (v: number) => boolean) => new Set(all.flatMap((s, k) => s.cells.some(test) ? [Math.floor(k % L.LAP / L.LEG)] : []));
  assert.deepEqual([...has(L.tied)], [1]);                  // 蔦は森、水銀は都だけ
  assert.deepEqual([...has(v => v < L.ROCK && L.fam(v) === L.QUICK)], [3]);
  assert.ok(all.every(s => !s.goal || L.fam(s.goal) < L.QUICK));
  assert.deepEqual([6, 12, 32].map(n => L.stage(n).tip), ['tip5', 'tip6', 'tip7']);
  for (const s of all) s.cells.forEach((v, i) => assert.ok(v !== L.ROCK || s.cells[i - s.w]));   // 岩の上には元素がある
  for (const n of [6, 8, 10]) assert.ok(L.stage(n).cells.includes(L.ROCK));
});

test('同じ番号からは同じ問題ができる', () => {
  assert.deepEqual(L.stage(42), L.stage(42));
});

test('保存に使う名前は、前の版から変わらない', () => {
  const at = (n: number) => Object.values(L.locate(n)).join('-');
  assert.deepEqual([1, 10, 11, 30, 31, 60].map(at), ['basic-1', 'basic-10', 'easy-1', 'easy-20', 'normal-1', 'normal-30']);
  assert.deepEqual([61, 62, 63, 64, 65, 66, 67, 69].map(at),
    ['hard-1', 'hard-2', 'easy-21', 'hard-3', 'hard-4', 'normal-31', 'hard-5', 'easy-22']);
  assert.equal(new Set(Array.from({ length: 2000 }, (_, i) => at(i + 1))).size, 2000); // 同じ問題は二度出ない
});

test('賢者の解は、その盤面で作れる一番大きい数字', () => {
  // 手順をすべてたどって得た最大値と比べる
  const peak = (s: number[], w: number, seen = new Map<string, number>()): number => {
    const key = s.join();
    if (!seen.has(key)) seen.set(key, L.count(s) === 1 && !s.some(L.tied) ? L.num(s.find(v => v && v !== L.ROCK)!) : Math.max(0, ...L.moves(s, w).map(([i, j]) => peak(L.play(s, i, j, w)!, w, seen))));
    return seen.get(key)!;
  };
  for (let n = 1; n <= 150; n++) {
    const s = L.stage(n);
    if (!L.deep(n)) { assert.equal(s.top, undefined, String(n)); continue; }
    assert.equal(s.top, peak(s.cells, s.w), String(n));
    assert.ok(s.top! >= 1 && (!s.goal || L.num(s.goal) <= s.top!), String(n));
    const path = L.solve(s.cells, s.w, { top: s.top! })!;
    assert.ok(L.isClear(path.reduce((b, [i, j]) => L.play(b, i, j, s.w)!, s.cells), { top: s.top! }));
  }
  assert.equal(L.deep(30) || L.deep(60), false);
});

test('鳥がかえった周は、ひなのごはんを順に作り、何も残さずに終えられる', () => {
  for (let n = 1; n <= 240; n++) assert.equal(!!L.stage(n).brood, n > 60 && n <= 120 && n !== 110 || n > 180 && n !== 230, String(n));
  for (let n = 61; n <= 120; n++) {
    const s = L.stage(n), { cells, w, brood } = s;
    if (!brood) continue;
    const path = L.solve(cells, w, L.aimOf(s))!, eaten: number[] = [];
    assert.ok(path, String(n));
    assert.equal(cells.filter(v => v === L.CHICK).length, 1);
    assert.ok(!cells.includes(brood[0]) && new Set(brood).size === brood.length && brood.every(v => L.fam(v) < L.QUICK), String(n));
    let b = cells;
    for (const [i, j] of path) {
      if (j === L.FEED) { eaten.push(b[i]); assert.equal(i, L.bite(b, w, brood[eaten.length - 1])); }
      else assert.equal(L.bite(b, w, brood[eaten.length]), -1);   // 隣にあれば、必ず先に食べる
      b = L.play(b, i, j, w)!;
    }
    assert.deepEqual(eaten, brood);
    assert.equal(L.count(b), 0);
    for (const [i, v] of cells.entries()) assert.ok(v !== L.ROCK || cells[i - w]);
  }
  assert.deepEqual([61, 62, 63, 64].map(n => L.stage(n).tip), ['tip9', 'tip9', 'tip9', undefined]);
  // ひなは、合成できないが、下が空けば落ちる
  assert.equal(L.play([L.CHICK, el(0, 1)], 0, 1, 1), null);
  assert.deepEqual(L.play([L.CHICK, 0, el(0, 1), el(0, 2)], 2, 3, 2), [0, 0, L.CHICK, el(0, 3)]);
});

test('竜の問題は、世界の終わりごとにあり、注文は順に作って食べさせられる', () => {
  for (let n = 1; n <= 200; n++) assert.equal(!!L.stage(n).feed, n % L.LAP === 50, String(n));
  for (let n = 50; n < 50 + L.LAP * 20; n += L.LAP) {
    const { cells, w, feed, goal } = L.stage(n), path = L.solve(cells, w, { feed: feed! })!;
    assert.ok(path, String(n));
    assert.equal(goal, 0);
    assert.equal(new Set(feed).size, 3);
    assert.ok(!cells.includes(feed![0]));
    const eaten: number[] = [];
    let b = cells;
    for (const [i, j] of path) { if (j === L.FEED) eaten.push(b[i]); b = L.play(b, i, j, w)!; }
    assert.deepEqual(eaten, feed);
  }
  // 食べさせると、上の元素が落ちる
  assert.deepEqual(L.play([el(0, 1), 0, el(0, 2), el(1, 3)], 2, L.FEED, 2), [0, 0, el(0, 1), el(1, 3)]);
  assert.equal(L.solve([el(0, 1), el(0, 1)], 2, { feed: [el(0, 5)] }), null);
});
