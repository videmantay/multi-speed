import Phaser from 'phaser';
import { STORY } from '../data/story';
import { loadSettings, saveSettings } from '../platform/save';
import { AudioManager } from '../audio/AudioManager';
import { backdrop, button, FONT, typewriter } from '../ui/widgets';

/** Historia inicial: diapositivas de texto. Toca para avanzar. */
export class StoryScene extends Phaser.Scene {
  private index = 0;

  constructor() {
    super('Story');
  }

  create() {
    const { width, height } = this.scale;
    this.index = 0;
    backdrop(this, 'ui-title', 0.35);
    const text = this.add
      .text(width / 2, height / 2 - 40, '', {
        fontFamily: FONT, fontSize: '40px', color: '#ffffff', align: 'center', wordWrap: { width: width - 240 },
      })
      .setOrigin(0.5);
    const hint = this.add
      .text(width / 2, height - 90, 'Toca para seguir', { fontFamily: FONT, fontSize: '22px', color: '#ffe08a' })
      .setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });
    button(this, width - 110, 50, 'Saltar ▸', () => this.end(), 22);

    let tw = typewriter(this, text, STORY[0]);
    this.input.on('pointerup', (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length) return; // fue un botón
      AudioManager.unlock();
      if (!tw.done()) return tw.finish();
      AudioManager.sfx('select');
      if (++this.index >= STORY.length) return this.end();
      tw = typewriter(this, text, STORY[this.index]);
    });
  }

  private end() {
    saveSettings({ seenStory: true });
    this.scene.start(loadSettings().heroId ? 'Menu' : 'HeroSelect');
  }
}
