import { type LoopId, LOOPS, SOUNDS, type Tone } from './sounds';

/** Pure synthesis: no audio files. Opened while loading, it stays silent until the player's first gesture. */
export class AudioEngine {
  private context: AudioContext | null = null;
  /** Before the first gesture time stands still: whatever is played would pile up and burst out all at once. */
  private started = false;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private readonly loops = new Map<LoopId, GainNode>();
  private level = 0.7;
  private hushed = false;
  private readonly recent = new Map<string, number>();

  /** Opening the audio device stops the page, for as long as the system takes: better behind the loading screen than at the first click. */
  prepare(): void {
    try { this.open(); } catch (error) { console.warn('Audio not ready yet', error); }
  }

  start(): void {
    this.open();
    this.started = true;
    if (this.context?.state === 'suspended') void this.context.resume();
  }

  private open(): void {
    if (this.context) return;
    const context = new AudioContext();
    this.context = context;
    this.master = context.createGain();
    this.master.gain.value = this.loudness;
    const limiter = context.createDynamicsCompressor();
    this.master.connect(limiter).connect(context.destination);
    this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    (Object.keys(LOOPS) as LoopId[]).forEach((id) => this.addLoop(context, id));
  }

  get volume(): number { return this.level; }
  set volume(v: number) { this.level = v; this.applyLoudness(); }
  /** Silence imposed from outside: the chosen volume stays, and comes back afterwards. */
  set muted(muted: boolean) { this.hushed = muted; this.applyLoudness(); }
  private get loudness(): number { return this.hushed ? 0 : this.level; }
  private applyLoudness(): void { if (this.context) this.master.gain.setTargetAtTime(this.loudness, this.context.currentTime, 0.05); }
  get time(): number { return this.context?.currentTime ?? 0; }
  get running(): boolean { return this.context?.state === 'running'; }

  play(id: string, gain = 1, pitch = 1): void {
    if (!this.context || !this.started || gain < 0.02) return;
    // The same sound repeated at the same instant just becomes noise.
    const now = this.context.currentTime;
    if (now - (this.recent.get(id) ?? -1) < 0.03) return;
    this.recent.set(id, now);
    const spread = pitch * (0.93 + Math.random() * 0.14);
    SOUNDS[id]?.forEach((tone) => this.tone(tone, now + (tone.delay ?? 0), gain, spread));
  }

  /** A single note for the music. */
  note(wave: OscillatorType, frequency: number, at: number, length: number, gain: number, cutoff = 1800, attack = 0.01): void {
    this.tone({ wave, from: frequency, length, gain, attack, filter: 'lowpass', cutoff }, at, 1, 1);
  }
  hiss(at: number, length: number, gain: number, cutoff: number): void { this.tone({ wave: 'noise', from: 0, length, gain, filter: 'highpass', cutoff }, at, 1, 1); }

  setLoop(id: LoopId, amount: number): void {
    const gain = this.loops.get(id);
    if (gain && this.context && this.started) gain.gain.setTargetAtTime(amount * LOOPS[id].gain, this.context.currentTime, 0.3);
  }

  private source(context: AudioContext, wave: OscillatorType | 'noise', frequency: number): AudioBufferSourceNode | OscillatorNode {
    if (wave === 'noise') {
      const node = context.createBufferSource();
      node.buffer = this.noise;
      node.loop = true;
      return node;
    }
    const node = context.createOscillator();
    node.type = wave;
    node.frequency.value = frequency;
    return node;
  }

  private tone(t: Tone, at: number, gain: number, pitch: number): void {
    const { context } = this;
    if (!context) return;
    const source = this.source(context, t.wave, t.from * pitch);
    if (source instanceof OscillatorNode && t.to) source.frequency.exponentialRampToValueAtTime(t.to * pitch, at + t.length);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, t.gain * gain), at + (t.attack ?? 0.004));
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + t.length);
    let tail: AudioNode = source;
    if (t.filter) {
      const filter = context.createBiquadFilter();
      filter.type = t.filter;
      filter.frequency.value = t.cutoff ?? 1000;
      filter.Q.value = t.q ?? 0.7;
      tail = source.connect(filter);
    }
    tail.connect(envelope).connect(this.master);
    source.start(at, t.wave === 'noise' ? Math.random() : undefined);
    source.stop(at + t.length + 0.03);
  }

  private addLoop(context: AudioContext, id: LoopId): void {
    const { wave, pitch, cutoff, q, wobble } = LOOPS[id];
    const source = this.source(context, wave, pitch);
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    filter.Q.value = q;
    const lfo = context.createOscillator();
    const depth = context.createGain();
    lfo.frequency.value = wobble;
    depth.gain.value = cutoff * 0.35;
    lfo.connect(depth).connect(filter.frequency);
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    lfo.start();
    this.loops.set(id, gain);
  }
}
