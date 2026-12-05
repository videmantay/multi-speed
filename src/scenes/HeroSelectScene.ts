import Phaser from 'phaser';
import { HEROES } from '../data/heroes';
import { heroKey } from '../assets/list';
import { loadSettings, saveSettings } from '../platform/save';
import { AudioManager } from '../audio/AudioManager';
import { backdrop, FONT, FONT_BOLD } from '../ui/widgets';

/** Elige tu héroe. */
export class HeroSelectScene extends Phaser.Scene {
  constructor() {
    super('HeroSelect');
  }

  create() {
    const { width, height } = this.scale;
    backdrop(this, 'ui-title', 0.3);
    this.add
      .text(width / 2, 70, 'Elige tu héroe', { fontFamily: FONT_BOLD, fontSize: '56px', color: '#ffe08a' })
      .setOrigin(0.5);

    const current = loadSettings().heroId;
    const gap = 290;
    HEROES.forEach((hero, i) => {
      const x = width / 2 + (i - (HEROES.length - 1) / 2) * gap;
      const y = height / 2 + 10;
      const frame = this.add
        .rectangle(x, y, 250, 360, hero.color, 0.35)
        .setStrokeStyle(hero.id === current ? 8 : 4, 0xffffff, hero.id === current ? 1 : 0.5)
        .setInteractive({ useHandCursor: true });
      const img = this.add.image(x, y - 40, heroKey(hero.id)).setDisplaySize(230, 230);
      this.add.text(x, y + 105, hero.name, { fontFamily: FONT_BOLD, fontSize: '34px', color: '#fff' }).setOrigin(0.5);
      this.add.text(x, y + 145, hero.tagline, { fontFamily: FONT, fontSize: '18px', color: '#fff' }).setOrigin(0.5);

      frame.on('pointerover', () => this.tweens.add({ targets: img, scale: img.scale * 1.06, duration: 120 }));
      frame.on('pointerout', () => img.setDisplaySize(230, 230));
      frame.on('pointerup', () => {
        AudioManager.unlock();
        AudioManager.sfx('select');
        saveSettings({ heroId: hero.id });
        this.cameras.main.flash(150, 255, 255, 255);
        this.time.delayedCall(200, () => this.scene.start('Menu'));
      });
    });
  }
}
