import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';

export const FONT = 'Arial';
export const FONT_BOLD = 'Arial Black, Arial';

/** Botón de texto amarillo. Desbloquea el audio en el primer toque. */
export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onTap: () => void,
  fontSize = 28,
): Phaser.GameObjects.Text {
  const b = scene.add
    .text(x, y, label, {
      fontFamily: FONT, fontSize: `${fontSize}px`, color: '#1b2a3a', backgroundColor: '#ffe08a',
      padding: { x: 20, y: 10 },
    })
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true });
  b.on('pointerover', () => b.setBackgroundColor('#fff2c2'));
  b.on('pointerout', () => b.setBackgroundColor('#ffe08a'));
  b.on('pointerup', () => {
    AudioManager.unlock();
    onTap();
  });
  return b;
}

/** Escribe el texto letra por letra. Devuelve una función que lo completa de golpe. */
export function typewriter(scene: Phaser.Scene, target: Phaser.GameObjects.Text, full: string, cps = 40) {
  let i = 0;
  target.setText('');
  const ev = scene.time.addEvent({
    delay: 1000 / cps,
    repeat: full.length - 1,
    callback: () => target.setText(full.slice(0, ++i)),
  });
  return {
    done: () => i >= full.length,
    finish: () => {
      ev.remove();
      i = full.length;
      target.setText(full);
    },
  };
}

/** Globo de diálogo con texto. */
export function speechBubble(scene: Phaser.Scene, x: number, y: number, w: number, h: number) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0xffffff, 0.95).fillRoundedRect(-w / 2, -h / 2, w, h, 18);
  g.lineStyle(4, 0x1b2a3a).strokeRoundedRect(-w / 2, -h / 2, w, h, 18);
  const text = scene.add
    .text(0, 0, '', { fontFamily: FONT, fontSize: '26px', color: '#1b2a3a', align: 'center', wordWrap: { width: w - 40 } })
    .setOrigin(0.5);
  c.add([g, text]);
  return { container: c, text };
}

/** Pone una imagen de fondo que cubre toda la pantalla. */
export function backdrop(scene: Phaser.Scene, key: string, darken = 0) {
  const { width, height } = scene.scale;
  const img = scene.add.image(width / 2, height / 2, key);
  img.setScale(Math.max(width / img.width, height / img.height));
  if (darken) scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, darken);
  return img;
}
