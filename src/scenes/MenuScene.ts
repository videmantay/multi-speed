import Phaser from 'phaser';
import { GYMS } from '../data/gyms';
import { heroById } from '../data/heroes';
import { bossKey, heroKey } from '../assets/list';
import { AudioManager } from '../audio/AudioManager';
import { loadProgress, loadSettings, saveSettings } from '../platform/save';
import { backdrop, button, FONT, FONT_BOLD } from '../ui/widgets';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const { width } = this.scale;
    backdrop(this, 'ui-title', 0.3);
    AudioManager.music('music-menu');
    this.add
      .text(width / 2, 60, 'Multi Speed', { fontFamily: FONT_BOLD, fontSize: '60px', color: '#ffe08a' })
      .setOrigin(0.5);
    this.add
      .text(width / 2, 115, 'Elige un gimnasio', { fontFamily: FONT, fontSize: '24px', color: '#ffffff' })
      .setOrigin(0.5);

    const progress = loadProgress();
    const settings = loadSettings();
    const hero = heroById(settings.heroId ?? undefined);

    // Héroe actual, arriba a la izquierda.
    this.add.image(70, 70, heroKey(hero.id)).setDisplaySize(100, 100);
    this.add.text(130, 50, hero.name, { fontFamily: FONT_BOLD, fontSize: '26px', color: '#fff' });

    const cols = 6, bw = 180, bh = 190, gap = 18;
    const startX = width / 2 - ((cols - 1) * (bw + gap)) / 2;

    GYMS.forEach((gym, i) => {
      const x = startX + (i % cols) * (bw + gap);
      const y = 260 + Math.floor(i / cols) * (bh + gap);
      // Para el prototipo todos están abiertos; después: gym.id <= progress.unlocked
      const beaten = progress.beaten.includes(gym.id);
      const fill = beaten ? 0x2e8b57 : 0x2f4f6f;
      const box = this.add
        .rectangle(x, y, bw, bh, fill, 0.9)
        .setStrokeStyle(3, 0xffffff, 0.6)
        .setInteractive({ useHandCursor: true });
      const face = this.add.image(x, y - 30, bossKey(gym.boss.id, beaten ? 'sad' : 'neutral')).setDisplaySize(100, 100);
      this.add.text(x, y + 35, gym.boss.name, { fontFamily: FONT, fontSize: '18px', color: '#fff' }).setOrigin(0.5);
      this.add
        .text(x, y + 68, `×${gym.multiple}`, { fontFamily: FONT_BOLD, fontSize: '32px', color: '#ffe08a' })
        .setOrigin(0.5);
      if (beaten) this.add.text(x + bw / 2 - 10, y - bh / 2 + 8, '★', { fontSize: '28px', color: '#ffe08a' }).setOrigin(1, 0);
      box.on('pointerover', () => {
        box.setFillStyle(0x3f6f9f, 0.95);
        face.setTexture(bossKey(gym.boss.id, 'laugh'));
      });
      box.on('pointerout', () => {
        box.setFillStyle(fill, 0.9);
        face.setTexture(bossKey(gym.boss.id, beaten ? 'sad' : 'neutral'));
      });
      box.on('pointerup', () => {
        AudioManager.unlock();
        this.scene.start('Versus', { gymId: gym.id, piles: loadSettings().piles });
      });
    });

    // Opciones de abajo.
    const label = (p: 1 | 2) => `Pilas en el centro:  ${p === 1 ? '[ 1 ]   2' : '1   [ 2 ]'}`;
    const toggle = button(this, width / 2, 660, label(settings.piles), () => {
      const piles = loadSettings().piles === 1 ? 2 : 1;
      saveSettings({ piles });
      AudioManager.sfx('select');
      toggle.setText(label(piles));
    });
    button(this, width / 2 - 340, 660, 'Cambiar héroe', () => this.scene.start('HeroSelect'), 24);
    button(this, width / 2 + 330, 660, 'Ver historia', () => this.scene.start('Story'), 24);
  }
}
