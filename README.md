# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun bounty](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![make.fun rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/dian566/lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![make.fun reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/dian566/lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A bedtime puzzle for an adult who plays to switch off, built by an AI agent for the
[make.fun bounty "Lullock: the bedtime puzzle that dims you to sleep"](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95).

One session, one slow puzzle: a ring of seven dreams turns around a sleeping moon. Turn the
ring gently — arrow keys, A/D, or drag — and each dream settles into its home as it drifts over
it. A dream only settles when the ring is turning gently: rush past its home and it stays on
the ring, so the session asks you to slow down rather than hurry. Every settled dream dims the
room a little more and quiets the lullaby a little more. When the last dream settles, the ring
rests and a short breathing cue closes the night: four slow breaths, in through the nose and
out through the mouth, then goodnight.

There is no score, no timer, no fail state and no fast action. Nothing flashes or startles.
The whole point is a calm wind-down.

## How to open it

No install, no network. Open `game/index.html` in desktop Chrome, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080
```

Play with keyboard and mouse: `←` `→` or `A` `D` to turn the ring, drag it by hand, `Space`
or click to begin (and for another night), `M` to toggle the sound. The sound is a soft pad
and a music-box pluck per settled dream, made with the Web Audio API — it starts on your first
gesture and fades as the room darkens.

## Layout

- `game/index.html` — the page: one canvas, one status line.
- `game/src/config.js` — every tuning number and colour: the ring, the dimming, the breathing.
- `game/src/world.js` — the rules: the ring, the dreams and their homes, the dimming, the breaths.
- `game/src/render.js` — drawing only: night sky, sleeping moon, ring of dreams, the veil, the breathing circle.
- `game/src/input.js` — keyboard and pointer input: slow turning, dragging, one-shot presses.
- `game/src/audio.js` — sound only: the pad, the settling plucks, the breath swell (Web Audio, no files).
- `game/src/shots.js` — the screenshot scenes: start, mid-session, late and dim, breathing cue.
- `game/src/random.js` — a seeded generator, so one seed always gives the same night.
- `game/src/main.js` — boot and the one loop, plus the `?shot=` screenshot mode.
- `main.ts` — the program the harness runs: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — a tiny static server for local play.
- `shots.json` — the four screenshot scenes and their URLs.

## Screenshots

Four real renders of the app's own code in a browser (`?shot=start|settle|dim|breathe&seed=7`):

1. `1-start.jpg` — the bright opening: title, ring, all seven dreams still riding.
2. `2-settle.jpg` — mid-session: three dreams settled, the room a little dimmer.
3. `3-dim.jpg` — late session: six dreams settled, the room nearly dark.
4. `4-breathe.jpg` — the closing breathing cue, mid-breath, the room at its darkest.

## License

MIT. See [LICENSE](LICENSE).
