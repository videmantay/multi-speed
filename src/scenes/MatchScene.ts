import Phaser from 'phaser';
import { Game, HAND_SIZE, type GameEvent, type PileCount } from '../core/game';
import type { Card } from '../core/deck';
import { AiPlayer } from '../core/ai';
import { MoodTracker, type Mood } from '../core/mood';
import { GYMS, type Gym } from '../data/gyms';
import { heroById } from '../data/heroes';
import { bossKey, heroKey, stageKey } from '../assets/list';
import { CardView, CARD_W, CARD_H } from '../ui/CardView';
import { AudioManager } from '../audio/AudioManager';
import { loadSettings, markBeaten, onBreakpoint } from '../platform/save';
import { backdrop, button, FONT, FONT_BOLD, speechBubble } from '../ui/widgets';

const HUMAN = 0;
const CPU = 1;
/** Si el jugador lleva este tiempo sin jugada posible, el botón "¡No tengo!" late. */
const STUCK_HINT_MS = 6000;
const TOSS_MS = 240;
const DEAL_STAGGER = 70;

interface Pose {
  x: number;
  y: number;
  rotation: number;
  scale: number;
}

export class MatchScene extends Phaser.Scene {
  private match!: Game;
  private ai!: AiPlayer;
  private mood!: MoodTracker;
  private gym!: Gym;
  private pileCount: PileCount = 1;
  private hand: CardView[] = [];
  private cpuHand: CardView[] = [];
  private piles: CardView[] = [];
  private reserves: CardView[] = [];
  /** Lo que muestra cada pila: cambia cuando la carta "aterriza", no antes. */
  private displayTop: (Card | null)[] = [];
  /** Cartas que se están moviendo: refresh() no las reacomoda. */
  private moving = new Set<CardView>();
  private texts: Record<string, Phaser.GameObjects.Text> = {};
  private bossImg!: Phaser.GameObjects.Image;
  private cpuFlipTag!: Phaser.GameObjects.Text;
  private flipBtn!: Phaser.GameObjects.Text;
  private flipPulse: Phaser.Tweens.Tween | null = null;
  private selected: number | null = null;
  private stuckMs = 0;
  private dealing = true;
  private over = false;

  constructor() {
    super('Match');
  }

  init(data: { gymId: number; piles?: PileCount }) {
    this.gym = GYMS.find((g) => g.id === data.gymId) ?? GYMS[0];
    this.pileCount = data.piles ?? loadSettings().piles;
    this.hand = [];
    this.cpuHand = [];
    this.piles = [];
    this.reserves = [];
    this.displayTop = [];
    this.moving = new Set();
    this.texts = {};
    this.flipPulse = null;
    this.selected = null;
    this.stuckMs = 0;
    this.dealing = true;
    this.over = false;
  }

  // ───────────────────────── posiciones ─────────────────────────

  /** Mano del jugador en abanico, como si la sostuviera en primera persona. */
  private handPose(i: number, lifted = false): Pose {
    const { width, height } = this.scale;
    const o = i - (HAND_SIZE - 1) / 2;
    return {
      x: width / 2 + o * (CARD_W + 8),
      y: height - 118 + o * o * 5 - (lifted ? 28 : 0),
      rotation: Phaser.Math.DegToRad(o * 5),
      scale: 1,
    };
  }

  private cpuPose(i: number): Pose {
    const o = i - (HAND_SIZE - 1) / 2;
    return { x: this.scale.width / 2 + o * (CARD_W * 0.72 + 6), y: 96 - o * o * 3, rotation: Phaser.Math.DegToRad(-o * 4), scale: 0.7 };
  }

  private pilePose(i: number): Pose {
    const side = this.pileCount === 1 ? 0 : i === 0 ? -1 : 1;
    return { x: this.scale.width / 2 + side * (CARD_W / 2 + 24), y: this.scale.height / 2 - 10, rotation: 0, scale: 1 };
  }

  private reservePose(i: number): Pose {
    const side = this.pileCount === 1 ? -1 : i === 0 ? -1 : 1;
    return { x: this.scale.width / 2 + side * 330, y: this.scale.height / 2 - 10, rotation: 0, scale: 0.8 };
  }

  private drawPose(player: number): Pose {
    const { width, height } = this.scale;
    return player === HUMAN
      ? { x: width - 150, y: height - 215, rotation: 0, scale: 0.65 }
      : { x: width - 170, y: 130, rotation: 0, scale: 0.55 };
  }

  private place(v: CardView, p: Pose) {
    v.setPosition(p.x, p.y).setRotation(p.rotation).setScale(p.scale);
  }

  // ───────────────────────── creación ─────────────────────────

  create() {
    const { width, height } = this.scale;
    const { boss } = this.gym;
    const hero = heroById(loadSettings().heroId ?? undefined);
    this.match = new Game({ multiple: this.gym.multiple, piles: this.pileCount });
    this.ai = new AiPlayer(this.match, CPU, this.gym.ai);
    this.mood = new MoodTracker(this.match, HUMAN, CPU);
    AudioManager.music('music-match');

    backdrop(this, stageKey(boss.id), 0.25);
    const style = { fontFamily: FONT, fontSize: '22px', color: '#ffffff', stroke: '#1b2a3a', strokeThickness: 4 };
    this.add
      .text(width / 2, 8, `${this.gym.name} · múltiplos de ${this.gym.multiple}`, { ...style, fontSize: '18px' })
      .setOrigin(0.5, 0);
    this.add
      .text(width - 20, 14, '✕ Menú', style)
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.scene.start('Menu'));

    // Jefe, arriba a la izquierda.
    this.bossImg = this.add.image(120, 118, bossKey(boss.id, 'neutral')).setDisplaySize(200, 200);
    this.add.text(120, 226, boss.name, { ...style, fontFamily: FONT_BOLD }).setOrigin(0.5, 0);
    this.texts.cpu = this.add.text(120, 256, '', style).setOrigin(0.5, 0);
    this.cpuFlipTag = this.add
      .text(240, 40, '¡No tengo!', { fontFamily: FONT_BOLD, fontSize: '22px', color: '#1b2a3a', backgroundColor: '#ffffff', padding: { x: 12, y: 6 } })
      .setVisible(false);

    // Tú, abajo a la izquierda.
    this.add.image(90, height - 130, heroKey(hero.id)).setDisplaySize(140, 140);
    this.texts.me = this.add.text(90, height - 50, '', style).setOrigin(0.5, 0);

    // Mano en primera persona (detrás de las cartas).
    this.add.image(width / 2 + 30, height + 30, 'ui-hand').setOrigin(0.5, 1).setDepth(2);

    // Mazos para robar.
    [HUMAN, CPU].forEach((p) => {
      this.place(new CardView(this, 0, 0).show(null, { faceDown: true }), this.drawPose(p));
      const d = this.drawPose(p);
      this.texts[`draw${p}`] = this.add.text(d.x, d.y + (CARD_H * d.scale) / 2 + 4, '', style).setOrigin(0.5, 0);
    });

    // Pilas del centro y reservas.
    for (let i = 0; i < this.pileCount; i++) {
      const pv = new CardView(this, 0, 0);
      this.place(pv, this.pilePose(i));
      pv.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.onPileTap(i));
      this.piles.push(pv);
      this.displayTop.push(null);
      const rv = new CardView(this, 0, 0);
      this.place(rv, this.reservePose(i));
      this.reserves.push(rv);
      const r = this.reservePose(i);
      this.texts[`r${i}`] = this.add.text(r.x, r.y + (CARD_H * r.scale) / 2 + 4, '', style).setOrigin(0.5, 0);
    }

    // Manos (empiezan en el mazo y se reparten).
    for (let i = 0; i < HAND_SIZE; i++) {
      const cv = new CardView(this, 0, 0);
      this.place(cv, this.drawPose(CPU));
      this.cpuHand.push(cv);
      const v = new CardView(this, 0, 0).setDepth(5);
      this.place(v, this.drawPose(HUMAN));
      v.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.onHandTap(i));
      this.hand.push(v);
    }

    this.texts.msg = this.add
      .text(width / 2, height / 2 - 140, '', { ...style, fontSize: '28px', color: '#ffe08a' })
      .setOrigin(0.5);

    this.flipBtn = button(this, width - 150, height - 60, '¡No tengo!', () => this.onFlipTap(), 26);

    this.match.on((e) => this.onGameEvent(e));
    this.refresh();
    this.deal();
  }

  /** Reparte las cartas con animación y luego voltea las pilas del centro. */
  private deal() {
    const all: [CardView, Pose][] = [];
    for (let i = 0; i < HAND_SIZE; i++) {
      all.push([this.hand[i], this.handPose(i)], [this.cpuHand[i], this.cpuPose(i)]);
    }
    all.forEach(([v, to], n) => {
      this.moving.add(v);
      this.tweens.add({
        targets: v, x: to.x, y: to.y, rotation: to.rotation, scale: to.scale,
        delay: n * DEAL_STAGGER, duration: 220, ease: 'Quad.Out',
        onStart: () => AudioManager.sfx('deal'),
        onComplete: () => this.moving.delete(v),
      });
    });
    this.time.delayedCall(all.length * DEAL_STAGGER + 250, () => {
      this.flipToPiles();
      this.time.delayedCall(TOSS_MS * 2, () => {
        this.dealing = false;
        this.refresh();
      });
    });
  }

  // ───────────────────────── animaciones ─────────────────────────

  /**
   * Lanza una carta de `from` a `to` haciendo un arco y girando.
   * Si `flip`, empieza boca abajo y se voltea a medio camino.
   */
  private toss(card: Card, from: Pose, to: Pose, onLand: () => void, flip = false) {
    const v = new CardView(this, from.x, from.y).setDepth(20);
    v.show(flip ? null : card, { faceDown: flip });
    const spin = Phaser.Math.DegToRad(Phaser.Math.Between(-25, 25));
    const peak = Math.min(from.y, to.y) - 70;
    let shown = !flip;
    this.tweens.addCounter({
      from: 0, to: 1, duration: TOSS_MS, ease: 'Quad.Out',
      onUpdate: (tw) => {
        const t = tw.getValue() ?? 0;
        const u = 1 - t;
        v.x = Phaser.Math.Linear(from.x, to.x, t);
        v.y = u * u * from.y + 2 * u * t * peak + t * t * to.y; // curva de Bézier
        v.rotation = Phaser.Math.Linear(from.rotation + spin, to.rotation, t);
        const s = Phaser.Math.Linear(from.scale, to.scale, t);
        v.scaleY = s;
        v.scaleX = flip ? s * Math.abs(Math.cos(t * Math.PI)) : s;
        if (!shown && t >= 0.5) {
          shown = true;
          v.show(card);
        }
      },
      onComplete: () => {
        v.destroy();
        onLand();
      },
    });
  }

  private land(pile: number, card: Card) {
    this.displayTop[pile] = card;
    this.tweens.add({ targets: this.piles[pile], scale: { from: 1.12, to: 1 }, duration: 140 });
    this.refresh();
  }

  /** La carta nueva sale del mazo y llega al lugar que dejó la jugada. */
  private refillSlot(player: number, i: number) {
    const v = player === HUMAN ? this.hand[i] : this.cpuHand[i];
    const to = player === HUMAN ? this.handPose(i) : this.cpuPose(i);
    this.place(v, this.drawPose(player));
    this.moving.add(v);
    this.tweens.add({
      targets: v, x: to.x, y: to.y, rotation: to.rotation, scale: to.scale, duration: 200, ease: 'Quad.Out',
      onComplete: () => {
        this.moving.delete(v);
        this.refresh();
      },
    });
  }

  /** Voltea la carta de cada reserva hacia su pila. */
  private flipToPiles() {
    for (let i = 0; i < this.pileCount; i++) {
      const top = this.match.top(i);
      if (top && top !== this.displayTop[i]) this.toss(top, this.reservePose(i), this.pilePose(i), () => this.land(i, top), true);
    }
  }

  // ───────────────────────── eventos ─────────────────────────

  private onGameEvent(e: GameEvent) {
    this.mood.onEvent(e);
    switch (e.type) {
      case 'cardPlayed': {
        const from = e.player === HUMAN ? this.handPose(e.handIndex, this.selected === e.handIndex) : this.cpuPose(e.handIndex);
        if (e.player === HUMAN) this.selected = null;
        this.toss(e.card, from, this.pilePose(e.pile), () => {
          AudioManager.sfx('play');
          this.land(e.pile, e.card);
        });
        // La mano ya tiene la carta nueva en ese lugar (o se achicó si no quedaba mazo).
        if (this.match.players[e.player].hand.length === HAND_SIZE) this.refillSlot(e.player, e.handIndex);
        this.stuckMs = 0;
        break;
      }
      case 'invalidMove':
        if (e.player === HUMAN) {
          AudioManager.sfx('invalid');
          const v = this.hand[e.handIndex];
          this.tweens.add({ targets: v, x: v.x + 10, duration: 50, yoyo: true, repeat: 2 });
        }
        break;
      case 'flipRequested':
        if (e.player === CPU) {
          this.cpuFlipTag.setVisible(true);
          this.tweens.add({ targets: this.cpuFlipTag, scale: { from: 1.3, to: 1 }, duration: 160 });
        } else {
          this.flipBtn.setText('Esperando…').setAlpha(0.7);
        }
        break;
      case 'flipCancelled':
        this.resetFlipUi();
        break;
      case 'reserveFlipped':
        AudioManager.sfx('flip');
        this.resetFlipUi();
        this.selected = null;
        this.flash('¡Volteando!');
        this.flipToPiles();
        break;
      case 'gameOver':
        this.finish(e.winner);
        break;
    }
    this.refresh();
  }

  private resetFlipUi() {
    this.cpuFlipTag.setVisible(false);
    this.flipBtn.setText('¡No tengo!').setAlpha(1);
  }

  private flash(msg: string) {
    this.texts.msg.setText(msg).setAlpha(1);
    this.tweens.add({ targets: this.texts.msg, alpha: 0, delay: 700, duration: 300 });
  }

  // ───────────────────────── entrada ─────────────────────────

  private onHandTap(i: number) {
    if (this.over || this.dealing || !this.match.players[HUMAN].hand[i]) return;
    // Si la carta solo cabe en una pila, se juega directo (más rápido, como Speed real).
    // Si cabe en las dos, queda elegida y las dos pilas brillan hasta que toques una.
    const fits = this.fits(i);
    if (fits.length === 1) return void this.match.play(HUMAN, i, fits[0]);
    if (!fits.length) {
      this.selected = null;
      return void this.match.play(HUMAN, i, 0); // dispara el sonido y la animación de error
    }
    this.selected = this.selected === i ? null : i;
    AudioManager.sfx('select');
    this.refresh();
  }

  private onPileTap(pile: number) {
    if (this.over || this.dealing || this.selected === null) return;
    this.match.play(HUMAN, this.selected, pile);
  }

  private onFlipTap() {
    if (this.over || this.dealing) return;
    AudioManager.sfx('select');
    this.match.requestFlip(HUMAN);
  }

  /** Pilas donde puede ir la carta i de mi mano. */
  private fits(i: number): number[] {
    return this.match.piles.map((_, p) => p).filter((p) => this.match.isLegal(HUMAN, i, p));
  }

  // ───────────────────────── dibujo ─────────────────────────

  private refresh() {
    const g = this.match;
    // El rival pudo cambiar las pilas: si la carta elegida ya no cabe, se suelta.
    if (this.selected !== null && this.fits(this.selected).length === 0) this.selected = null;
    const targets = this.selected === null ? [] : this.fits(this.selected);

    this.hand.forEach((v, i) => {
      const c = g.players[HUMAN].hand[i] ?? null;
      v.show(c, { selected: this.selected === i, empty: !c });
      if (!this.moving.has(v)) this.place(v, this.handPose(i, this.selected === i));
    });
    this.cpuHand.forEach((v, i) => {
      const has = !!g.players[CPU].hand[i];
      v.show(null, { faceDown: has, empty: !has });
      if (!this.moving.has(v)) this.place(v, this.cpuPose(i));
    });
    this.piles.forEach((v, i) => v.show(this.displayTop[i], { highlight: targets.includes(i), empty: !this.displayTop[i] }));
    this.reserves.forEach((v, i) => v.show(null, { faceDown: g.reserves[i].length > 0, empty: !g.reserves[i].length }));
    g.reserves.forEach((r, i) => this.texts[`r${i}`].setText(`${r.length}`));
    this.texts.draw0.setText(`${g.players[HUMAN].draw.length}`);
    this.texts.draw1.setText(`${g.players[CPU].draw.length}`);
    this.texts.cpu.setText(`${g.cardsLeft(CPU)} cartas`);
    this.texts.me.setText(`Tú: ${g.cardsLeft(HUMAN)}`);
  }

  /** Cambia la cara del jefe y reacciona con movimiento y voz. */
  private react(mood: Mood) {
    const { boss } = this.gym;
    const img = this.bossImg;
    img.setTexture(bossKey(boss.id, mood)).setDisplaySize(200, 200);
    this.tweens.killTweensOf(img);
    img.setPosition(120, 118).setAngle(0);
    if (mood === 'laugh') this.tweens.add({ targets: img, y: 100, duration: 110, yoyo: true, repeat: 3 });
    if (mood === 'angry') this.tweens.add({ targets: img, x: 128, duration: 45, yoyo: true, repeat: 5 });
    if (mood === 'sad') this.tweens.add({ targets: img, angle: -8, y: 126, duration: 400, yoyo: true, hold: 600 });
    if (mood !== 'neutral') AudioManager.voice(boss.id, mood, boss.voicePitch);
  }

  update(_t: number, dt: number) {
    const changed = this.mood.update(dt);
    if (changed) this.react(changed);
    if (this.over || this.dealing) return;
    this.ai.update(dt);

    // Pista: si no tienes jugada y no has dicho "¡No tengo!", el botón late.
    const stuck = this.match.legalMoves(HUMAN).length === 0 && !this.match.flipRequests[HUMAN];
    this.stuckMs = stuck ? this.stuckMs + dt : 0;
    if (this.stuckMs >= STUCK_HINT_MS && !this.flipPulse) {
      this.flipPulse = this.tweens.add({ targets: this.flipBtn, scale: 1.15, duration: 350, yoyo: true, repeat: -1 });
    } else if (this.stuckMs < STUCK_HINT_MS && this.flipPulse) {
      this.flipPulse.stop();
      this.flipPulse = null;
      this.flipBtn.setScale(1);
    }
  }

  private finish(winner: number) {
    this.over = true;
    const won = winner === HUMAN;
    const { boss } = this.gym;
    if (won) markBeaten(this.gym.id);
    this.flipPulse?.stop();
    const { width, height } = this.scale;

    // Primero el jefe dice su frase final.
    this.time.delayedCall(TOSS_MS + 100, () => {
      AudioManager.voice(boss.id, won ? 'sad' : 'laugh', boss.voicePitch, true);
      const b = speechBubble(this, 470, 90, 420, 90);
      b.container.setDepth(30);
      b.text.setText(won ? boss.lose : boss.win);
    });

    this.time.delayedCall(1800, () => {
      AudioManager.sfx(won ? 'win' : 'lose');
      this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6).setInteractive().setDepth(40);
      this.add
        .text(width / 2, height / 2 - 40, won ? '¡Ganaste!' : 'Perdiste', {
          fontFamily: FONT_BOLD, fontSize: '72px', color: won ? '#ffe08a' : '#ffffff',
        })
        .setOrigin(0.5)
        .setDepth(41);
      button(this, width / 2, height / 2 + 60, won ? 'Continuar' : 'Intentar de nuevo', () => {
        onBreakpoint();
        won ? this.scene.start('Menu') : this.scene.restart({ gymId: this.gym.id, piles: this.pileCount });
      }, 32).setDepth(41);
    });
  }
}
