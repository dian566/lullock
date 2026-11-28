// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Everything
// is soft canvas shapes and text — a night sky, a sleeping moon, a ring of dreams — no images, no
// files. As the session dims, the scene is painted fainter and a dark veil is laid over it, so the
// light falls gradually and never jumps; the words are painted after the veil, so they stay readable
// in the dark.
import { BREATH, FIELD, FONT, TITLE_FONT, PALETTE, RING } from './config.js';
import { PHASE_BREATH, PHASE_PLAY, PHASE_TITLE, wrapAngle } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';

const TAU = Math.PI * 2;

/** The moon's face and the ring's centre, in field coordinates. */
const MOON = { x: 640, y: 372, r: 78 };

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font, alpha) {
    const key = `${size}|${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    context.globalAlpha = alpha === undefined ? 1 : alpha;
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
    context.globalAlpha = 1;
  }

  function drawSky(state, stars) {
    const g = context.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = g;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const starAlpha = 1 - state.dim * 0.75;
    for (const s of stars) {
      const tw = 0.55 + 0.45 * Math.sin(state.elapsed * s.speed + s.twinkle);
      context.globalAlpha = starAlpha * tw * 0.9;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(s.x, s.y, s.r, 0, TAU);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(state) {
    const dim = state.dim;
    const alpha = 1 - dim * 0.6;
    const glow = context.createRadialGradient(MOON.x, MOON.y, MOON.r * 0.4, MOON.x, MOON.y, MOON.r * 2.1);
    glow.addColorStop(0, `rgba(246, 232, 200, ${0.22 * alpha})`);
    glow.addColorStop(1, 'rgba(246, 232, 200, 0)');
    context.fillStyle = glow;
    context.fillRect(MOON.x - MOON.r * 2.2, MOON.y - MOON.r * 2.2, MOON.r * 4.4, MOON.r * 4.4);
    context.globalAlpha = alpha;
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(MOON.x, MOON.y, MOON.r, 0, TAU);
    context.fill();
    // The shadow that makes the crescent: a disc of sky colour, offset up and right.
    context.fillStyle = PALETTE.skyBottom;
    context.beginPath();
    context.arc(MOON.x + 34, MOON.y - 26, MOON.r * 0.94, 0, TAU);
    context.fill();
    // Closed eyes and a small, contented smile: the moon is already asleep.
    context.strokeStyle = '#8a6f3f';
    context.lineWidth = 3;
    context.lineCap = 'round';
    for (const ex of [-26, 22]) {
      context.beginPath();
      context.arc(MOON.x + ex, MOON.y - 8, 11, Math.PI * 0.15, Math.PI * 0.85);
      context.stroke();
    }
    context.beginPath();
    context.arc(MOON.x - 2, MOON.y + 16, 14, Math.PI * 0.2, Math.PI * 0.8);
    context.stroke();
    // Rosy cheeks, faint.
    context.fillStyle = 'rgba(232, 150, 150, 0.5)';
    context.beginPath();
    context.arc(MOON.x - 40, MOON.y + 12, 7, 0, TAU);
    context.arc(MOON.x + 34, MOON.y + 12, 7, 0, TAU);
    context.fill();
    context.globalAlpha = 1;
  }

  // ---- the seven dream glyphs, each drawn small and soft ----

  function glyphStar(x, y, s, color) {
    context.fillStyle = color;
    context.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? s : s * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
  }

  function glyphCloud(x, y, s, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x - s * 0.45, y + s * 0.1, s * 0.42, 0, TAU);
    context.arc(x + s * 0.05, y - s * 0.25, s * 0.55, 0, TAU);
    context.arc(x + s * 0.55, y + s * 0.12, s * 0.4, 0, TAU);
    context.fill();
    context.fillRect(x - s * 0.85, y - s * 0.05, s * 1.75, s * 0.42);
  }

  function glyphFeather(x, y, s, color) {
    context.save();
    context.translate(x, y);
    context.rotate(-0.6);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(0, 0, s * 0.9, s * 0.38, 0, 0, TAU);
    context.fill();
    context.strokeStyle = 'rgba(11, 16, 32, 0.55)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-s * 0.85, 0);
    context.lineTo(s * 0.95, 0);
    context.stroke();
    context.restore();
  }

  function glyphDroplet(x, y, s, color) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x, y - s);
    context.bezierCurveTo(x + s * 0.85, y - s * 0.1, x + s * 0.6, y + s * 0.75, x, y + s * 0.75);
    context.bezierCurveTo(x - s * 0.6, y + s * 0.75, x - s * 0.85, y - s * 0.1, x, y - s);
    context.fill();
  }

  function glyphLeaf(x, y, s, color) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x, y - s);
    context.quadraticCurveTo(x + s, y - s * 0.1, x, y + s);
    context.quadraticCurveTo(x - s, y - s * 0.1, x, y - s);
    context.fill();
    context.strokeStyle = 'rgba(11, 16, 32, 0.5)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x, y - s * 0.8);
    context.lineTo(x, y + s * 0.9);
    context.stroke();
  }

  function glyphBell(x, y, s, color) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x - s * 0.75, y + s * 0.55);
    context.quadraticCurveTo(x - s * 0.8, y - s * 0.7, x, y - s * 0.85);
    context.quadraticCurveTo(x + s * 0.8, y - s * 0.7, x + s * 0.75, y + s * 0.55);
    context.closePath();
    context.fill();
    context.beginPath();
    context.arc(x, y + s * 0.8, s * 0.22, 0, TAU);
    context.fill();
  }

  function glyphHeart(x, y, s, color) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x, y + s * 0.8);
    context.bezierCurveTo(x - s * 1.1, y - s * 0.1, x - s * 0.6, y - s, x, y - s * 0.35);
    context.bezierCurveTo(x + s * 0.6, y - s, x + s * 1.1, y - s * 0.1, x, y + s * 0.8);
    context.fill();
  }

  const GLYPHS = {
    star: glyphStar,
    cloud: glyphCloud,
    feather: glyphFeather,
    droplet: glyphDroplet,
    leaf: glyphLeaf,
    bell: glyphBell,
    heart: glyphHeart,
  };

  function drawDream(dream, x, y, size, alpha, glow) {
    if (glow > 0) {
      const g = context.createRadialGradient(x, y, size * 0.3, x, y, size * 2.1);
      g.addColorStop(0, `rgba(255, 233, 168, ${0.5 * glow * alpha})`);
      g.addColorStop(1, 'rgba(255, 233, 168, 0)');
      context.fillStyle = g;
      context.fillRect(x - size * 2.2, y - size * 2.2, size * 4.4, size * 4.4);
    }
    context.globalAlpha = alpha;
    GLYPHS[dream.kind](x, y, size, dream.color);
    context.globalAlpha = 1;
  }

  function drawRing(state) {
    const dim = state.dim;
    const sceneAlpha = 1 - dim * 0.5;
    context.globalAlpha = sceneAlpha;
    context.strokeStyle = PALETTE.ring;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(RING.cx, RING.cy, RING.radius, 0, TAU);
    context.stroke();
    context.strokeStyle = PALETTE.ringFaint;
    context.lineWidth = 1;
    context.beginPath();
    context.arc(RING.cx, RING.cy, RING.radius - 14, 0, TAU);
    context.arc(RING.cx, RING.cy, RING.radius + 14, 0, TAU);
    context.stroke();
    context.globalAlpha = 1;

    // The homes: faint four-point stars waiting on the night sky.
    for (const dream of state.dreams) {
      const hx = RING.cx + Math.cos(dream.home) * RING.radius;
      const hy = RING.cy + Math.sin(dream.home) * RING.radius;
      let near = 0;
      if (!dream.settled) {
        const at = wrapAngle(state.angle + dream.angle);
        near = Math.max(0, 1 - Math.abs(wrapAngle(at - dream.home)) / 0.45);
      }
      const a = sceneAlpha * (dream.settled ? 0.95 : 0.28 + near * 0.55);
      context.globalAlpha = a;
      context.strokeStyle = dream.settled ? dream.color : PALETTE.slot;
      context.lineWidth = 2;
      const s = dream.settled ? 15 : 11;
      context.beginPath();
      context.moveTo(hx, hy - s);
      context.lineTo(hx + s * 0.32, hy - s * 0.32);
      context.lineTo(hx + s, hy);
      context.lineTo(hx + s * 0.32, hy + s * 0.32);
      context.lineTo(hx, hy + s);
      context.lineTo(hx - s * 0.32, hy + s * 0.32);
      context.lineTo(hx - s, hy);
      context.lineTo(hx - s * 0.32, hy - s * 0.32);
      context.closePath();
      context.stroke();
      context.globalAlpha = 1;
    }

    // The dreams: settled ones rest at their homes, glowing; the rest ride the ring.
    for (const dream of state.dreams) {
      let x;
      let y;
      let alpha = sceneAlpha;
      if (dream.settled) {
        x = RING.cx + Math.cos(dream.home) * RING.radius;
        y = RING.cy + Math.sin(dream.home) * RING.radius;
        drawDream(dream, x, y, 17, Math.max(alpha, 0.55), dream.glow);
      } else {
        const at = state.angle + dream.angle;
        x = RING.cx + Math.cos(at) * RING.radius;
        y = RING.cy + Math.sin(at) * RING.radius;
        drawDream(dream, x, y, 15, alpha, 0);
      }
    }
  }

  function drawVeil(state) {
    // The dark veil: the scene dims by this much, on top of everything painted so far.
    context.fillStyle = `rgba(3, 5, 16, ${state.dim * 0.72})`;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawHud(state) {
    // Seven small moons: one fills in for each dream that has settled.
    const dotR = 6;
    const gap = 22;
    const total = (state.dreams.length - 1) * gap;
    const y = 36;
    const alpha = Math.max(0.6, 1 - state.dim * 0.35);
    text('Lullock', FIELD.width / 2, 30, 20, PALETTE.text, 'center', TITLE_FONT, alpha);
    for (let i = 0; i < state.dreams.length; i += 1) {
      const x = FIELD.width / 2 - total / 2 + i * gap;
      context.globalAlpha = alpha;
      if (i < state.settled) {
        context.fillStyle = PALETTE.moon;
        context.beginPath();
        context.arc(x, y + 22, dotR, 0, TAU);
        context.fill();
      } else {
        context.strokeStyle = PALETTE.faint;
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(x, y + 22, dotR, 0, TAU);
        context.stroke();
      }
    }
    context.globalAlpha = 1;
  }

  function drawHint(state) {
    const alpha = Math.max(0.32, 0.85 - state.dim * 0.5);
    text('Turn the ring with ← → or drag — and slow down as a dream nears its home.', FIELD.width / 2, FIELD.height - 52, 19, PALETTE.muted, 'center', FONT, alpha);
    text('A dream only settles gently. No score. No timer. M toggles the sound.', FIELD.width / 2, FIELD.height - 24, 17, PALETTE.faint, 'center', FONT, alpha * 0.9);
  }

  function drawTitle(state) {
    const alpha = Math.max(0.75, 1 - state.dim * 0.2);
    text('Lullock', FIELD.width / 2, 84, 84, PALETTE.text, 'center', TITLE_FONT, alpha);
    text('the bedtime puzzle that dims you to sleep', FIELD.width / 2, 120, 24, PALETTE.muted, 'center', TITLE_FONT, alpha);
    text('Turn the ring slowly — ease off as a dream nears its home, and it settles.', FIELD.width / 2, FIELD.height - 96, 21, PALETTE.text, 'center', FONT, alpha);
    text('As the dreams settle, the room dims and the sound quiets —', FIELD.width / 2, FIELD.height - 66, 19, PALETTE.muted, 'center', FONT, alpha);
    text('until a few slow breaths close the night. No score, no timer, nothing to win.', FIELD.width / 2, FIELD.height - 40, 19, PALETTE.muted, 'center', FONT, alpha);
    text('Press Space or click to begin', FIELD.width / 2, FIELD.height - 12, 19, PALETTE.moon, 'center', FONT, alpha);
  }

  function drawBreath(state, fill) {
    const breath = state.breath;
    const cx = FIELD.width / 2;
    const cy = FIELD.height / 2 - 10;
    const r = 66 + fill * 68;
    const glow = context.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 1.6);
    glow.addColorStop(0, `rgba(205, 215, 255, ${0.16 + fill * 0.1})`);
    glow.addColorStop(1, 'rgba(205, 215, 255, 0)');
    context.fillStyle = glow;
    context.fillRect(cx - r * 1.7, cy - r * 1.7, r * 3.4, r * 3.4);
    context.strokeStyle = PALETTE.breath;
    context.globalAlpha = 0.85;
    context.lineWidth = 2.5;
    context.beginPath();
    context.arc(cx, cy, r, 0, TAU);
    context.stroke();
    context.globalAlpha = 0.10 + fill * 0.08;
    context.fillStyle = PALETTE.breath;
    context.beginPath();
    context.arc(cx, cy, r, 0, TAU);
    context.fill();
    context.globalAlpha = 1;

    if (breath.done) {
      text('Goodnight.', cx, cy - 8, 58, PALETTE.goodnight, 'center', TITLE_FONT, 0.95);
      text('Lullock will keep the light low.', cx, cy + 38, 22, PALETTE.muted, 'center', FONT, 0.9);
      text('Press Space for another night', cx, cy + 74, 19, PALETTE.moon, 'center', FONT, 0.85);
      return;
    }
    const word = breath.inhaling ? 'breathe in…' : '…breathe out';
    text(word, cx, cy + 10, 34, PALETTE.text, 'center', TITLE_FONT, 0.95);
    // One small moon per breath, below the ring: filled for the breaths already taken.
    for (let i = 0; i < BREATH.count; i += 1) {
      const x = cx - ((BREATH.count - 1) * 26) / 2 + i * 26;
      const y = 632;
      if (i < breath.count) {
        context.fillStyle = PALETTE.moon;
        context.beginPath();
        context.arc(x, y, 6, 0, TAU);
        context.fill();
      } else {
        context.strokeStyle = PALETTE.faint;
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(x, y, 6, 0, TAU);
        context.stroke();
      }
    }
    text('slow breaths — in through the nose, out through the mouth', cx, 668, 18, PALETTE.faint, 'center', FONT, 0.8);
  }

  /** Paint one frame: the night, then the veil, then the words for the screen the game is on. */
  function draw(state, screen, stars, breathFill) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state, stars);
    // In the breathing cue the moon has gone to sleep: only the breathing circle remains.
    if (screen !== SCREEN_BREATH) drawMoon(state);
    drawRing(state);
    drawVeil(state);
    if (screen === SCREEN_TITLE) {
      drawTitle(state);
    } else if (screen === SCREEN_PLAY) {
      drawHud(state);
      drawHint(state);
    } else if (screen === SCREEN_BREATH) {
      drawBreath(state, breathFill);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
