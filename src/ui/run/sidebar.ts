// 왼쪽 패널 — 주문 휘장·목표·이번 주문 점수·족보·칩×배수·출하/솎아내기·돈·시즌 진행·메뉴
import { difficultyBadge } from '../difficultyBadge';
import { audio } from '../../audio';
import { bossEmblem, orderEmblem } from '../../art';
import type { RunState } from '../../contract/game';
import type { Ctx } from '../ctx';
import { button, h, replaceChildren, setText } from '../h';
import * as fmt from '../fmt';
import { play, roll } from '../motion';
import { fx, between } from '../rng';
import { deliveryComplete } from '../../game';
import { dossier } from '../dossier';
import { deliveryGoals } from '../learning';

export class Sidebar {
  readonly el: HTMLElement;
  private brandEl: HTMLElement;
  private managerEl: HTMLElement;
  private difficultyEl: HTMLElement;
  private orderBox: HTMLElement;
  private emblemBox: HTMLElement;
  private orderName: HTMLElement;
  private orderClient: HTMLElement;
  private bossRule: HTMLElement;
  private targetLabel = h('div', { class: 'side__label' });
  private targetEl: HTMLElement;
  private targetBonus: HTMLElement;
  private rewardEl: HTMLElement;
  private deliveryEl: HTMLElement;
  readonly roundBox: HTMLElement;
  readonly roundEl: HTMLElement;
  private aura: HTMLElement;
  readonly handName: HTMLElement;
  private handLevel: HTMLElement;
  readonly chipsBox: HTMLElement;
  readonly multBox: HTMLElement;
  readonly chipsEl: HTMLElement;
  readonly multEl: HTMLElement;
  private handsEl: HTMLElement;
  private discardsEl: HTMLElement;
  readonly moneyEl: HTMLElement;
  private seasonEl: HTMLElement;
  private dots: HTMLElement;
  private orderKey = '';
  /** 첫 발견 전에는 숨겨 두는 「엘레나의 노트」 단추 */
  readonly notesButton: HTMLButtonElement;
  /** 점수 연출 중이면 update 가 칩·배수·점수를 덮지 않는다 */
  scoring = false;
  private shownChips = 0;
  private shownMult = 0;
  private shownRound = 0;
  private shownMoney = 0;

  constructor(private ctx: Ctx) {
    const menu = (label: string, key: string, fn: () => void, tutorial?: string) =>
      h('button', { type: 'button', class: 'btn btn--ghost side__menu', 'aria-label': label, 'aria-keyshortcuts': key || undefined, 'data-tutorial': tutorial, onclick: () => !ctx.isBusy() && fn() }, label);

    this.brandEl = h('div', { class: 'side__brand' });
    this.difficultyEl = h('div', { class: 'side__difficulty' });
    this.managerEl = h('p', { class: 'side__manager' });
    this.emblemBox = h('div', { class: 'side__emblem', 'aria-hidden': 'true' });
    this.orderName = h('div', { class: 'side__ordername' });
    this.orderClient = h('div', { class: 'side__client' });
    this.bossRule = h('div', { class: 'side__bossrule' });
    this.orderBox = h('div', { class: 'side__order', 'data-tutorial': 'order' }, this.emblemBox, h('div', { class: 'side__ordertext' }, this.orderName, this.orderClient), this.bossRule);
    ctx.tips.attach(this.orderBox, () => {
      const o = ctx.game.state.orders[ctx.game.state.orderIdx];
      return h('div', null, h('b', null, o.name), h('div', null, o.client), o.goals?.length ? deliveryGoals(o, ctx.game.state.delivery) : null, o.boss ? h('div', { class: 'tip__rule' }, o.boss.desc) : null);
    });

    this.targetBonus = h('span', { class: 'side__reward', hidden: true }, '(+$2)');
    this.targetEl = h('span', { class: 'side__target-num num' }, '0');
    this.rewardEl = h('span', { class: 'side__reward' });
    this.deliveryEl = h('div', { class: 'side__delivery', 'aria-live': 'polite' });
    this.roundEl = h('span', { class: 'side__round-num num' }, '0');
    this.aura = h('div', { class: 'score-aura', 'aria-hidden': 'true' });
    this.roundBox = h('div', { class: 'side__round' }, this.aura, h('div', { class: 'side__label' }, '이번 주문 점수'), this.roundEl, h('span', { class: 'side__complete' }, '✓ 납품 완료'));

    this.handName = h('span', { class: 'side__handname' }, ' ');
    this.handLevel = h('span', { class: 'side__handlv' });
    this.chipsEl = h('span', { class: 'num' }, '0');
    this.multEl = h('span', { class: 'num' }, '0');
    this.chipsBox = h('div', { class: 'cm cm--chips', 'aria-label': '칩' }, this.chipsEl);
    this.multBox = h('div', { class: 'cm cm--mult', 'aria-label': '배수' }, this.multEl);

    this.notesButton = menu('엘레나의 노트', '', () => ctx.open.notes(), 'notebook');
    this.notesButton.classList.add('side__notes');
    this.handsEl = h('span', { class: 'num' }, '0');
    this.discardsEl = h('span', { class: 'num' }, '0');
    this.moneyEl = h('span', { class: 'num' }, '$0');
    this.seasonEl = h('span', { class: 'num' });
    this.dots = h('div', { class: 'side__dots' });

    this.el = h(
      'aside',
      { class: 'side panel', 'aria-label': '주문 정보' },
      h('div', { class: 'side__header' },
        h('div', null, this.brandEl, this.difficultyEl),
        button('홈', () => {
          if (!ctx.isBusy()) ctx.goTitle();
        }, { class: 'btn--ghost side__home', 'aria-label': '홈으로 돌아가기', title: '진행을 저장하고 홈으로 돌아가기' }),
      ),
      this.orderBox,
      this.managerEl,
      h('div', { class: 'side__target', 'data-tutorial': 'goal' }, this.targetLabel, h('div', { class: 'side__target-row' }, h('div', { class: 'side__target-row' }, this.targetEl, this.targetBonus), this.rewardEl), this.deliveryEl),
      this.roundBox,
      h(
        'div',
        { class: 'side__hand', 'aria-live': 'polite' },
        h('div', { class: 'side__handhead' }, this.handName, this.handLevel),
        h('div', { class: 'side__cm' }, this.chipsBox, h('span', { class: 'cm__x', 'aria-hidden': 'true' }, '×'), this.multBox),
      ),
      h(
        'div',
        { class: 'side__stats', 'data-tutorial': 'resources' },
        h('div', { class: 'stat stat--hands', title: '남은 출하' }, h('span', { class: 'stat__lbl' }, '남은 출하'), this.handsEl),
        h('div', { class: 'stat stat--discards', title: '남은 솎아내기' }, h('span', { class: 'stat__lbl' }, '남은 솎아내기'), this.discardsEl),
      ),
      h(
        'div',
        { class: 'side__row' },
        h('div', { class: 'side__money', title: '돈' }, this.moneyEl),
        h('div', { class: 'side__season' }, h('span', { class: 'stat__lbl' }, '시즌'), this.seasonEl, this.dots),
      ),
      h(
        'nav',
        { class: 'side__menus', 'aria-label': '메뉴', 'data-tutorial': 'navigation' },
        menu('주문 정보', '', () => ctx.open.orders()),
        menu('온실', '', () => ctx.open.greenhouse()),
        this.notesButton,
        menu('플레이 방법', '', () => ctx.open.tutorial()),
        menu('설정', '', () => ctx.open.settings()),
      ),
    );
  }

  update(s: RunState): void {
    setText(this.brandEl, this.ctx.brand || '오차드 2150');
    const briefing: Record<RunState['phase'], string> = {
      title: '', cross: '레아 · 같은 종의 부모 두 개체를 고르세요.',
      play: s.playStyle === 'learning' ? '레아 · 목표 분포와 필수 납품을 채우세요.' : '레아 · 점수와 필수 납품을 함께 채우세요.',
      cashout: '레아 · 계약 완료. 보상을 받고 품종을 고르세요.',
      select: '레아 · 다음 계약에 쓸 개체를 남기세요.',
      shop: '레아 · 다음 계약을 보고 필요한 것만 사세요.',
      review: '레아 · 남은 조건을 확인하고 다시 교배하세요.',
      gameover: '', victory: '',
    };
    replaceChildren(this.difficultyEl, difficultyBadge(s.difficulty));
    setText(this.managerEl, briefing[s.phase]);
    const o = s.orders[s.orderIdx];
    this.el.classList.toggle('has-delivery', !!o.goals?.length);
    this.deliveryEl.hidden = !o.goals?.length;
    replaceChildren(this.deliveryEl, o.goals?.length ? deliveryGoals(o, s.delivery, true) : null);
    const key = `${s.ante}:${s.orderIdx}:${o.name}:${o.boss?.desc ?? ''}`;
    if (key !== this.orderKey) {
      this.orderKey = key;
      replaceChildren(this.emblemBox, o.kind === 'boss' && o.boss ? bossEmblem(o.boss, 58) : orderEmblem(o.kind === 'big' ? 'big' : 'small', 58, o.client));
      setText(this.orderName, o.name);
      replaceChildren(this.orderClient, dossier(o.client, 40));
      setText(this.bossRule, o.boss ? o.boss.desc : '');
      this.orderBox.dataset.kind = o.kind;
    }
    setText(this.targetLabel, s.playStyle === 'learning' && o.goals?.length ? '보너스 점수' : '목표 점수');
    setText(this.targetEl, fmt.score(o.target));
    this.targetBonus.hidden = !(s.playStyle === 'learning' && o.goals?.length);
    setText(this.rewardEl, `보상 $${o.reward}`);
    setText(this.handsEl, s.handsLeft);
    setText(this.discardsEl, s.discardsLeft);
    setText(this.seasonEl, `${String(s.ante).padStart(2, '0')}/${String(s.maxAnte).padStart(2, '0')}  ${s.orderIdx + 1}/3`);
    replaceChildren(
      this.dots,
      ...s.orders.map((ord, i) =>
        h('span', {
          class: ['dot', i < s.orderIdx && 'is-done', i === s.orderIdx && 'is-now', ord.kind === 'boss' && 'is-boss'],
          title: `${ord.name} — 목표 ${fmt.score(ord.target)}`,
        }),
      ),
    );
    if (s.money !== this.shownMoney) {
      const from = this.shownMoney;
      this.shownMoney = s.money;
      void roll(this.moneyEl, from, s.money, 400, fmt.money);
      if (s.money > from) void play(this.moneyEl, [{ scale: '1.25' }, { scale: '1' }], { duration: 300, decorative: true });
    } else setText(this.moneyEl, fmt.money(s.money));
    if (!this.scoring) {
      this.setRound(s.roundScore, false);
      this.setFlames((s.playStyle === 'learning' || s.roundScore >= o.target) && s.crossRequirementMet !== false && deliveryComplete(o, s.delivery) && (s.phase === 'play' || s.phase === 'cashout'));
    }
  }

  setNotesVisible(on: boolean): void {
    if (this.notesButton.hidden === !on) return;
    this.notesButton.hidden = !on;
  }

  /** 선택한 카드의 족보 미리보기 (null 이면 비움) */
  preview(ev: { name: string; level: number; chips: number; mult: number } | null): void {
    if (this.scoring) return;
    if (!ev) {
      setText(this.handName, ' ');
      setText(this.handLevel, '');
      this.setChips(0, false);
      this.setMult(0, false);
      return;
    }
    setText(this.handName, ev.name);
    setText(this.handLevel, `Lv.${ev.level}`);
    this.setChips(ev.chips, false);
    this.setMult(ev.mult, false);
  }

  setHand(name: string, level: number): void {
    setText(this.handName, name);
    setText(this.handLevel, `Lv.${level}`);
    void play(this.handName.parentElement, [{ scale: '0.6', opacity: 0 }, { scale: '1.12', opacity: 1 }, { scale: '1' }], { duration: 380 });
  }

  setChips(v: number, animate = true): Promise<void> {
    const from = this.shownChips;
    this.shownChips = v;
    if (!animate) {
      setText(this.chipsEl, fmt.mult(v));
      return Promise.resolve();
    }
    void play(this.chipsBox, [{ scale: '1' }, { scale: '1.18', rotate: `${between(fx, -4, 4)}deg` }, { scale: '1', rotate: '0deg' }], { duration: 260, decorative: true });
    return roll(this.chipsEl, from, v, 240, (n) => fmt.mult(Math.round(n)));
  }

  setMult(v: number, animate = true, big = false): Promise<void> {
    const from = this.shownMult;
    this.shownMult = v;
    if (!animate) {
      setText(this.multEl, fmt.mult(v));
      return Promise.resolve();
    }
    void play(this.multBox, [{ scale: '1' }, { scale: big ? '1.35' : '1.18', rotate: `${between(fx, -5, 5)}deg` }, { scale: '1', rotate: '0deg' }], { duration: big ? 380 : 260, decorative: true });
    return roll(this.multEl, from, v, 240, (n) => fmt.mult(Math.round(n * 10) / 10));
  }

  setRound(v: number, animate: boolean): Promise<void> {
    const from = this.shownRound;
    this.shownRound = v;
    if (!animate) {
      setText(this.roundEl, fmt.score(v));
      return Promise.resolve();
    }
    return roll(this.roundEl, from, v, 700, (n) => fmt.score(Math.floor(n)));
  }

  setFlames(on: boolean): void {
    this.roundBox.classList.toggle('is-over', on);
  }

  /** 목표 돌파 순간 */
  burst(): void {
    this.setFlames(true);
    audio.play('fire');
    void play(this.roundBox, [{ scale: '1' }, { scale: '1.12' }, { scale: '1' }], { duration: 520, decorative: true });
  }
}
