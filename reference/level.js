"use strict";
// Coordinates are in logical pixels. x/y denote the player's feet or a pad's top-left.
const base = [
  [0, 365, 119],
  [178, 309, 67],
  [313, 367, 70],
  [452, 274, 67],
  [585, 317, 70],
  [722, 241, 67],
  [852, 193, 108],
];
const lamps = [1, 3, 5],
  step = 1 / 60;

// The lift and water crest together. The ferry runs on its own shorter cycle.
const tide = (t) => Math.sin((2 * Math.PI * t) / 5);
const water = (t) => 418 + 20 * tide(t);
const ferryX = (t) => base[2][0] + 37 * Math.sin((2 * Math.PI * t) / 4);
const liftY = (t) => base[4][1] + 55 * tide(t);

function pads(t) {
  return base.map(([x, y, w], i) => ({
    x: i === 2 ? ferryX(t) : x,
    y: i === 4 ? liftY(t) : y,
    w,
  }));
}

// Recommended launch windows from the middle of a raft. No artificial jump lock.
function launchReady(t, i) {
  if (i === 2) return ferryX(t) >= 327;
  if (i === 4) return liftY(t) <= 300;
  return true;
}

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
