// Synthesised WebAudio bleeps for every garden action: no audio assets, just
// short oscillator notes. The context is created on the first user gesture so
// browsers allow it; shot mode never calls it.

export function createAudio() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  /** Play one short note: frequency in Hz, length in seconds, waveform, gain. */
  function blip(frequency, seconds, type, gain) {
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const oscillator = ctx.createOscillator();
      const amp = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      amp.gain.setValueAtTime(gain, ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
      oscillator.connect(amp).connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + seconds);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    plant() { blip(320, 0.09, 'triangle', 0.12); blip(480, 0.07, 'triangle', 0.08); },
    water() { blip(880, 0.12, 'sine', 0.1); blip(660, 0.16, 'sine', 0.08); },
    harvest() { blip(523, 0.08, 'triangle', 0.12); blip(659, 0.08, 'triangle', 0.12); blip(784, 0.14, 'triangle', 0.12); },
    buy() { blip(740, 0.07, 'square', 0.05); blip(988, 0.1, 'square', 0.05); },
    error() { blip(160, 0.15, 'sawtooth', 0.06); },
    dayEnd() { blip(392, 0.12, 'triangle', 0.1); blip(523, 0.12, 'triangle', 0.1); blip(659, 0.2, 'triangle', 0.1); },
    rain() { blip(1200, 0.2, 'sine', 0.04); },
  };
}
