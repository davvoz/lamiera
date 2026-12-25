import type { AudioEngine } from './AudioEngine';

const CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 59, 64], [55, 59, 62, 65]];
const SCALE = [69, 72, 74, 76, 79, 81];
const BEAT = 60 / 74;
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Musica che la radio inventa da sola: giro lento, batteria morbida, una melodia che non si ripete. */
export class RadioMusic {
  private next = 0;
  private beat = 0;
  private melody = 2;
  constructor(private readonly audio: AudioEngine) {}

  update(volume: number): void {
    if (!this.audio.running || volume < 0.03) { this.next = 0; return; }
    if (this.next < this.audio.time) this.next = this.audio.time + 0.06;
    while (this.next < this.audio.time + 0.25) {
      this.schedule(this.next, volume);
      this.next += BEAT / 2;
      this.beat += 1;
    }
  }

  private schedule(at: number, volume: number): void {
    const step = this.beat % 8;
    const chord = CHORDS[Math.floor(this.beat / 8) % CHORDS.length];
    if (step === 0) chord.forEach((note, i) => this.audio.note('triangle', hz(note), at + i * 0.018, BEAT * 3.7, 0.055 * volume, 950, 0.06));
    if (step === 0 || step === 5) this.audio.note('sine', hz(chord[0] - 12), at, BEAT * 0.9, 0.16 * volume, 420);
    if (step === 0 || step === 3) this.audio.note('sine', 58, at, 0.16, 0.3 * volume, 200);
    if (step === 2 || step === 6) this.audio.hiss(at, 0.11, 0.055 * volume, 2100);
    this.audio.hiss(at, 0.03, 0.02 * volume, 7000);
    if (Math.random() > 0.48) return;
    this.melody = Math.min(SCALE.length - 1, Math.max(0, this.melody + Math.floor(Math.random() * 3) - 1));
    this.audio.note('triangle', hz(SCALE[this.melody]), at, BEAT * 1.1, 0.085 * volume, 1700);
  }
}

/** Accordi pizzicati quando il giocatore suona la chitarra. */
export class Strummer {
  private timer = 0;
  private step = 0;
  constructor(private readonly audio: AudioEngine) {}
  update(playing: boolean, dt: number): void {
    if (!playing) { this.timer = 0; return; }
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 0.27;
    const chord = CHORDS[Math.floor(this.step / 8) % CHORDS.length];
    const high = this.step % 3 === 0 ? 12 : 0;
    const note = this.step % 8 === 0 ? chord[0] - 12 : chord[(this.step * 3) % 4] + high;
    this.audio.note('sawtooth', hz(note), this.audio.time + 0.01, 1.1, 0.13, 1500, 0.004);
    this.step += 1;
  }
}
