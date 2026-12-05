import Phaser from 'phaser';
import { IMAGES } from '../assets/list';
import { assetUrl } from '../assets/manifest';
import { loadSettings } from '../platform/save';

/**
 * Carga el arte que exista en /assets. Para cualquier imagen que falte
 * (o no cargue), dibuja un reemplazo simple con el mismo nombre de textura,
 * así el resto del juego nunca tiene que preguntar si el arte existe.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    const { width, height } = this.scale;
    const bar = this.add.rectangle(width / 2 - 200, height / 2, 0, 12, 0xffe08a).setOrigin(0, 0.5);
    this.load.on('progress', (v: number) => (bar.width = 400 * v));
    // Un archivo que falla no detiene la carga: después se reemplaza.
    this.load.on('loaderror', (f: Phaser.Loader.File) => console.warn(`Falta arte: ${f.key} (${f.url})`));

    for (const a of IMAGES) {
      const url = assetUrl(a.file);
      if (!url) continue;
      if (a.file.endsWith('.svg')) this.load.svg(a.key, url, { width: a.width, height: a.height });
      else this.load.image(a.key, url);
    }
  }

  create() {
    for (const a of IMAGES) {
      if (this.textures.exists(a.key)) continue;
      const g = this.make.graphics({}, false);
      g.fillStyle(a.colors?.[0] ?? a.color ?? 0x888888).fillRect(0, 0, a.width, a.height);
      g.lineStyle(6, 0xffffff, 0.6).strokeRect(3, 3, a.width - 6, a.height - 6);
      g.generateTexture(a.key, a.width, a.height);
      g.destroy();
    }

    const s = loadSettings();
    this.scene.start(!s.seenStory ? 'Story' : !s.heroId ? 'HeroSelect' : 'Menu');
  }
}
