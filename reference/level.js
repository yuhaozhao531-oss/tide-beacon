"use strict";
const base = [
  [0, 365, 119],
  [162, 309, 99],
  [308, 342, 80],
  [435, 274, 101],
  [588, 302, 78],
  [710, 241, 91],
  [852, 193, 108],
];
const lamps = [1, 3, 5],
  step = 1 / 60;
function pads(t) {
  return base.map(([x, y, w], i) => ({
    x: x + (i === 2 ? 18 * Math.sin(t * 1.6) : 0),
    y: y + (i === 4 ? 20 * Math.sin(t * 1.9) : 0),
    w,
  }));
}
const water = (t) => 418 + 20 * Math.sin(t * 1.25);
function fresh() {
  return {
    t: 0,
    x: 48,
    y: 365,
    v: 0,
    dx: 0,
    on: 0,
    grace: 6,
    buffer: 0,
    n: 0,
    falls: 0,
    won: false,
    face: 1,
  };
}
