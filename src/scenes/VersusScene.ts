import Phaser from 'phaser';
import { GYMS, type Gym } from '../data/gyms';
import { heroById } from '../data/heroes';
import { bossKey, heroKey, stageKey } from '../assets/list';
import { loadSettings } from '../platform/save';
import { AudioManager } from '../audio/AudioManager';
import { backdrop, FONT, FONT_BOLD, speechBubble, typewriter } from '../ui/widgets';
import type { PileCount } from '../core/game';

/** Pantalla "VS" antes de cada partida: héroe contra jefe. */
export class VersusScene extends Phaser.Scene {
  private gym!: Gym;
  private piles: PileCount = 1;

  constructor() {
    super('Versus');
  }

  init(data: { gymId: number; piles?: PileCount }) {
    this.gym = GYMS.find((g) => g.id === data.gymId) ?? GYMS[0];
    this.piles = data.piles ?? loadSettings().piles;
  }

  create() {
    const { width, height } = this.scale;
    const { boss } = this.gym;
    const hero = heroById(loadSettings().heroId ?? undefined);
    backdrop(this, stageKey(boss.id), 0.45);

    const heroImg = this.add.image(-300, height / 2 + 20, heroKey(hero.id)).setDisplaySize(400, 400);
    const bossImg = this.add.image(width + 300, height / 2 + 20, bossKey(boss.id, 'neutral')).setDisplaySize(420, 420);
    this.tweens.add({ targets: heroImg, x: 260, duration: 420, ease: 'Back.Out' });
    this.tweens.add({ targets: bossImg, x: width - 260, duration: 420, ease: 'Back.Out' });

    const name = (x: number, y: number, t: string, size = 36) =>
      this.add.text(x, y, t, { fontFamily: FONT_BOLD, fontSize: `${size}px`, color: '#fff', stroke: '#1b2a3a', strokeThickness: 6 }).setOrigin(0.5);
    name(260, height - 90, hero.name);
    name(width - 260, height - 110, boss.name);
    name(width - 260, height - 70, `${boss.title} · ${boss.stage}`, 18);

    const vs = this.add
      .text(width / 2, height / 2 - 20, 'VS', { fontFamily: FONT_BOLD, fontSize: '140px', color: '#ffe08a', stroke: '#d62828', strokeThickness: 12 })
      .setOrigin(0.5)
      .setScale(4)
      .setAlpha(0);
    this.tweens.add({
      targets: vs, scale: 1, alpha: 1, delay: 450, duration: 260, ease: 'Quad.In',
      onComplete: () => {
        this.cameras.main.shake(180, 0.01);
        AudioManager.sfx('flip');
      },
    });

    const bubble = speechBubble(this, width / 2, 110, 620, 110);
    bubble.container.setAlpha(0);
    let tw: { done(): boolean; finish(): void } | null = null;
    this.time.delayedCall(900, () => {
      bubble.container.setAlpha(1);
      tw = typewriter(this, bubble.text, `${boss.name}: “${boss.intro}”`);
      AudioManager.voice(boss.id, 'neutral', boss.voicePitch, true);
    });

    const hint = this.add.text(width / 2, height - 30, 'Toca para empezar', { fontFamily: FONT, fontSize: '22px', color: '#ffe08a' }).setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });

    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      this.scene.start('Match', { gymId: this.gym.id, piles: this.piles });
    };
    this.input.on('pointerup', () => {
      if (tw && !tw.done()) return tw.finish();
      if (tw) start();
    });
    this.time.delayedCall(6000, start);
  }
}
