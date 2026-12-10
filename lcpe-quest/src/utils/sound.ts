let audioCtx: AudioContext | null = null;
let muted = false;

export function setSoundMuted(next: boolean) {
  muted = next;
}

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) {
      audioCtx = new Ctor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainVal = 0.08,
  endFreq?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), ctx.currentTime + duration);
    }
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Ignore Web Audio autoplay restrictions
  }
}

export const sfx = {
  correct() {
    playTone(523.25, 0.11, 'triangle', 0.08);
    setTimeout(() => playTone(659.25, 0.14, 'triangle', 0.08), 80);
  },
  wrong() {
    playTone(210, 0.18, 'sawtooth', 0.05, 130);
  },
  coin() {
    playTone(880, 0.08, 'sine', 0.06, 1175);
  },
  laser() {
    playTone(720, 0.09, 'square', 0.03, 240);
  },
  explosion() {
    playTone(150, 0.16, 'sawtooth', 0.05, 55);
  },
  jump() {
    playTone(290, 0.1, 'triangle', 0.05, 540);
  },
  unlock() {
    playTone(440, 0.1, 'triangle', 0.07);
    setTimeout(() => playTone(554.37, 0.1, 'triangle', 0.07), 70);
    setTimeout(() => playTone(659.25, 0.16, 'triangle', 0.08), 140);
  },
};
