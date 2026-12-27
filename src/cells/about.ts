// プライバシーポリシーとライセンスの表示。タイトルの下の小さなボタンから開く。
// 外のページへは移らない。アプリの中では、ブラウザの「戻る」がなく、戻れなくなるため
import type { Context } from '@kt3k/cell';
import { Signal } from '@kt3k/cell';
import { showing } from '../act.ts';
import { say } from '../i18n.ts';
import { play } from '../sound.ts';

export const about = new Signal(false);
const escape = (s: string) => s.replace(/[&<]/g, c => c === '&' ? '&amp;' : '&lt;');

export function About({ el, on, onUnmount, query, subscribe }: Context) {
  const front = document.querySelector<HTMLElement>('#front')!;
  let from: Element | null = null;
  subscribe(about, async yes => {
    el.hidden = !yes;
    front.inert = yes;
    if (!yes) {
      el.innerHTML = '';
      if (from instanceof HTMLElement) from.focus({ preventScroll: true });
      from = null;
      return;
    }
    from = document.activeElement;
    play('open');
    el.innerHTML = `<div class="roll"><h2>${say('privacy')}</h2><p>${say('privacyText')}</p><p dir="ltr"><small>kt3kstudio.github.io/pyro/privacy.html</small></p><h2>${say('licenses')}</h2><pre dir="ltr" lang="en" tabindex="0"></pre></div><button id="about-shut" aria-label="${say('close')}">✕</button>`;
    query<HTMLElement>('#about-shut')!.focus({ preventScroll: true });
    try {
      const text = await (await fetch('licenses.txt')).text(), pre = query('pre');
      if (pre) pre.innerHTML = escape(text);
    } catch (e) { console.error('licenses', e); }
  });
  const shut = () => { if (about.get()) { play('shut'); about.update(false); } };
  on('click', e => { if (e.target === el || (e.target as Element).closest('#about-shut')) shut(); });
  const open = (e: Event) => { if ((e.target as Element).closest('#about-open') && !showing.get()) about.update(true); };
  const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && about.get()) { e.preventDefault(); e.stopPropagation(); shut(); } };
  front.addEventListener('click', open);
  addEventListener('keydown', key, true);
  onUnmount(() => { front.removeEventListener('click', open); removeEventListener('keydown', key, true); });
}
