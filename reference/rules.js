function tick(s, d, j) {
  if (s.won) return;
  const old = pads(s.t);
  s.t += step;
  const p = pads(s.t);
  if (s.on >= 0) {
    s.x += p[s.on].x - old[s.on].x;
    s.y = p[s.on].y;
    s.grace = 6;
  } else s.grace = Math.max(0, s.grace - 1);
  if (j) s.buffer = 7;
  else s.buffer = Math.max(0, s.buffer - 1);
  if (s.buffer && s.grace) {
    s.v = -535;
    s.buffer = s.grace = 0;
    s.on = -1;
  }
  if (d) s.face = d;
  s.dx += Math.max(-30, Math.min(30, d * 232 - s.dx));
  s.x = Math.max(10, Math.min(950, s.x + s.dx * step));
  const last = s.y;
  s.v += 1320 * step;
  s.y += s.v * step;
  s.on = -1;
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    if (
      s.x > a.x - 6 &&
      s.x < a.x + a.w + 6 &&
      s.v >= 0 &&
      last <= Math.max(old[i].y, a.y) + 0.001 &&
      s.y >= a.y
    ) {
      s.y = a.y;
      s.v = 0;
      s.on = i;
      break;
    }
  }
  if (
    s.n < 3 &&
    s.on === lamps[s.n] &&
    Math.abs(s.x - p[s.on].x - p[s.on].w / 2) < 25
  )
    s.n++;
  if (s.y >= water(s.t)) {
    const k = s.n ? lamps[s.n - 1] : 0;
    s.on = k;
    s.x = k ? p[k].x + p[k].w / 2 : 48;
    s.y = p[k].y;
    s.v = s.dx = s.buffer = 0;
    s.grace = 6;
    s.falls++;
  }
  if (s.n === 3 && s.on === 6 && s.x >= 892) s.won = true;
}
