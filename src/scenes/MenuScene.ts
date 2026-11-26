import Phaser from 'phaser';
import { GYMS } from '../data/gyms';
import { AudioManager } from '../audio/AudioManager';
import { loadProgress } from '../platform/save';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const { width } = this.scale;
    this.add
      .text(width / 2, 80, 'Multi Speed', { fontFamily: 'Arial Black', fontSize: '64px', color: '#ffe08a' })
      .setOrigin(0.5);
    this.add
      .text(width / 2, 140, 'Elige un gimnasio', { fontFamily: 'Arial', fontSize: '26px', color: '#ffffff' })
      .setOrigin(0.5);

    const progress = loadProgress();
    const cols = 6, bw = 170, bh = 130, gap = 24;
    const startX = width / 2 - ((cols - 1) * (bw + gap)) / 2;

    GYMS.forEach((gym, i) => {
      const x = startX + (i % cols) * (bw + gap);
      const y = 280 + Math.floor(i / cols) * (bh + gap);
      // Para el prototipo todos están abiertos; después: gym.id <= progress.unlocked
      const beaten = progress.beaten.includes(gym.id);
      const box = this.add
        .rectangle(x, y, bw, bh, beaten ? 0x2e8b57 : 0x2f4f6f)
        .setStrokeStyle(3, 0xffffff, 0.6)
        .setInteractive({ useHandCursor: true });
      this.add.text(x, y - 30, gym.name, { fontFamily: 'Arial', fontSize: '20px', color: '#fff' }).setOrigin(0.5);
      this.add
        .text(x, y + 15, `×${gym.multiple}`, { fontFamily: 'Arial Black', fontSize: '44px', color: '#ffe08a' })
        .setOrigin(0.5);
      if (beaten) this.add.text(x, y + 50, '★ ganado', { fontSize: '16px', color: '#fff' }).setOrigin(0.5);
      box.on('pointerover', () => box.setFillStyle(0x3f6f9f));
      box.on('pointerout', () => box.setFillStyle(beaten ? 0x2e8b57 : 0x2f4f6f));
      box.on('pointerup', () => {
        AudioManager.unlock();
        this.scene.start('Match', { gymId: gym.id });
      });
    });
  }
}
