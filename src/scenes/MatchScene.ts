import Phaser from 'phaser';
import { Game, HAND_SIZE } from '../core/game';
import { AiPlayer } from '../core/ai';
import { GYMS, type Gym } from '../data/gyms';
import { CardView, CARD_W, CARD_H } from '../ui/CardView';
import { AudioManager } from '../audio/AudioManager';
import { markBeaten, onBreakpoint } from '../platform/save';

const HUMAN = 0;
const CPU = 1;
const STUCK_DELAY = 1200;

export class MatchScene extends Phaser.Scene {
  private match!: Game;
  private ai!: AiPlayer;
  private gym!: Gym;
  private hand: CardView[] = [];
  private cpuHand: CardView[] = [];
  private piles: CardView[] = [];
  private reserves: CardView[] = [];
  private texts: Record<string, Phaser.GameObjects.Text> = {};
  private selected: number | null = null;
  private stuckTimer = 0;
  private over = false;

  constructor() {
    super('Match');
  }

  init(data: { gymId: number }) {
    this.gym = GYMS.find((g) => g.id === data.gymId) ?? GYMS[0];
    this.selected = null;
    this.stuckTimer = 0;
    this.over = false;
  }

  create() {
    const { width, height } = this.scale;
    this.match = new Game({ multiple: this.gym.multiple });
    this.ai = new AiPlayer(this.match, CPU, this.gym.ai);

    const style = { fontFamily: 'Arial', fontSize: '22px', color: '#ffffff' };
    this.texts.title = this.add
      .text(width / 2, 24, `${this.gym.name} · múltiplos de ${this.gym.multiple}`, style)
      .setOrigin(0.5, 0);
    this.texts.cpu = this.add.text(30, 24, '', style);
    this.texts.me = this.add.text(30, height - 40, '', style);
    this.texts.msg = this.add
      .text(width / 2, height / 2 - 130, '', { ...style, fontSize: '26px', color: '#ffe08a' })
      .setOrigin(0.5);

    const back = this.add.text(width - 30, 24, '✕ Menú', style).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    back.on('pointerup', () => this.scene.start('Menu'));

    const handX = (i: number) => width / 2 + (i - (HAND_SIZE - 1) / 2) * (CARD_W + 16);
    for (let i = 0; i < HAND_SIZE; i++) {
      this.cpuHand.push(new CardView(this, handX(i), 120).setScale(0.75));
      const v = new CardView(this, handX(i), height - 140);
      v.setInteractive({ useHandCursor: true });
      v.on('pointerdown', () => this.onHandTap(i));
      this.hand.push(v);
    }

    const cy = height / 2 + 10;
    [-1, 1].forEach((side, pile) => {
      const v = new CardView(this, width / 2 + side * (CARD_W / 2 + 24), cy);
      v.setInteractive({ useHandCursor: true });
      v.on('pointerdown', () => this.onPileTap(pile));
      this.piles.push(v);
      this.reserves.push(new CardView(this, width / 2 + side * 360, cy).setScale(0.8));
    });
    this.texts.r0 = this.add.text(width / 2 - 360, cy + CARD_H / 2, '', style).setOrigin(0.5, 0);
    this.texts.r1 = this.add.text(width / 2 + 360, cy + CARD_H / 2, '', style).setOrigin(0.5, 0);

    this.match.on((e) => {
      switch (e.type) {
        case 'cardPlayed':
          AudioManager.sfx('play');
          this.tweens.add({ targets: this.piles[e.pile], scale: { from: 1.12, to: 1 }, duration: 140 });
          if (e.player === HUMAN) this.selected = null;
          this.stuckTimer = 0;
          break;
        case 'invalidMove':
          if (e.player === HUMAN) {
            AudioManager.sfx('invalid');
            const v = this.hand[e.handIndex];
            this.tweens.add({ targets: v, x: v.x + 10, duration: 50, yoyo: true, repeat: 2 });
          }
          break;
        case 'reserveFlipped':
          AudioManager.sfx('flip');
          this.texts.msg.setText('');
          break;
        case 'gameOver':
          this.finish(e.winner);
          break;
      }
      this.refresh();
    });

    this.refresh();
  }

  private onHandTap(i: number) {
    if (this.over || !this.match.players[HUMAN].hand[i]) return;
    // Si la carta solo cabe en una pila, se juega directo (más rápido, como Speed real).
    const fits = [0, 1].filter((p) => this.match.isLegal(HUMAN, i, p));
    if (fits.length === 1) return void this.match.play(HUMAN, i, fits[0]);
    this.selected = this.selected === i ? null : i;
    AudioManager.sfx(fits.length ? 'select' : 'invalid');
    if (!fits.length) this.match.play(HUMAN, i, 0); // dispara la animación de error
    this.refresh();
  }

  private onPileTap(pile: number) {
    if (this.over || this.selected === null) return;
    this.match.play(HUMAN, this.selected, pile);
  }

  private refresh() {
    const g = this.match;
    this.hand.forEach((v, i) => {
      const c = g.players[HUMAN].hand[i] ?? null;
      v.show(c, { selected: this.selected === i, empty: !c });
      v.y = this.scale.height - 140 - (this.selected === i ? 20 : 0);
    });
    this.cpuHand.forEach((v, i) => v.show(null, { faceDown: !!g.players[CPU].hand[i], empty: !g.players[CPU].hand[i] }));
    this.piles.forEach((v, i) => v.show(g.top(i)));
    this.reserves.forEach((v, i) => v.show(null, { faceDown: g.reserves[i].length > 0, empty: !g.reserves[i].length }));
    this.texts.r0.setText(`${g.reserves[0].length}`);
    this.texts.r1.setText(`${g.reserves[1].length}`);
    this.texts.cpu.setText(`Rival: ${g.cardsLeft(CPU)} cartas`);
    this.texts.me.setText(`Tú: ${g.cardsLeft(HUMAN)} cartas`);
  }

  update(_t: number, dt: number) {
    if (this.over) return;
    this.ai.update(dt);
    if (this.match.isStuck()) {
      if (this.stuckTimer === 0) this.texts.msg.setText('¡Nadie puede jugar! Volteando…');
      this.stuckTimer += dt;
      if (this.stuckTimer >= STUCK_DELAY) {
        this.stuckTimer = 0;
        this.match.flipReserves();
      }
    }
  }

  private finish(winner: number) {
    this.over = true;
    const won = winner === HUMAN;
    AudioManager.sfx(won ? 'win' : 'lose');
    if (won) markBeaten(this.gym.id);
    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6).setInteractive();
    this.add
      .text(width / 2, height / 2 - 40, won ? '¡Ganaste!' : 'Perdiste', {
        fontFamily: 'Arial Black', fontSize: '72px', color: won ? '#ffe08a' : '#ffffff',
      })
      .setOrigin(0.5);
    const btn = this.add
      .text(width / 2, height / 2 + 60, won ? 'Continuar' : 'Intentar de nuevo', {
        fontFamily: 'Arial', fontSize: '32px', color: '#1b2a3a', backgroundColor: '#ffe08a', padding: { x: 24, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    btn.on('pointerup', () => {
      onBreakpoint();
      won ? this.scene.start('Menu') : this.scene.restart({ gymId: this.gym.id });
    });
  }
}
