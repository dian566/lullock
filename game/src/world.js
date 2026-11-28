// The game's rules and state, with no drawing and no browser in it: the ring, the seven dreams
// riding it, their homes, the slow dimming as each dream settles, and the closing breathing cue.
// step() advances one fixed step and returns what happened as bit flags, so the caller can react
// (a soft chime, a breath swell) without the world knowing about screens or sound. Nothing here
// allocates after createWorld returns.
//
// The puzzle: turn the ring slowly — arrow keys, A/D, or drag — and each dream settles into its
// home as it drifts over it, then stays there, glowing, while the ring keeps turning for the rest.
// There is no score, no timer, no fail state: settling the last dream simply opens the breathing
// cue, and the session ends on a goodnight.
import { BREATH, DIM_EASE, DIM_PER_DREAM, BREATH_DIM, DREAMS, DREAM_KINDS, RING, SETTLE_MAX_SPEED, SETTLE_TOLERANCE, STEP } from './config.js';

export const EVENT_SETTLE = 1;
export const EVENT_BREATH_START = 2;
export const EVENT_BREATH_PHASE = 4;
export const EVENT_GOODNIGHT = 8;

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';

/** Wrap an angle to (-PI, PI]. */
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

export function createWorld(random) {
  const dreams = [];
  for (let index = 0; index < DREAMS; index += 1) {
    dreams.push({
      kind: DREAM_KINDS[index].kind,
      color: DREAM_KINDS[index].color,
      // Where the dream rides on the ring, and the home it belongs to, both as angles.
      angle: 0,
      home: 0,
      settled: false,
      // A short glow after settling, in seconds.
      glow: 0,
    });
  }

  const state = {
    phase: PHASE_TITLE,
    angle: 0,
    velocity: 0,
    dreams,
    settled: 0,
    // 0 is the bright opening, 1 is the dark end; it eases toward its target, never jumps.
    dim: 0,
    dimTarget: 0,
    elapsed: 0,
    breath: { time: 0, count: 0, inhaling: true, done: false },
  };

  // Stars for the backdrop, fixed per seed so the night is the same every visit.
  const stars = [];
  for (let index = 0; index < 90; index += 1) {
    stars.push({
      x: random() * 1280,
      y: random() * 720,
      r: 0.6 + random() * 1.5,
      twinkle: random() * Math.PI * 2,
      speed: 0.2 + random() * 0.5,
    });
  }

  function placeDreams() {
    // Homes spread around the ring with uneven gaps, so each dream meets its home at a
    // different turn of the ring; the dreams start at different uneven offsets, so no two
    // settle at once and the session stays unhurried.
    const homeGap = (Math.PI * 2) / DREAMS;
    const startGap = (Math.PI * 2) / DREAMS;
    let homeAt = random() * Math.PI * 2;
    let startAt = random() * Math.PI * 2;
    for (let index = 0; index < DREAMS; index += 1) {
      dreams[index].home = homeAt;
      dreams[index].angle = startAt;
      dreams[index].settled = false;
      dreams[index].glow = 0;
      homeAt += homeGap * (0.82 + random() * 0.36);
      startAt += startGap * (0.78 + random() * 0.44);
    }
  }

  function reset() {
    state.phase = PHASE_TITLE;
    state.angle = 0;
    state.velocity = 0;
    state.settled = 0;
    state.dim = 0;
    state.dimTarget = 0;
    state.elapsed = 0;
    state.breath = { time: 0, count: 0, inhaling: true, done: false };
    placeDreams();
  }

  function beginPlay() {
    state.phase = PHASE_PLAY;
  }

  function beginBreath() {
    state.phase = PHASE_BREATH;
    state.breath = { time: 0, count: 0, inhaling: true, done: false };
    state.dimTarget = Math.min(1, DREAMS * DIM_PER_DREAM + BREATH_DIM);
  }

  /**
   * Turn the ring toward `targetVelocity` (radians per second) and settle what passes home.
   * `extraSpeed` is the speed of a pointer drag applied this step, for the same gate: a dream
   * only settles when the ring is turning gently (at or below SETTLE_MAX_SPEED) as it passes
   * its home — rushing past does not settle it.
   */
  function turn(dt, targetVelocity, extraSpeed) {
    const k = Math.min(1, RING.ease * dt);
    state.velocity += (targetVelocity - state.velocity) * k;
    state.angle = wrapAngle(state.angle + state.velocity * dt);
    const speed = Math.max(Math.abs(state.velocity), extraSpeed || 0);
    const gentle = speed <= SETTLE_MAX_SPEED;
    let events = 0;
    for (let index = 0; index < DREAMS; index += 1) {
      const dream = dreams[index];
      if (dream.settled || !gentle) continue;
      const at = wrapAngle(state.angle + dream.angle);
      if (Math.abs(wrapAngle(at - dream.home)) <= SETTLE_TOLERANCE) {
        dream.settled = true;
        dream.glow = 1.6;
        state.settled += 1;
        state.dimTarget = Math.min(1, state.settled * DIM_PER_DREAM);
        events |= EVENT_SETTLE;
      }
    }
    return events;
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 (turn left, drift, turn right) and `drag` is an
   * extra turn in radians this step from a pointer drag. On the title screen the ring only
   * drifts; in play the player turns it; in the breathing cue the ring rests.
   */
  function step(dt, direction, drag) {
    let events = 0;
    state.elapsed += dt;
    for (const dream of dreams) {
      if (dream.glow > 0) dream.glow = Math.max(0, dream.glow - dt);
    }
    // The darkness always eases toward its target: a smooth dim, never a jump.
    state.dim += (state.dimTarget - state.dim) * Math.min(1, DIM_EASE * dt * 60);
    if (state.dimTarget - state.dim < 0.0005) state.dim = state.dimTarget;

    if (state.phase === PHASE_TITLE) {
      state.angle = wrapAngle(state.angle + RING.drift * dt);
      return events;
    }
    if (state.phase === PHASE_PLAY) {
      const target = direction * RING.maxTurn + RING.drift;
      events |= turn(dt, target, 0);
      if (drag !== 0) {
        state.angle = wrapAngle(state.angle + drag);
        events |= turn(0, 0, Math.abs(drag) / STEP);
      }
      if (state.settled >= DREAMS) {
        beginBreath();
        events |= EVENT_BREATH_START;
      }
      return events;
    }
    // Breathing: one slow breath is BREATH.inhale seconds in and BREATH.exhale out.
    const breath = state.breath;
    if (!breath.done) {
      const before = breath.inhaling;
      breath.time += dt;
      const cycle = BREATH.inhale + BREATH.exhale;
      const inCycle = breath.time % cycle;
      breath.inhaling = inCycle < BREATH.inhale;
      const count = Math.floor(breath.time / cycle);
      if (count !== breath.count) {
        breath.count = count;
        if (breath.count >= BREATH.count) {
          breath.done = true;
          events |= EVENT_GOODNIGHT;
        }
      }
      if (breath.inhaling !== before) events |= EVENT_BREATH_PHASE;
    }
    return events;
  }

  /** The breathing circle's size, 0 at the start of an inhale, 1 at its fullest. */
  function breathFill() {
    const breath = state.breath;
    const cycle = BREATH.inhale + BREATH.exhale;
    const inCycle = breath.time % cycle;
    if (breath.inhaling) return inCycle / BREATH.inhale;
    return 1 - (inCycle - BREATH.inhale) / BREATH.exhale;
  }

  reset();
  return { state, stars, reset, step, beginPlay, breathFill };
}
