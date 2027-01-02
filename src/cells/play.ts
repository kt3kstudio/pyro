// 問題の画面のうち、陣のまわりの部品
import type { Context } from '@kt3k/cell';
import { label, medal, sprite } from '../elements.ts';
import { asking, called, faint, game, message, spoken } from '../game.ts';
import { say } from '../i18n.ts';
import { egg } from '../lore.ts';
import * as L from '../logic.ts';
import { dragon } from '../scenery.ts';
import { play } from '../sound.ts';
import { act } from '../act.ts';
import { isSage } from '../progress.ts';

const EGG = `<svg viewBox="-20 -30 40 36" aria-hidden="true">${egg}</svg>`;

export function Nav({ query, subscribe }: Context) {
  subscribe(game, g => { if (g) query('#no')!.textContent = say('stage', { n: g.no }) + (g.done ? ' ✓' : ''); });
}

// 竜と、その注文の吹き出し
const HEAD = [92, -100];                                   // 口の位置
const lair = (feed: number[]) => `<button id="dragon" aria-label="${say('feedTo')}"><svg viewBox="-136 -152 286 172" aria-hidden="true">${dragon()}</svg><i id="maw" style="left:${(HEAD[0] + 136) / 2.86}%;top:${(HEAD[1] + 152) / 1.72}%"></i></button><div id="orders"><small>${say('feast')}</small><p>${feed.map(v => `<span role="img" aria-label="${label(v)}">${sprite(v)}</span>`).join('')}</p></div>`;

export function Goal({ el, on, query, subscribe }: Context) {
  let run = 0, fed = 0, late: ReturnType<typeof setTimeout> | undefined;
  on('click', '#dragon', () => called.update(called.get() + 1));
  const mark = (n: number) => el.querySelectorAll('#orders span').forEach((e, k) => { e.className = k < n ? 'fed' : k === n ? 'now' : ''; });
  // 飛んできた元素が口に届いたら、食べて次の注文を出す
  subscribe(game, g => {
    if (!g?.stage.feed || g.run !== run || g.fed === fed) return;
    fed = g.fed;
    clearTimeout(late);
    late = setTimeout(() => {
      mark(fed); play('chomp');
      act(query('#dragon svg')!, [{ transform: 'none' }, { transform: 'rotate(-4deg) scale(1.06)', offset: .25 }, { transform: 'rotate(5deg) scale(1.1,.96)', offset: .5 }, { transform: 'none' }], 480, { fill: 'none' });
    }, 400);
  });
  subscribe(game, g => { if (g?.stage.brood && g.run === run) mark(g.fed); });
  subscribe(game, g => {
    if (!g || g.run === run) return;
    run = g.run;
    const { goal, caught, top, feed, brood } = g.stage;
    clearTimeout(late); fed = g.fed;
    el.classList.toggle('feast', !!feed);
    if (feed) { el.classList.remove('fork'); el.innerHTML = lair(feed); mark(fed); return; }
    if (brood) {
      el.classList.remove('fork');
      el.innerHTML = `<div id="orders" class="brood"><small>ひなのごはん</small><p>${brood.map(v => `<span role="img" aria-label="${label(v)}">${sprite(v)}</span>`).join('')}</p></div><div>${say('goal')}<b>順に食べさせて、<br>何も残さない</b></div>`;
      return mark(fed);
    }
    el.classList.toggle('fork', !!caught);
    el.innerHTML = caught
      ? `<div>${sprite(caught)}<b>${say('take')}</b>${say('only', { x: label(caught) })}</div><div>${EGG}<b>${say('free')}</b>${say('none')}</div>`
      : g.stage.nest
      ? `<span class="nest">${EGG}${sprite(goal)}</span><div>${say('goal')}<b>${label(goal)}を、卵の下に残す</b></div>`
      : goal
      ? `${sprite(goal)}<div>${say('goal')}<b>${say('only', { x: label(goal) })}</b></div>`
      : `<div>${say('goal')}<b>${say('none')}</b>${say('noneSub')}</div>`;
    if (top && g.done) el.insertAdjacentHTML('beforeend', `<p id="summit">${medal(isSage(g.no), top)}<span><b>${say('sage')}</b> ${say('summit', { n: top })}</span></p>`);   // 一度解いてから明かす
  });
  subscribe(game, g => {                                   // 出した瞬間に、札の星も金になる
    const star = el.querySelector('#summit .medal:not(.won)');
    if (star && g && isSage(g.no)) star.outerHTML = medal(true, g.stage.top);
  });
  subscribe(faint, v => { el.classList.toggle('faint', v); });
}

export function Message({ el, subscribe }: Context) {
  subscribe(message, t => { el.innerHTML = '<span></span>'; el.firstElementChild!.textContent = t; });
  subscribe(spoken, v => { el.classList.toggle('said', v); });
}

export function Tools({ el, on, query, subscribe }: Context) {
  const resign = query<HTMLButtonElement>('#resign')!;
  on('click', '#resign', () => asking.update(!asking.get()));
  subscribe(asking, v => resign.setAttribute('aria-expanded', v + ''));
  subscribe(game, g => {
    if (!g) return;
    resign.disabled = g.stuck;                             // 手詰まりのときは、もう中央に出ている
    el.classList.toggle('off', g.won);
  });
}

const RULES: [number, number, string][] = [
  [L.el(0, 3), L.el(0, 2), say('r1')],
  [L.el(0, 5), L.el(1, 2), say('r2')],
  [L.el(0, 2), L.el(1, 2), say('r3')],
];
export const Rules = () => RULES.map(([a, b, t]) => { const r = L.merge(a, b); return `<li><i dir="ltr">${sprite(a)}+${sprite(b)}=${r ? sprite(r) : `<em>${say('nothing')}</em>`}</i><span>${t}</span></li>`; }).join('');
