// Bộ tổng hợp âm thanh thích ứng (Adaptive Web Audio Engine) cho Bộ Đội Hành Quân
// Hỗ trợ: Nhạc nền thay đổi theo diễn biến, tự động giảm nhạc khi có lời thoại (Ducking),
// hiệu ứng đồng bộ từng sự kiện và bộ nén âm lượng êm dịu khi chơi nhiều lượt.

class MarchAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.rainNode = null;
    this.rainGain = null;

    this.bgmEnabled = true;
    this.sfxEnabled = true;
    this.isPlayingBgm = false;
    this.bgmMood = 'march'; // 'march' | 'rain' | 'suspense' | 'victory'
    this.stepTimer = null;
    this.beatIndex = 0;
    this.duckTimeout = null;
    this.isDucked = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Compressor mềm giúp âm thanh không bao giờ bị chói tai khi chơi nhiều lượt
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      compressor.attack.setValueAtTime(0.01, this.ctx.currentTime);
      compressor.release.setValueAtTime(0.2, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.72, this.ctx.currentTime);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(this.bgmEnabled ? 0.24 : 0, this.ctx.currentTime);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.sfxEnabled ? 0.52 : 0, this.ctx.currentTime);

      this.bgmGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(compressor);
      compressor.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setBgmEnabled(enabled) {
    this.bgmEnabled = enabled;
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain) return;
    const target = enabled ? (this.isDucked ? 0.08 : 0.24) : 0;
    this.bgmGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = enabled;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.sfxGain.gain.setTargetAtTime(enabled ? 0.52 : 0, ctx.currentTime, 0.05);
    if (!enabled) this.stopRainAmbience();
  }

  // Giảm nhẹ nhạc nền khi có lời thoại / hiệu lệnh quan trọng (Audio Ducking)
  duckBgm(durationMs = 1700) {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmGain || !this.bgmEnabled) return;
    this.isDucked = true;
    this.bgmGain.gain.setTargetAtTime(0.08, ctx.currentTime, 0.08);
    if (this.duckTimeout) clearTimeout(this.duckTimeout);
    this.duckTimeout = setTimeout(() => {
      this.isDucked = false;
      if (this.ctx && this.bgmGain && this.bgmEnabled) {
        this.bgmGain.gain.setTargetAtTime(0.24, this.ctx.currentTime, 0.18);
      }
    }, durationMs);
  }

  setMood(mood) {
    if (this.bgmMood === mood) return;
    this.bgmMood = mood;
    if (this.isPlayingBgm) {
      this.stopBgmLoop();
      this.startBgmLoop();
    }
  }

  startBgmLoop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopBgmLoop();
    this.isPlayingBgm = true;
    this.beatIndex = 0;

    // Giai điệu hành quân vui tươi, trong sáng (C Major / Pentatonic)
    const marchMelody = [
      523.25, 0, 523.25, 659.25, 783.99, 0, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99, 880.0, 0, 783.99, 0,
      659.25, 0, 783.99, 880.0, 1046.5, 0, 880.0, 783.99,
      659.25, 587.33, 523.25, 587.33, 523.25, 0, 0, 0,
    ];
    const marchBass = [
      130.81, 196.0, 130.81, 196.0, 174.61, 130.81, 196.0, 146.83,
      130.81, 196.0, 164.81, 196.0, 174.61, 220.0, 196.0, 146.83,
    ];

    // Giai điệu đi trong mưa / leo dốc: chậm hơn, hơi căng nhẹ nhưng giàu tinh thần
    const rainMelody = [
      440.0, 0, 523.25, 493.88, 440.0, 0, 392.0, 0,
      349.23, 392.0, 440.0, 523.25, 493.88, 0, 440.0, 0,
    ];

    // Giai điệu ống nhòm tìm kiếm: pizzicato hồi hộp vui nhộn
    const suspenseMelody = [
      261.63, 0, 311.13, 0, 349.23, 369.99, 349.23, 0,
      261.63, 0, 311.13, 0, 392.0, 0, 349.23, 0,
    ];

    const tempoMs =
      this.bgmMood === 'march' ? 235 : this.bgmMood === 'rain' ? 295 : 250;

    const tick = () => {
      if (!this.isPlayingBgm || !this.ctx) return;
      const now = this.ctx.currentTime;

      if (this.bgmEnabled && this.bgmMood !== 'victory') {
        if (this.bgmMood === 'march') {
          const note = marchMelody[this.beatIndex % marchMelody.length];
          const bass = marchBass[this.beatIndex % marchBass.length];
          if (note > 0) this._playBgmTone(note, now, 0.18, 'triangle', 0.32);
          if (this.beatIndex % 2 === 0) {
            this._playBgmTone(bass, now, 0.16, 'sine', 0.35);
            this._playSnareBrush(now, this.beatIndex % 4 === 0 ? 0.16 : 0.09);
          }
        } else if (this.bgmMood === 'rain') {
          const note = rainMelody[this.beatIndex % rainMelody.length];
          if (note > 0) this._playBgmTone(note, now, 0.25, 'sine', 0.26);
          if (this.beatIndex % 2 === 0) {
            this._playBgmTone(110.0, now, 0.22, 'sine', 0.22);
          }
        } else if (this.bgmMood === 'suspense') {
          const note = suspenseMelody[this.beatIndex % suspenseMelody.length];
          if (note > 0) this._playBgmTone(note, now, 0.11, 'triangle', 0.34);
          if (this.beatIndex % 2 === 1) {
            this._playSnareBrush(now, 0.06);
          }
        }
      }

      this.beatIndex += 1;
      this.stepTimer = setTimeout(tick, tempoMs);
    };

    tick();
  }

  stopBgmLoop() {
    this.isPlayingBgm = false;
    if (this.stepTimer) {
      clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
  }

  stopAll() {
    this.stopBgmLoop();
    this.stopRainAmbience();
    if (this.duckTimeout) {
      clearTimeout(this.duckTimeout);
      this.duckTimeout = null;
    }
  }

  _playBgmTone(freq, startTime, duration, type = 'triangle', volume = 0.25) {
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1850, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch (e) {}
  }

  _playSnareBrush(startTime, volume = 0.1) {
    try {
      const len = Math.floor(this.ctx.sampleRate * 0.045);
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, startTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.045);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      src.start(startTime);
    } catch (e) {}
  }

  // Tiếng còi hiệu lệnh xuất phát
  playWhistleStart() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2200, now);
    osc.frequency.linearRampToValueAtTime(2480, now + 0.14);
    osc.frequency.setValueAtTime(2420, now + 0.36);

    lfo.frequency.setValueAtTime(32, now);
    lfoGain.gain.setValueAtTime(70, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
    gain.gain.setValueAtTime(0.22, now + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.46);
    lfo.stop(now + 0.46);
  }

  // Hiệu lệnh thoại / bong bóng hội thoại (kèm ducking nhạc nền)
  playDialoguePop() {
    this.duckBgm(1500);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(460, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.08);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  // Đá lở + tiếng nhảy tránh vui nhộn
  playLandslideAndJump() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Tiếng rền đá lăn nhẹ
    const len = Math.floor(ctx.sampleRate * 0.65);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.32, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    noise.connect(lp);
    lp.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(now);

    // 3 tiếng nhảy "boing" nhỏ
    [0.12, 0.28, 0.44].forEach((offset) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now + offset);
      osc.frequency.exponentialRampToValueAtTime(640, now + offset + 0.11);
      g.gain.setValueAtTime(0.16, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    });
  }

  // Tiếng "TÕM!" té nước + tiếng cười vui nhộn
  playWaterSplash() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Bubble plop
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.22);
    og.gain.setValueAtTime(0.32, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);

    // Splash white noise
    const len = Math.floor(ctx.sampleRate * 0.42);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  // Tiếng cười vui nhộn (khi té nước hoặc cầm ngược bản đồ)
  playPlayfulGiggle() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [520, 660, 580, 740].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.085);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, now + idx * 0.085 + 0.06);
      g.gain.setValueAtTime(0.15, now + idx * 0.085);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.085 + 0.075);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 0.08);
    });
  }

  // Tiếng khỉ rừng kêu trêu đoàn vui nhộn ("ooh-ooh-aah-aah!")
  playMonkeyChatter() {
    this.duckBgm(1800);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chirps = [
      { f1: 620, f2: 980, t: 0.0, d: 0.11 },
      { f1: 680, f2: 1120, t: 0.14, d: 0.11 },
      { f1: 920, f2: 520, t: 0.30, d: 0.14 },
      { f1: 720, f2: 1180, t: 0.48, d: 0.11 },
      { f1: 960, f2: 560, t: 0.62, d: 0.16 },
    ];
    chirps.forEach((c) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(c.f1, now + c.t);
      osc.frequency.exponentialRampToValueAtTime(c.f2, now + c.t + c.d);
      g.gain.setValueAtTime(0.001, now + c.t);
      g.gain.linearRampToValueAtTime(0.22, now + c.t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + c.t + c.d);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + c.t);
      osc.stop(now + c.t + c.d + 0.02);
    });
  }

  // Tiếng uống nước ực ực mát lạnh bên suối
  playWaterDrink() {
    this.duckBgm(1700);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.22, 0.44, 0.68].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const base = 260 + idx * 35;
      osc.frequency.setValueAtTime(base, now + offset);
      osc.frequency.exponentialRampToValueAtTime(base * 1.9, now + offset + 0.09);
      osc.frequency.exponentialRampToValueAtTime(base * 1.15, now + offset + 0.15);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.22, now + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.17);
    });
  }

  // Tiếng sột soạt lá rừng khi cả đoàn cúi bò qua dây leo
  playVineRustle() {
    this.duckBgm(1600);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.55);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, now);
    bp.Q.setValueAtTime(1.2, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  // Mưa rừng êm dịu
  startRainAmbience() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || this.rainNode) return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      d[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = d[i];
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, ctx.currentTime);
    filter.Q.setValueAtTime(0.7, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.5);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start();

    this.rainNode = src;
    this.rainGain = gain;
  }

  stopRainAmbience() {
    if (!this.rainNode || !this.ctx) return;
    try {
      if (this.rainGain) {
        this.rainGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
      }
      const node = this.rainNode;
      setTimeout(() => {
        try {
          node.stop();
        } catch (e) {}
      }, 400);
    } catch (e) {}
    this.rainNode = null;
    this.rainGain = null;
  }

  // Hiệu ứng "Thiếu một đồng chí!" + bật ống nhòm
  playBinocularSting() {
    this.duckBgm(2000);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 415.3, 392, 349.23];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(950, now + i * 0.09);
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      g.gain.setValueAtTime(0.16, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.16);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.18);
    });
  }

  // Hiệu ứng "PỰC!" đứt quai dép cao su
  playSandalSnap() {
    this.duckBgm(1600);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Tiếng bật dây cao su căng rồi đứt
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.18);
    g.gain.setValueAtTime(0.4, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);

    // Kèn buồn hài hước (wah-wah)
    [392, 369.99, 349.23, 311.13].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now + 0.22 + idx * 0.16);
      og.gain.setValueAtTime(0.16, now + 0.22 + idx * 0.16);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.22 + idx * 0.16 + 0.15);
      o.connect(og);
      og.connect(this.sfxGain);
      o.start(now + 0.22 + idx * 0.16);
      o.stop(now + 0.22 + idx * 0.16 + 0.17);
    });
  }

  // Hiệu ứng vỗ tay cả đoàn + kèn chiến thắng rõ ràng
  playApplauseAndVictory() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Kèn chiến thắng (Triumphant Brass Fanfare)
    const fanfare = [
      { f: 523.25, t: 0.0, d: 0.14 },
      { f: 659.25, t: 0.14, d: 0.14 },
      { f: 783.99, t: 0.28, d: 0.18 },
      { f: 1046.5, t: 0.48, d: 0.65 },
      { f: 783.99, t: 0.48, d: 0.65 },
      { f: 659.25, t: 0.48, d: 0.65 },
    ];
    fanfare.forEach((n) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2400, now + n.t);
      g.gain.setValueAtTime(0.001, now + n.t);
      g.gain.linearRampToValueAtTime(0.24, now + n.t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.03);
    });

    // 2. Tiếng vỗ tay nhịp nhàng của cả lớp (synthesized multi-clap crowd)
    for (let c = 0; c < 18; c++) {
      const offset = 0.06 + c * 0.11 + (Math.random() - 0.5) * 0.04;
      const len = Math.floor(ctx.sampleRate * 0.055);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1100 + Math.random() * 700, now + offset);
      const cg = ctx.createGain();
      const fadeEnvelope = c > 12 ? (18 - c) / 6 : 1;
      cg.gain.setValueAtTime(0.22 * fadeEnvelope, now + offset);
      cg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.055);
      src.connect(bp);
      bp.connect(cg);
      cg.connect(this.sfxGain);
      src.start(now + offset);
    }
  }
}

export const marchAudio = new MarchAudioEngine();
