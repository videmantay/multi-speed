/**
 * Capa de sonido. Dos "buses" con volumen propio: música y efectos.
 * Por ahora los efectos se sintetizan con WebAudio (sin archivos);
 * después se reemplazan por samples sin tocar el resto del juego.
 */
type Sfx = 'play' | 'invalid' | 'flip' | 'win' | 'lose' | 'select';

class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  sfxVolume = 0.5;
  musicVolume = 0.3;
  muted = false;

  /** Debe llamarse desde un gesto del usuario (el navegador lo exige). */
  unlock() {
    if (this.ctx) return void this.ctx.resume();
    this.ctx = new AudioContext();
    this.sfxBus = this.ctx.createGain();
    this.musicBus = this.ctx.createGain();
    this.sfxBus.connect(this.ctx.destination);
    this.musicBus.connect(this.ctx.destination);
    this.applyVolumes();
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.sfxBus || !this.musicBus) return;
    this.sfxBus.gain.value = this.muted ? 0 : this.sfxVolume;
    this.musicBus.gain.value = this.muted ? 0 : this.musicVolume;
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
    switch (name) {
      case 'play': return this.tone(660, 0, 0.12);
      case 'select': return this.tone(880, 0, 0.05, 'sine');
      case 'invalid': return this.tone(160, 0, 0.2, 'square');
      case 'flip': this.tone(440, 0, 0.1); return this.tone(550, 0.08, 0.12);
      case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.12, 0.25)); return;
      case 'lose': [392, 330, 262].forEach((f, i) => this.tone(f, i * 0.15, 0.3)); return;
    }
  }
}

export const AudioManager = new AudioManagerImpl();
