/**
 * Capa de sonido. Tres "buses" con volumen propio: música, efectos y voces.
 * Si existe un archivo para un sonido (ver src/assets/list.ts) se usa;
 * si no, se sintetiza con WebAudio. Así el juego suena desde el primer día
 * y los archivos reales se agregan sin tocar el resto del código.
 */
import type { Mood } from '../core/mood';
import { SOUNDS, voiceKey } from '../assets/list';
import { assetUrl } from '../assets/manifest';

type Sfx = 'play' | 'invalid' | 'flip' | 'win' | 'lose' | 'select' | 'deal';

/** Tiempo mínimo entre voces del jefe (ms), para que no hable encima de sí mismo. */
const VOICE_GAP = 3000;

class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private voiceBus: GainNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private musicNode: AudioBufferSourceNode | null = null;
  private musicKey: string | null = null;
  private lastVoice = -Infinity;
  sfxVolume = 0.5;
  musicVolume = 0.3;
  voiceVolume = 0.7;
  muted = false;

  /** Debe llamarse desde un gesto del usuario (el navegador lo exige). */
  unlock() {
    if (this.ctx) return void this.ctx.resume();
    this.ctx = new AudioContext();
    const bus = () => {
      const g = this.ctx!.createGain();
      g.connect(this.ctx!.destination);
      return g;
    };
    this.sfxBus = bus();
    this.musicBus = bus();
    this.voiceBus = bus();
    this.applyVolumes();
    void this.loadFiles();
  }

  /** Decodifica los archivos de sonido que existan. Los que faltan se sintetizan. */
  private async loadFiles() {
    await Promise.all(
      SOUNDS.map(async (s) => {
        const url = assetUrl(s.file);
        if (!url || !this.ctx) return;
        try {
          const data = await (await fetch(url)).arrayBuffer();
          this.buffers.set(s.key, await this.ctx.decodeAudioData(data));
        } catch {
          /* archivo dañado: se queda el sintetizado */
        }
      }),
    );
    // Si ya se pidió música antes de que cargara, arrancarla ahora.
    if (this.musicKey && !this.musicNode) this.music(this.musicKey);
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.sfxBus || !this.musicBus || !this.voiceBus) return;
    this.sfxBus.gain.value = this.muted ? 0 : this.sfxVolume;
    this.musicBus.gain.value = this.muted ? 0 : this.musicVolume;
    this.voiceBus.gain.value = this.muted ? 0 : this.voiceVolume;
  }

  private playBuffer(key: string, bus: GainNode | null, loop = false): AudioBufferSourceNode | null {
    const buf = this.buffers.get(key);
    if (!buf || !this.ctx || !bus) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = loop;
    src.connect(bus);
    src.start();
    return src;
  }

  private tone(freq: number, start: number, dur: number, type: OscillatorType = 'triangle') {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.6, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  sfx(name: Sfx) {
    if (this.playBuffer(`sfx-${name}`, this.sfxBus)) return;
    switch (name) {
      case 'play': return this.tone(660, 0, 0.12);
      case 'deal': return this.tone(1200, 0, 0.04, 'sine');
      case 'select': return this.tone(880, 0, 0.05, 'sine');
      case 'invalid': return this.tone(160, 0, 0.2, 'square');
      case 'flip': this.tone(440, 0, 0.1); return this.tone(550, 0.08, 0.12);
      case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.12, 0.25)); return;
      case 'lose': [392, 330, 262].forEach((f, i) => this.tone(f, i * 0.15, 0.3)); return;
    }
  }

  /** Música en loop. Sin archivo, no suena nada. */
  music(key: string | null) {
    if (this.musicKey === key && this.musicNode) return;
    this.musicNode?.stop();
    this.musicNode = null;
    this.musicKey = key;
    if (key) this.musicNode = this.playBuffer(key, this.musicBus, true);
  }

  /**
   * Voz sin palabras de un jefe. `pitch` (Hz) le da su tono a la voz sintetizada.
   * `force` ignora la espera entre voces (p. ej. al final de la partida).
   */
  voice(bossId: string, mood: Mood, pitch: number, force = false) {
    if (!this.ctx) return;
    const now = performance.now();
    if (!force && now - this.lastVoice < VOICE_GAP) return;
    this.lastVoice = now;
    if (this.playBuffer(voiceKey(bossId, mood), this.voiceBus)) return;
    this.gibberish(mood, pitch);
  }

  /** Una sílaba "hablada": oscilador + filtro de formante + curva de tono. */
  private syllable(f0: number, f1: number, start: number, dur: number, type: OscillatorType, formant: number, vol = 0.5) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    filter.type = 'bandpass';
    filter.frequency.value = formant;
    filter.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filter).connect(g).connect(this.voiceBus!);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private gibberish(mood: Mood, p: number) {
    const r = () => 0.9 + Math.random() * 0.2;
    switch (mood) {
      case 'laugh': // "ja-ja-ja-ja-ja", sube y baja
        for (let i = 0; i < 5; i++) {
          const f = p * (1.5 - Math.abs(i - 1.5) * 0.12) * r();
          this.syllable(f, f * 0.85, i * 0.13, 0.1, 'sawtooth', 1100);
        }
        return;
      case 'angry': // gruñido grave
        for (let i = 0; i < 3; i++) {
          const f = p * 0.7 * r();
          this.syllable(f, f * 0.8, i * 0.2, 0.18, 'square', 600, 0.4);
        }
        return;
      case 'sad': // suspiro que cae
        this.syllable(p * 1.1, p * 0.6, 0, 0.55, 'triangle', 800);
        this.syllable(p * 0.8, p * 0.5, 0.6, 0.6, 'triangle', 700, 0.35);
        return;
      case 'neutral': // "bla-bla-bla" con entonación
        for (let i = 0; i < 4; i++) {
          const f = p * r() * (i === 3 ? 1.2 : 1);
          this.syllable(f, f * (0.9 + Math.random() * 0.25), i * 0.14, 0.11, 'sawtooth', 900 + Math.random() * 600);
        }
        return;
    }
  }
}

export const AudioManager = new AudioManagerImpl();
