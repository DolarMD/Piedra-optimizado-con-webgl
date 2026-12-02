import type { SimulationAudioEvents, WeatherKind } from './types';

export class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private weatherBuffer: AudioBuffer | null = null;
  private ambientSrc: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;
  private currentWeatherMode: WeatherKind | 'off' = 'off';
  private muted = false;
  private masterVolume = 0.85;
  private resumePending = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (m) {
      this.silenceAmbient();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public getVolume(): number {
    return this.masterVolume;
  }

  public setVolume(v: number): void {
    this.masterVolume = Math.max(0, Math.min(1, v));
  }

  public warmUp(): void {
    this.ensureCtx(true);
  }

  private ensureCtx(allowCreate = false): AudioContext | null {
    if (this.muted || this.masterVolume <= 0.005 || typeof window === 'undefined') return null;
    if (!this.ctx) {
      if (!allowCreate) return null;
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state !== 'running') {
      if (allowCreate && this.ctx.state === 'suspended' && !this.resumePending) {
        this.resumePending = true;
        void this.ctx.resume().finally(() => {
          this.resumePending = false;
        });
      }
      return null;
    }
    if (!this.noiseBuffer) {
      const len = Math.floor(this.ctx.sampleRate * 0.25);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  private ensureWeatherBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.weatherBuffer) {
      const len = Math.floor(ctx.sampleRate * 1.0);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.08 * white) / 1.08;
        data[i] = lastOut * 2.8;
      }
      this.weatherBuffer = buf;
    }
    return this.weatherBuffer;
  }

  private silenceAmbient(): void {
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    }
    this.currentWeatherMode = 'off';
  }

  public updateWeatherAudio(weather: WeatherKind, active: boolean): void {
    if (!active || this.muted || this.masterVolume <= 0.005 || (weather !== 'rain' && weather !== 'breeze')) {
      this.silenceAmbient();
      return;
    }
    if (!this.ctx || this.ctx.state !== 'running') {
      return;
    }
    const ctx = this.ctx;
    if (!this.ambientSrc || !this.ambientFilter || !this.ambientGain) {
      const src = ctx.createBufferSource();
      src.buffer = this.ensureWeatherBuffer(ctx);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.ambientSrc = src;
      this.ambientFilter = filter;
      this.ambientGain = gain;
    }

    const now = ctx.currentTime;
    if (weather === 'rain') {
      if (this.currentWeatherMode !== 'rain') {
        this.ambientFilter.type = 'lowpass';
        this.ambientFilter.frequency.setTargetAtTime(1250, now, 0.25);
        this.ambientFilter.Q.setTargetAtTime(0.7, now, 0.25);
      }
      this.ambientGain.gain.setTargetAtTime(0.085 * this.masterVolume, now, 0.3);
      this.currentWeatherMode = 'rain';
    } else {
      if (this.currentWeatherMode !== 'breeze') {
        this.ambientFilter.type = 'bandpass';
        this.ambientFilter.frequency.setTargetAtTime(480, now, 0.25);
        this.ambientFilter.Q.setTargetAtTime(0.85, now, 0.25);
      }
      this.ambientGain.gain.setTargetAtTime(0.042 * this.masterVolume, now, 0.35);
      this.currentWeatherMode = 'breeze';
    }
  }

  public playEvents(events: SimulationAudioEvents): void {
    if (this.muted || this.masterVolume <= 0.005) return;

    if (events.dashed) {
      this.playDashSwoosh();
    }
    if (events.startedSwing) {
      this.playSwingWhoosh();
    }
    if (events.grassCutCount > 0) {
      this.playGrassSnip(events.grassCutCount);
    }
    if (events.treeHit) {
      this.playWoodChop();
    }
    if (events.treeFelled) {
      this.playTreeFell();
    }
    if (events.stoneHit) {
      this.playStoneClink();
    }
    if (events.stoneMined) {
      this.playStoneBreak();
    }
    if (events.placedStructure) {
      this.playPlaceThump();
    }
    if (events.ateFood) {
      this.playEatFood();
    }
    if (events.buffApplied) {
      this.playBuffApplied();
    }
    if (events.monsterHit) {
      this.playMonsterHit(events.hitComboCount);
    }
    if (events.monsterKilled) {
      this.playMonsterKilled();
    }
    if (events.playerHurt) {
      this.playPlayerHurt();
    }
    if (events.itemPicked) {
      this.playPickupChime(events.pickupComboCount);
    }
    if (events.recipeUnlocked) {
      this.playRecipeUnlocked();
    }
    if (events.stepped) {
      this.playSoftThud(108 + Math.random() * 20, 0.032, 0.022);
    }
    if (events.sheepSheared) {
      this.playGrassSnip(2);
    }
    if (events.birdStartled) {
      this.playBirdFlutter();
    }
    if (events.eggLaid) {
      this.playEggPop();
    }
    if (events.animalHit) {
      this.playAnimalHit();
    }
    if (events.animalKilled) {
      this.playAnimalKilled();
    }
    if (events.fishCast) {
      this.playFishCast();
    }
    if (events.fishBite) {
      this.playFishBite();
    }
    if (events.fishCaught) {
      this.playFishCatch();
    }
    if (events.foxGuided) {
      this.playFoxGuide();
    }
    if (events.honeyHarvested) {
      this.playHoneyHarvest();
    }
    if (events.bowShot) {
      this.playBowShot();
    }
    if (events.magicCast) {
      this.playMagicCast();
    }
    if (events.crateOpened) {
      this.playCraftSuccess();
    }
    if (events.unpetrifiedNpc) {
      this.playCraftSuccess();
    }
    if (events.tetherChanged) {
      this.playPlaceThump();
    }
    if (events.bossSummonStart) {
      this.playBossSummonStart();
    }
    if (events.bossAwakened) {
      this.playBossAwakened();
    }
    if (events.bossFlashTelegraph) {
      this.playBossFlashTelegraph();
    }
    if (events.bossSlam) {
      this.playBossSlam();
    }
    if (events.bossDefeated) {
      this.playBossDefeated();
    }
    if (events.starvePulse) {
      this.playStarvePulse();
    }
    if (events.petTameStep) {
      this.playPetTameStep();
    }
    if (events.petTamed) {
      this.playPetTamed();
    }
    if (events.petHurt) {
      this.playPetHurt();
    }
  }

  public playUiOpen(): void {
    const ctx = this.ensureCtx(true);
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 440, 'triangle', now, 0.09, 0.05);
    this.tone(ctx, 587.33, 'triangle', now + 0.04, 0.11, 0.05);
  }

  public playCraftSuccess(): void {
    const ctx = this.ensureCtx(true);
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 523.25, 'triangle', now, 0.1, 0.07);
    this.tone(ctx, 659.25, 'triangle', now + 0.06, 0.12, 0.07);
    this.tone(ctx, 783.99, 'sine', now + 0.12, 0.18, 0.08);
  }

  public playPlaceStructure(): void {
    this.playPlaceThump();
  }

  public playEatFood(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 360, 'triangle', now, 0.06, 0.06);
    this.tone(ctx, 490, 'sine', now + 0.07, 0.09, 0.065);
  }

  private playSwingWhoosh(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(340, now + 0.05);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.16);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.26);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055 * this.masterVolume, now + 0.11);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.28);
  }

  private playWoodChop(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 185, 'triangle', now, 0.07, 0.08);
    this.tone(ctx, 125, 'sine', now + 0.02, 0.08, 0.06);
  }

  private playTreeFell(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 220, 'triangle', now, 0.12, 0.08);
    this.tone(ctx, 145, 'triangle', now + 0.08, 0.18, 0.08);
    this.tone(ctx, 523.25, 'sine', now + 0.14, 0.15, 0.05);
  }

  private playStoneClink(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 1280, 'sine', now, 0.08, 0.06);
    this.tone(ctx, 1920, 'triangle', now, 0.05, 0.04);
  }

  private playStoneBreak(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 980, 'triangle', now, 0.07, 0.07);
    this.tone(ctx, 260, 'triangle', now + 0.04, 0.12, 0.07);
  }

  private playPlaceThump(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 280, 'triangle', now, 0.07, 0.07);
    this.tone(ctx, 420, 'sine', now + 0.03, 0.08, 0.05);
  }

  private playMonsterHit(combo = 1): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const ratio = Math.pow(2, Math.min(6, Math.max(0, combo - 1)) / 15);
    this.tone(ctx, 300 * ratio, 'square', now, 0.06, 0.045);
    this.tone(ctx, 215 * ratio, 'triangle', now + 0.03, 0.08, 0.06);
  }

  private playMonsterKilled(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 392, 'triangle', now, 0.08, 0.07);
    this.tone(ctx, 587.33, 'sine', now + 0.05, 0.13, 0.07);
  }

  private playPlayerHurt(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 190, 'sawtooth', now, 0.09, 0.06);
    this.tone(ctx, 130, 'triangle', now + 0.05, 0.14, 0.07);
  }

  private playPickupChime(combo = 1): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const step = Math.min(9, Math.max(0, combo - 1));
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
    const freq = 659.25 * Math.pow(2, scale[step] / 12);
    this.tone(ctx, freq, 'sine', now, 0.1, 0.055);
  }

  public playDashSwoosh(): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.14);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.065 * this.masterVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.16);
    this.tone(ctx, 260, 'triangle', now, 0.08, 0.035);
  }

  public playRecipeUnlocked(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 523.25, 'triangle', now, 0.08, 0.055);
    this.tone(ctx, 659.25, 'triangle', now + 0.07, 0.09, 0.06);
    this.tone(ctx, 783.99, 'sine', now + 0.14, 0.11, 0.065);
    this.tone(ctx, 1046.5, 'sine', now + 0.21, 0.18, 0.065);
  }

  public playBuffApplied(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 440, 'sine', now, 0.08, 0.045);
    this.tone(ctx, 659.25, 'sine', now + 0.06, 0.12, 0.05);
  }

  private playGrassSnip(count: number): void {
    const ctx = this.ensureCtx();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1850 + Math.random() * 450, now);

    const gain = ctx.createGain();
    const vol = Math.min(0.08, 0.038 + count * 0.01) * this.masterVolume;
    gain.gain.setValueAtTime(Math.max(0.001, vol), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.09);
  }

  private playSoftThud(freq: number, dur: number, vol: number): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, freq, 'triangle', now, dur, vol);
  }

  private playBirdFlutter(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 1320, 'sine', now, 0.045, 0.028);
    this.tone(ctx, 1680, 'sine', now + 0.04, 0.04, 0.024);
    this.tone(ctx, 1480, 'triangle', now + 0.08, 0.05, 0.022);
  }

  private playEggPop(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 420, 'sine', now, 0.045, 0.032);
    this.tone(ctx, 640, 'triangle', now + 0.035, 0.055, 0.03);
  }

  private playAnimalHit(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 290, 'triangle', now, 0.07, 0.055);
    this.tone(ctx, 210, 'sine', now + 0.03, 0.08, 0.045);
  }

  private playAnimalKilled(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 340, 'triangle', now, 0.08, 0.06);
    this.tone(ctx, 480, 'sine', now + 0.05, 0.11, 0.05);
  }

  private playFishCast(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 520, 'sine', now, 0.06, 0.045);
    this.tone(ctx, 240, 'triangle', now + 0.09, 0.08, 0.04);
  }

  private playFishBite(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 740, 'sine', now, 0.05, 0.065);
    this.tone(ctx, 987.77, 'sine', now + 0.05, 0.09, 0.06);
  }

  private playFishCatch(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 523.25, 'triangle', now, 0.07, 0.06);
    this.tone(ctx, 659.25, 'triangle', now + 0.06, 0.08, 0.06);
    this.tone(ctx, 880, 'sine', now + 0.12, 0.14, 0.07);
  }

  public playFoxGuide(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 659.25, 'sine', now, 0.07, 0.05);
    this.tone(ctx, 880, 'sine', now + 0.06, 0.1, 0.05);
  }

  public playHoneyHarvest(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 493.88, 'triangle', now, 0.06, 0.05);
    this.tone(ctx, 659.25, 'sine', now + 0.05, 0.1, 0.055);
  }

  private playBowShot(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 290, 'triangle', now, 0.05, 0.06);
    this.tone(ctx, 520, 'sine', now + 0.015, 0.06, 0.045);
  }

  private playMagicCast(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 587.33, 'sine', now, 0.07, 0.055);
    this.tone(ctx, 880, 'triangle', now + 0.03, 0.11, 0.05);
  }

  private playBossSummonStart(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 196, 'triangle', now, 0.25, 0.08);
    this.tone(ctx, 293.66, 'sine', now + 0.12, 0.28, 0.07);
    this.tone(ctx, 392, 'sine', now + 0.26, 0.35, 0.065);
  }

  private playBossAwakened(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 110, 'sawtooth', now, 0.32, 0.09);
    this.tone(ctx, 220, 'triangle', now + 0.05, 0.36, 0.085);
    this.tone(ctx, 440, 'sine', now + 0.12, 0.42, 0.075);
  }

  private playBossFlashTelegraph(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 523.25, 'sine', now, 0.16, 0.07);
    this.tone(ctx, 783.99, 'sine', now + 0.08, 0.24, 0.075);
    this.tone(ctx, 1046.5, 'triangle', now + 0.18, 0.28, 0.065);
  }

  private playBossSlam(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 98, 'sawtooth', now, 0.22, 0.1);
    this.tone(ctx, 65.4, 'triangle', now + 0.03, 0.26, 0.1);
  }

  private playBossDefeated(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 392, 'triangle', now, 0.16, 0.08);
    this.tone(ctx, 493.88, 'triangle', now + 0.12, 0.18, 0.08);
    this.tone(ctx, 587.33, 'sine', now + 0.24, 0.24, 0.085);
    this.tone(ctx, 783.99, 'sine', now + 0.38, 0.45, 0.09);
  }

  private playStarvePulse(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Low hollow heartbeat / stomach pang double-thump
    this.tone(ctx, 72, 'triangle', now, 0.14, 0.085);
    this.tone(ctx, 54, 'sine', now + 0.02, 0.16, 0.09);
    this.tone(ctx, 64, 'triangle', now + 0.18, 0.13, 0.07);
    this.tone(ctx, 48, 'sine', now + 0.2, 0.18, 0.075);
  }

  public playPetTameStep(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 523.25, 'sine', now, 0.07, 0.05);
    this.tone(ctx, 659.25, 'triangle', now + 0.055, 0.09, 0.048);
  }

  public playPetTamed(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 523.25, 'triangle', now, 0.08, 0.06);
    this.tone(ctx, 659.25, 'triangle', now + 0.065, 0.09, 0.06);
    this.tone(ctx, 783.99, 'sine', now + 0.13, 0.12, 0.065);
    this.tone(ctx, 1046.5, 'sine', now + 0.2, 0.18, 0.07);
  }

  private playPetHurt(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 260, 'triangle', now, 0.065, 0.05);
    this.tone(ctx, 185, 'sine', now + 0.03, 0.075, 0.042);
  }

  private tone(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    startTime: number,
    dur: number,
    vol: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(Math.max(0.001, vol * this.masterVolume), startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.01);
  }
}
