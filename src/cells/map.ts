// 地図。下から上へ登る一本道で、クリアすると次の円が開く
import type { Context } from '@kt3k/cell';
import { DEBUG } from '../debug.ts';
import { hero, whereabouts } from '../hero.ts';
import { choices, say } from '../i18n.ts';
import { pick } from '../nav.ts';
import { medal } from '../elements.ts';
import { deep } from '../logic.ts';
import { frontier, isDone, isSage, isSkipped, sages, skipped } from '../progress.ts';
import { fresh, road, shape } from '../road.ts';
import { showing } from '../act.ts';
import { prepare } from '../stages.ts';
import { swap } from '../swap.ts';
import * as World from '../world.ts';

const LOCK = '<svg class="lock" viewBox="0 0 20 24" aria-hidden="true"><path class="bow" d="M5 12V7a5 5 0 0 1 10 0v5"/><rect x="1" y="11" width="18" height="12" rx="3"/><path class="hole" d="M8 20L9 17A2.4 2.4 0 1 1 11 17L12 20Z"/></svg>';

// 飛ばした問題に、師匠が置いていった灯
const LAMP = '<svg class="left-lamp" viewBox="0 0 20 26" aria-hidden="true"><path d="M6 8Q10-3 14 8" fill="none"/><path d="M3 9L10 5 17 9Z"/><path class="pane" d="M4 9H16V21H4Z"/><path class="fire" d="M10 19Q5 16 9 11 15 15 10 19Z"/><path d="M3 21H17V24H3Z"/></svg>';

export function Road({ el, on, onUnmount, subscribe }: Context) {
  let W = 0;                                               // 描いたときの幅
  on('click', '.node', e => pick(+(e.target as Element).closest<HTMLElement>('.node')!.dataset.n!));
  subscribe(road, r => {
    if (!r) return;
    const { now } = r;
    W = el.clientWidth;
    const { places, last, tall, x, y, path } = shape(W, now), me = whereabouts(now);
    const trail = path(last);
    let html = World.scenes(places) + `<p id="more">${say('more')}</p>`;
    html += `<svg viewBox="0 0 ${W} ${tall}" aria-hidden="true"><path d="${trail}"/><path id="trail" d="${trail}"/><path id="tracks" d="${trail}"/><path id="lit" d="${path(now)}"/></svg>`;
    for (let n = 1; n <= last; n++) {
      const open = n === now || isDone(n) || isSkipped(n) || DEBUG && !showing.get();   // 演出中は錠が要るので、デバッグでも閉じておく
      html += `<button class="node${n === now ? ' now' : isDone(n) ? ' clear' : isSkipped(n) ? ' left' : ''}${n === me ? ' on' : ''}" data-n="${n}" style="left:${x(n)}px;top:${y(n)}px" aria-label="${say('stage', { n })}${n !== now && isDone(n) ? ', ' + say('isDone') + (isSage(n) ? ', ' + say('sage') : '') : isSkipped(n) && n !== now ? ', ' + say('skipped') : open ? '' : ', ' + say('isLocked')}"${open ? '' : ' disabled'}>${n}${open ? '' : LOCK}${isSkipped(n) ? LAMP : ''}${isDone(n) && deep(n) ? `<i class="sage${n === fresh.get() ? ' fresh' : ''}">${medal(isSage(n))}</i>` : ''}</button>`;
    }
    fresh.update(0);
    html += hero(me, { x, y });
    el.style.height = tall + 'px';
    el.innerHTML = html;
    prepare(now);
  });

  const fit = () => { if (W && !showing.get() && el.offsetParent && el.clientWidth !== W) road.update({ now: frontier() }); };
  subscribe(showing, fit);                                 // 演出中に幅が変わっていたら、終わってから描き直す
  const resize = new ResizeObserver(fit);
  resize.observe(document.querySelector('main')!);
  onUnmount(() => resize.disconnect());
}

export function Count({ el, subscribe }: Context) {
  subscribe(road, () => { el.innerHTML = `${say('count', { n: frontier() - 1 - skipped() })}${sages() ? `<span aria-label="${say('sage')}: ${sages()}">${medal(true)}${sages()}</span>` : ''}`; });
}

export function Resume({ el, on, subscribe }: Context) {
  on('click', () => pick(frontier()));
  subscribe(road, r => { if (r) el.textContent = say('play', { n: r.now }); });
}

export function Language({ el, on }: Context) {
  on('change', () => swap((el as HTMLSelectElement).value));
  return choices();
}
