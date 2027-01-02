// 師匠。やり直しが続くと現れ、解けない問題の先へ通してくれる。答えは教えない
import type { Context } from '@kt3k/cell';
import { showing, screen } from '../act.ts';
import { summon } from '../debug.ts';
import { game, speak } from '../game.ts';
import { settle } from '../hero.ts';
import { say } from '../i18n.ts';
import { hooded } from '../master.ts';
import { leave, pass } from '../nav.ts';
import { frontier, mayPass, oldest } from '../progress.ts';
import { play } from '../sound.ts';

// 手が止まってから現れるまで。2回やり直すまでは出ず、重なるほど早く来る
const WAIT = [Infinity, Infinity, 20000, 8000];

export function Helper({ el, on, query, subscribe }: Context) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const button = el as HTMLButtonElement;
  el.innerHTML = `<span id="offer"></span>${hooded}`;
  const hide = () => { el.classList.remove('here'); button.disabled = true; };
  const come = () => {
    const may = mayPass(game.get()!.no), text = may === 'pass' ? say('go') : may === 'behind' ? say('toMap') : '';
    query('#offer')!.textContent = text;
    el.classList.toggle('mute', !text);
    button.setAttribute('aria-label', text);
    button.disabled = !text;
    el.classList.add('here');
    speak(say(may)); play('helper');
  };
  const plan = () => {
    const g = game.get();
    clearTimeout(timer);
    // 先へ進めずにいる問題でだけ現れる。手詰まりのときは、陣の中央にやり直しのボタンが出る
    if (!g || g.won || g.stuck || showing.get() || g.no !== frontier()) return hide();
    const ms = WAIT[Math.min(g.tries, WAIT.length - 1)];
    if (ms < Infinity) timer = setTimeout(() => { if (screen.get() === 'play' && !showing.get()) come(); }, ms);
  };
  subscribe(game, () => { hide(); plan(); });              // 1手進めたら、いったん引っこむ
  subscribe(showing, plan);
  subscribe(summon, n => { if (n) { clearTimeout(timer); come(); } });
  on('click', () => {
    const g = game.get()!;
    if (!el.classList.contains('here') || showing.get() || g.won) return;
    clearTimeout(timer); hide(); play('hint');
    if (mayPass(g.no) === 'pass') pass(g.no);
    else { settle(oldest()); leave(); }                    // 残してきた問題の前へ
  });
}
