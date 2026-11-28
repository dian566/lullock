// Sound, all of it made here: a soft two-note pad that hums underneath the night and a
// music-box pluck for each dream that settles, both from the Web Audio API — no sound files, no
// network. The pad starts only after the player's first gesture (browsers insist), and its
// volume follows the dimming: as the room darkens, the sound quiets with it, so the session ends
// almost in silence. M toggles it off entirely.
import { SETTLE_NOTES } from './config.js';

export function createAudio() {
  let context = null;
  let master = null;
  let padGain = null;
  let muted = false;
  /** 0 is the bright opening, 1 is the dark end: the pad's loudness follows it. */
  let dim = 0;
  let breathSwell = null;

  function ensure() {
    if (context !== null) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      context = new AC();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      padGain = context.createGain();
      padGain.gain.value = 0;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      filter.Q.value = 0.4;
      padGain.connect(filter);
      filter.connect(master);
      // Two detuned sines a fifth apart, breathing slowly through the filter.
      const lfo = context.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = context.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      for (const [freq, level] of [[110, 0.5], [164.81, 0.32], [220, 0.16]]) {
        const osc = context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const g = context.createGain();
        g.gain.value = level;
        osc.connect(g);
        g.connect(padGain);
        osc.start();
      }
      padGain.gain.setTargetAtTime(0.05, context.currentTime, 1.5);
      master.gain.setTargetAtTime(0.9, context.currentTime, 2);
      return true;
    } catch {
      context = null;
      return false;
    }
  }

  /** The player's first gesture: wake the sound up. */
  function unlock() {
    if (!ensure()) return;
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  /** How loud the pad should be right now, from the dimming and the mute switch. */
  function targetLevel() {
    if (muted) return 0;
    return 0.05 * (1 - dim * 0.88);
  }

  function setDim(value) {
    dim = value;
    if (context === null || padGain === null) return;
    padGain.gain.setTargetAtTime(targetLevel(), context.currentTime, 1.2);
  }

  function toggleMute() {
    muted = !muted;
    if (context !== null && padGain !== null) {
      padGain.gain.setTargetAtTime(targetLevel(), context.currentTime, 0.4);
    }
    return muted;
  }

  /** A music-box pluck: one note, soft attack, a long slow fall. */
  function pluck(index) {
    if (!ensure() || muted) return;
    const freq = SETTLE_NOTES[index % SETTLE_NOTES.length];
    const now = context.currentTime;
    const osc = context.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const g = context.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 2.5);
    // A quiet octave shimmer on top.
    const shimmer = context.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.value = freq * 2;
    const sg = context.createGain();
    sg.gain.setValueAtTime(0, now);
    sg.gain.linearRampToValueAtTime(0.05, now + 0.02);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    shimmer.connect(sg);
    sg.connect(master);
    shimmer.start(now);
    shimmer.stop(now + 1.5);
  }

  /** A slow swell that rises with an inhale and falls with the exhale. */
  function breath(inProgress) {
    if (!ensure() || muted) return;
    const now = context.currentTime;
    if (breathSwell !== null) {
      try {
        breathSwell.gain.cancelScheduledValues(now);
        breathSwell.gain.setTargetAtTime(0, now, 0.8);
      } catch {
        // The swell already ended: make a fresh one below.
      }
    }
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 329.63;
    const g = context.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(inProgress ? 0.045 : 0.012, now + (inProgress ? 4 : 1));
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    breathSwell = { gain: g, osc };
  }

  return { unlock, setDim, toggleMute, pluck, breath, isMuted: () => muted };
}
