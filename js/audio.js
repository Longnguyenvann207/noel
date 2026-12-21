/**
 * Bộ phát nhạc hộp nhạc Giáng Sinh bằng Web Audio API (không phụ thuộc file MP3 bên ngoài).
 */

const NOTES = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  REST: 0,
};

const MELODIES = {
  'we-wish': {
    bpm: 132,
    seq: [
      ['G4', 1], ['C5', 1], ['C5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5], ['A4', 1], ['A4', 1],
      ['A4', 1], ['D5', 1], ['D5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 1], ['G4', 1],
      ['G4', 1], ['E5', 1], ['E5', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 1], ['A4', 1],
      ['G4', 0.5], ['G4', 0.5], ['A4', 1], ['D5', 1], ['B4', 1], ['C5', 2],
    ],
  },
  'jingle-bells': {
    bpm: 144,
    seq: [
      ['E5', 1], ['E5', 1], ['E5', 2],
      ['E5', 1], ['E5', 1], ['E5', 2],
      ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 3], ['REST', 1],
      ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
      ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
      ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
    ],
  },
  'silent-night': {
    bpm: 92,
    seq: [
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
      ['D5', 2], ['D5', 1], ['B4', 3],
      ['C5', 2], ['C5', 1], ['G4', 3],
      ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1],
      ['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3],
    ],
  },
};

export class MusicBoxPlayer {
  constructor() {
    this.ctx = null;
    this.timer = null;
    this.playing = false;
    this.currentTrack = 'none';
    this.noteIndex = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, durationSec) {
    const ctx = this.ctx;
    if (!ctx || !freq) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.08, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.28, durationSec * 1.1));

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + Math.max(0.32, durationSec * 1.15));
    harmonic.stop(now + Math.max(0.32, durationSec * 1.15));
  }

  start(trackId) {
    this.stop();
    if (!trackId || trackId === 'none' || !MELODIES[trackId]) {
      return false;
    }
    const ctx = this.ensureContext();
    if (!ctx) return false;

    this.currentTrack = trackId;
    this.playing = true;
    this.noteIndex = 0;

    const step = () => {
      if (!this.playing) return;
      const melody = MELODIES[this.currentTrack];
      const [noteName, beats] = melody.seq[this.noteIndex % melody.seq.length];
      const beatSec = 60 / melody.bpm;
      const durationSec = beats * beatSec;

      this.playTone(NOTES[noteName] || 0, durationSec);
      this.noteIndex += 1;
      this.timer = window.setTimeout(step, durationSec * 1000);
    };

    step();
    return true;
  }

  stop() {
    this.playing = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }

  isPlaying() {
    return this.playing;
  }
}
