import Phaser from 'phaser';
import type { Card } from '../core/deck';

export const CARD_W = 110;
export const CARD_H = 154;

/** Dibujo de una carta. Solo muestra `card.face`; nunca decide reglas. */
export class CardView extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;
  card: Card | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    this.bg = scene.add.graphics();
    this.label = scene.add
      .text(0, 0, '', { fontFamily: 'Arial Black, Arial', fontSize: '40px', color: '#1b2a3a' })
      .setOrigin(0.5);
    this.add([this.bg, this.label]);
    this.setSize(CARD_W, CARD_H);
    scene.add.existing(this);
  }

  show(card: Card | null, opts: { faceDown?: boolean; selected?: boolean; empty?: boolean } = {}) {
    this.card = card;
    const g = this.bg;
    g.clear();
    const x = -CARD_W / 2, y = -CARD_H / 2;
    if (opts.empty || (!card && !opts.faceDown)) {
      g.lineStyle(3, 0xffffff, 0.25).strokeRoundedRect(x, y, CARD_W, CARD_H, 12);
      this.label.setText('');
      return this;
    }
    if (opts.faceDown) {
      g.fillStyle(0x3b6fb6).fillRoundedRect(x, y, CARD_W, CARD_H, 12);
      g.lineStyle(4, 0xffffff, 0.8).strokeRoundedRect(x + 6, y + 6, CARD_W - 12, CARD_H - 12, 8);
      this.label.setText('');
      return this;
    }
    const special = card!.rank === 0;
    g.fillStyle(special ? 0xffe08a : 0xfdfdf8).fillRoundedRect(x, y, CARD_W, CARD_H, 12);
    g.lineStyle(opts.selected ? 6 : 2, opts.selected ? 0x2ecc71 : 0x1b2a3a)
      .strokeRoundedRect(x, y, CARD_W, CARD_H, 12);
    this.label.setText(card!.face).setFontSize(card!.face.length > 3 ? 30 : 44);
    return this;
  }
}
