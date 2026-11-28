// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between three screens: title, play and the breathing cue. Nothing here hurries: the ring
// turns slowly, the room dims slowly, and the session ends on slow breaths.
//
// ?seed=N fixes the night's arrangement. ?shot=start|settle|dim|breathe (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BREATH_PHASE, EVENT_BREATH_START, EVENT_GOODNIGHT, EVENT_SETTLE, PHASE_BREATH, PHASE_PLAY } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  // Paint synchronously, twice, so the frame exists the moment the page finishes loading:
  // a screenshot taken right after load (headless --screenshot, or a harness waiting on
  // __shotReady) must already see the staged scene, not a blank canvas waiting on rAF.
  renderer.draw(world.state, scene.screen, world.stars, world.breathFill());
  renderer.draw(world.state, scene.screen, world.stars, world.breathFill());
  window.__shotReady = true;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world.stars, world.breathFill());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each dream settling.
  function announce(message) {
    status.textContent = message;
  }

  function beginPlay() {
    world.beginPlay();
    screen = SCREEN_PLAY;
    announce('Playing. Turn the ring slowly and settle each dream into its home.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE) beginPlay();
      else if (screen === SCREEN_BREATH && world.state.breath.done) {
        world.reset();
        screen = SCREEN_TITLE;
        announce('Lullock. Press Space or click to begin.');
      }
    }
  }

  function step() {
    const events = world.step(STEP, input.direction(), input.takeDrag());
    if (events & EVENT_SETTLE) {
      audio.pluck(world.state.settled - 1);
      announce(`A dream settled. ${world.state.settled} of ${world.state.dreams.length}.`);
    }
    if (events & EVENT_BREATH_START) {
      screen = SCREEN_BREATH;
      audio.breath(true);
      announce('All dreams settled. Breathe in… and out. Four slow breaths.');
    }
    if (events & EVENT_BREATH_PHASE) audio.breath(world.state.breath.inhaling);
    if (events & EVENT_GOODNIGHT) announce('Goodnight. Lullock will keep the light low.');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    audio.setDim(world.state.dim);
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen, world.stars, world.breathFill());
  }

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
