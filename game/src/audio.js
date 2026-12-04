// Self-made sounds, nothing more than the Web Audio oscillator: a soft blip when a scan
// ticks, a two-note chime when a discovery lands, a low thud on a hull hit, and a short
// fanfare when the survey is complete. No audio files, no network. M toggles it.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, seconds, type, gain, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    scanTick() {
      tone(1180, 0.07, 'sine', 0.05);
    },
    discovery() {
      tone(523.25, 0.16, 'sine', 0.09);
      tone(783.99, 0.28, 'sine', 0.09, 0.11);
    },
    collect() {
      tone(880, 0.09, 'triangle', 0.06);
    },
    hit() {
      tone(110, 0.22, 'sawtooth', 0.12);
    },
    dock() {
      tone(392, 0.12, 'sine', 0.07);
      tone(587.33, 0.2, 'sine', 0.07, 0.09);
    },
    complete() {
      tone(523.25, 0.18, 'sine', 0.1);
      tone(659.25, 0.18, 'sine', 0.1, 0.14);
      tone(783.99, 0.18, 'sine', 0.1, 0.28);
      tone(1046.5, 0.4, 'sine', 0.1, 0.42);
    },
  };
}
