"use strict";
// Integrate one 60 Hz simulation step. d = -1, 0, +1. j is a press edge.
function tick(s, d, j) {
  if (s.won) return;
  const old = pads(s.t);
  const previousFeet = s.y;
  s.t += step;
  const p = pads(s.t);

  // Carry the feet with the deck before integrating player movement.
  if (s.on >= 0) {
    s.x += p[s.on].x - old[s.on].x;
    s.y = p[s.on].y;
    s.grace = 6;
  } else {
    s.grace = Math.max(0, s.grace - 1);
  }
  s.buffer = j ? 7 : Math.max(0, s.buffer - 1);
  if (s.buffer && s.grace) {
    s.v = -535;
    s.buffer = s.grace = 0;
    s.on = -1;
  }

  if (d) s.face = d;
  s.dx += Math.max(-30, Math.min(30, d * 232 - s.dx));
  s.x += s.dx * step;
  if (s.x <= 10 || s.x >= 950) {
    s.x = Math.max(10, Math.min(950, s.x));
    s.dx = 0;
  }
  s.v += 1320 * step;
  s.y += s.v * step;
  s.on = -1;

  // Compare feet to the previous AND current top. A descending platform
  // moving past a player below it must not catch them from underneath.
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    if (
      s.x > a.x - 6 &&
      s.x < a.x + a.w + 6 &&
      s.v >= 0 &&
      previousFeet <= old[i].y + 0.001 &&
      s.y >= a.y
    ) {
      s.y = a.y;
      s.v = 0;
      s.on = i;
      break;
    }
  }

  if (
    s.n < lamps.length &&
    s.on === lamps[s.n] &&
    Math.abs(s.x - p[s.on].x - p[s.on].w / 2) < 25
  ) {
    s.n++;
  }
  if (s.y >= water(s.t)) {
    const k = s.n ? lamps[s.n - 1] : 0;
    s.on = k;
    s.x = k ? p[k].x + p[k].w / 2 : 48;
    s.y = p[k].y;
    s.v = s.dx = s.buffer = 0;
    s.grace = 6;
    s.falls++;
  }
  if (s.n === lamps.length && s.on === 6 && s.x >= 892) s.won = true;
}
