import Phaser from 'phaser';
import { MenuScene } from './scenes/MenuScene';
import { MatchScene } from './scenes/MatchScene';
import { BootScene } from './scenes/BootScene';
import { StoryScene } from './scenes/StoryScene';
import { HeroSelectScene } from './scenes/HeroSelectScene';
import { VersusScene } from './scenes/VersusScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#1b2a3a',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [BootScene, StoryScene, HeroSelectScene, MenuScene, VersusScene, MatchScene],
});

// Solo en desarrollo: acceso desde la consola para probar.
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
