// The screenshot scenes behind ?shot=start|settle|dim|breathe. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot (turn the
// ring toward the unsettled dream nearest its home), so the frame is what a real session looks
// like and the same seed always gives the same frame:
//   start   — the bright title screen, the ring drifting, nothing settled yet;
//   settle  — mid-session, three dreams settled, the room a little dimmer and quieter;
//   dim     — late session, six dreams settled, the room nearly dark;
//   breathe — the closing breathing cue, mid-breath, the room at its darkest.
import { BREATH, STEP, TITLE_DRIFT_SECONDS } from './config.js';
import { PHASE_BREATH, PHASE_PLAY, wrapAngle } from './world.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SETTLE_LIMIT_SECONDS = 240;
const BREATHE_SECONDS = 12;

/** Which way to turn the ring to bring the nearest unsettled dream to its home. When a dream is
 * close to its home, creep toward it at a third of full speed: a dream only settles when the
 * ring is turning gently, so the autopilot must slow down like a player — never to a stop, or
 * the ring's own drift would carry it away from a home that lies the other way. */
function autopilot(state) {
  let best = 0;
  let bestDistance = Infinity;
  for (const dream of state.dreams) {
    if (dream.settled) continue;
    const at = wrapAngle(state.angle + dream.angle);
    const distance = Math.abs(wrapAngle(dream.home - at));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = wrapAngle(dream.home - at) >= 0 ? 1 : -1;
    }
  }
  if (bestDistance < 0.3) return best * 0.3;
  return best;
}

/** Turn the ring under the autopilot until `wanted` dreams have settled. */
function settleUntil(world, wanted) {
  for (let index = 0; index < SETTLE_LIMIT_SECONDS / STEP; index += 1) {
    if (world.state.settled >= wanted) return;
    world.step(STEP, autopilot(world.state), 0);
  }
}

/**
 * Set `world` to the named scene (start, settle, dim or breathe; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'settle' && name !== 'dim' && name !== 'breathe') {
    for (let index = 0; index < TITLE_DRIFT_SECONDS / STEP; index += 1) world.step(STEP, 0, 0);
    return { screen: SCREEN_TITLE };
  }
  world.beginPlay();
  if (name === 'settle') {
    settleUntil(world, 3);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dim') {
    settleUntil(world, 6);
    return { screen: SCREEN_PLAY };
  }
  // breathe: settle every dream, then breathe into the second breath. If a dream refuses to
  // settle, show the play screen honestly rather than a breathing cue over an unsettled game.
  settleUntil(world, world.state.dreams.length);
  if (world.state.phase !== PHASE_BREATH) return { screen: SCREEN_PLAY };
  for (let index = 0; index < BREATHE_SECONDS / STEP; index += 1) world.step(STEP, 0, 0);
  return { screen: SCREEN_BREATH };
}

// Keep the phase names in one place for main.js.
export { PHASE_PLAY };
