/**
 * Lista de TODOS los archivos de arte y sonido que el juego sabe usar.
 * Los archivos viven en /assets (raíz del proyecto). Si falta alguno,
 * el juego usa un reemplazo (placeholder) y sigue funcionando.
 *
 * Para cambiar un placeholder por arte real: guarda el archivo nuevo con
 * el MISMO nombre (o cambia la extensión aquí si entregan .png en vez de .svg).
 */
import { BOSSES } from '../data/bosses';
import { HEROES } from '../data/heroes';
import { MOODS, type Mood } from '../core/mood';

export interface ImageAsset {
  key: string;
  file: string;
  width: number;
  height: number;
  /** Qué es, para el artista. */
  note: string;
  kind: 'hero' | 'boss' | 'stage' | 'ui';
  color?: number;
  colors?: [number, number];
  mood?: Mood;
  title?: string;
}

export interface SoundAsset {
  key: string;
  file: string;
  note: string;
}

export const heroKey = (id: string) => `hero-${id}`;
export const bossKey = (id: string, mood: Mood) => `boss-${id}-${mood}`;
export const stageKey = (id: string) => `stage-${id}`;
export const voiceKey = (id: string, mood: Mood) => `voice-${id}-${mood}`;

export const IMAGES: ImageAsset[] = [
  ...HEROES.map((h): ImageAsset => ({
    key: heroKey(h.id), file: `heroes/${h.id}.svg`, width: 512, height: 512, kind: 'hero',
    note: `Retrato de ${h.name} (héroe), de frente, fondo transparente`, color: h.color, title: h.name,
  })),
  ...BOSSES.flatMap((b) =>
    MOODS.map((mood): ImageAsset => ({
      key: bossKey(b.id, mood), file: `bosses/${b.id}-${mood}.svg`, width: 512, height: 512, kind: 'boss',
      note: `${b.name}: cara "${mood}", fondo transparente`, color: b.color, mood, title: b.name,
    })),
  ),
  ...BOSSES.map((b): ImageAsset => ({
    key: stageKey(b.id), file: `stages/${b.id}.svg`, width: 1280, height: 720, kind: 'stage',
    note: `Escenario de ${b.name}: ${b.stage}`, colors: b.stageColors, title: b.stage,
  })),
  {
    key: 'ui-hand', file: 'ui/hand.svg', width: 760, height: 260, kind: 'ui',
    note: 'Mano del jugador (primera persona) sosteniendo las cartas desde abajo', title: 'Mano',
  },
  {
    key: 'ui-title', file: 'ui/title.svg', width: 1280, height: 720, kind: 'stage',
    note: 'Fondo de menús e historia (sin texto)', colors: [0x1b2a3a, 0x3b6fb6],
  },
];

export const SOUNDS: SoundAsset[] = [
  ...BOSSES.flatMap((b) =>
    MOODS.map((mood): SoundAsset => ({
      key: voiceKey(b.id, mood), file: `voice/${b.id}-${mood}.mp3`,
      note: `${b.name}: voz sin palabras, "${mood}" (risa / gruñido / suspiro / "hmm"), 0.5–1.5 s`,
    })),
  ),
  ...['play', 'select', 'invalid', 'flip', 'deal', 'win', 'lose'].map((s): SoundAsset => ({
    key: `sfx-${s}`, file: `sfx/${s}.mp3`, note: `Efecto: ${s}`,
  })),
  { key: 'music-menu', file: 'music/menu.mp3', note: 'Música de menús (loop)' },
  { key: 'music-match', file: 'music/match.mp3', note: 'Música de partida (loop, con energía)' },
];
