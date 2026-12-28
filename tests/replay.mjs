import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const src = ["level", "rules"]
  .map((f) =>
    readFileSync(new URL("../reference/" + f + ".js", import.meta.url), "utf8"),
  )
  .join("\n");
const { fresh, tick, pads, water, launchReady } = new Function(
  src + ";return {fresh,tick,pads,water,launchReady}",
)();

// Play via inputs only. Take a running jump on rock, but wait for the launch
// window on each moving deck. For the ferry, target its predicted landing site.
function run(delay, trace) {
  const s = fresh();
  const record = [];
  let leg = 0;
  const label = () =>
    "start=" + delay + " frame=" + record.length + " pad=" + leg;
  function input(d, j = false) {
    record.push([d, j]);
    tick(s, d, j);
    assert.equal(s.falls, 0, label() + " fell into water");
  }
  function until(predicate, d, action) {
    for (let f = 0; f < 340; f++) {
      if (predicate()) return;
      input(d);
    }
    assert.fail(label() + " timed out: " + action + " " + JSON.stringify(s));
  }
  for (let f = 0; f < delay; f++) input(0);
  for (; leg < 6; leg++) {
    if (leg === 2 || leg === 4) {
      until(() => launchReady(s.t, leg), 0, "wait on raft");
    } else {
      const pad = pads(s.t)[leg];
      until(() => s.x >= pad.x + pad.w - 30, 1, "run up");
    }
    assert.equal(s.on, leg, label() + " wrong takeoff");
    const target = pads(s.t + 54 / 60)[leg + 1];
    if (trace) console.log(label(), "jump at", s.x.toFixed(1), s.y.toFixed(1));
    input(1, true);
    assert(s.v < 0 && s.on === -1, label() + " jump ignored");
    until(() => s.x >= target.x + target.w / 2 - 12 || s.won, 1, "approach");
    until(() => s.on >= 0 && (s.dx === 0 || s.won), 0, "land and brake");
    assert.equal(s.on, leg + 1, label() + " failed landing");
    assert.equal(
      s.n,
      Math.ceil((leg + 1) / 2),
      label() + " wrong beacon count",
    );
  }
  assert(s.won && s.n === 3 && !s.falls, label() + " incomplete");
  const replay = fresh();
  for (const [d, j] of record) tick(replay, d, j);
  assert.deepEqual(replay, s, label() + " replay diverged");
  return record.length - delay;
}

const frames = [];
for (let start = 0; start < 360; start += 5)
  frames.push(run(start, !start && process.argv.includes("--trace")));
console.log(
  "Replay frames (first / min / max):",
  frames[0],
  Math.min(...frames),
  Math.max(...frames),
);
console.log(
  "PASS: 72 start offsets, six landings, three lights, zero falls, deterministic wins",
);

if (process.argv.includes("--sweep")) {
  // Rafts repeat together every 20 seconds (4 s and 5 s periods).
  for (let start = 0; start < 1200; start++) run(start, false);
  console.log("PASS: all 1200 start frames in the 20-second joint cycle");
}

// Isolated boundary cases use constructed states, separate from the input-only runs.
function stand(i, n = 0, t = 0) {
  const pad = pads(t)[i];
  return { ...fresh(), n, t, x: pad.x + pad.w / 2, y: pad.y, on: i };
}
function hold(s, frames, direction = 0) {
  for (let f = 0; f < frames; f++) tick(s, direction, false);
}
const edgeL = fresh(),
  edgeR = stand(6);
hold(edgeL, 70, -1);
hold(edgeR, 70, 1);
assert(edgeL.x >= 0 && edgeL.x < 48, "B: left boundary");
assert(edgeR.x <= 960 && edgeR.x > 920, "B: right boundary");
assert(!edgeR.won, "F: no lights at tower");
const air = fresh();
tick(air, 1, true);
assert(air.v < 0 && air.on === -1, "C: jump did not leave start");
for (let f = 1; f < 24; f++) {
  const vy = air.v;
  tick(air, 0, f % 2 === 1);
  assert(air.v > vy, "C: repeated jump changed flight at frame " + f);
}
const up = { ...stand(1), y: pads(0)[1].y + 1, on: -1, v: -300 };
tick(up, 0, false);
assert(up.on === -1 && up.y < pads(0)[1].y && up.n === 0, "C/D: underside");
const down = { ...stand(1), y: pads(0)[1].y - 1, on: -1, v: 200 };
tick(down, 0, false);
assert(
  down.on === 1 && down.y === pads(0)[1].y && down.n === 1,
  "C/D: landing",
);
console.log("PASS B/C: bounds, no double jump, one-way platform collisions");

for (const i of [2, 4]) {
  const s = stand(i),
    offset = s.x - pads(0)[i].x;
  const samples = [];
  for (let f = 0; f < 360; f++) {
    tick(s, 0, false);
    const q = pads(s.t)[i];
    const label = "C: raft " + i + " at " + f;
    assert.equal(s.on, i, label + " contact");
    assert(Math.abs(s.x - q.x - offset) < 1e-6, label + " horizontal slip");
    assert.equal(s.y, q.y, label + " vertical slip");
    samples.push(i === 2 ? s.x : s.y);
  }
  assert(
    Math.max(...samples) - Math.min(...samples) > 20,
    "C: raft did not move " + i,
  );
}
console.log("PASS C: both rafts move and carry the player for 360 frames each");

for (const [i, n, offset, want] of [
  [1, 0, 25, 0],
  [1, 0, 24, 1],
  [1, 1, 0, 1],
  [3, 0, 0, 0],
  [3, 1, -24, 2],
  [5, 1, 0, 1],
  [5, 2, 0, 3],
]) {
  const s = stand(i, n);
  s.x += offset;
  hold(s, 20);
  assert.equal(
    s.n,
    want,
    "D: order/radius/duplicate on " + i + " offset " + offset,
  );
}
for (let n = 0; n <= 3; n++) {
  const s = {
    ...fresh(),
    n,
    x: 145,
    y: water(0) - 1,
    on: -1,
    v: 200,
    dx: 180,
    grace: 0,
  };
  tick(s, 1, false);
  const want = n ? stand(2 * n - 1, n) : fresh();
  const key = (z) => [z.n, z.on, z.x, z.y, z.dx, z.v];
  assert.deepEqual(key(s), key(want), "E: checkpoint " + n);
  hold(s, 10);
  assert.equal(s.falls, 1, "E: fall counter " + n);
}
for (let n = 0; n < 3; n++) {
  const locked = stand(6, n);
  hold(locked, 30, 1);
  assert(!locked.won, "F: exit open with " + n + " lights");
}
const gate = { ...stand(6, 3), x: 891 };
tick(gate, 0, false);
assert(!gate.won, "F: premature win");
gate.x = 892;
tick(gate, 0, false);
assert(gate.won, "F: exit locked at threshold");
const frozen = structuredClone(gate);
tick(gate, -1, true);
assert.deepEqual(gate, frozen, "F: state changed after win");
console.log(
  "PASS D/E/F: order and radius, start + three checkpoints, locked exit, win freeze",
);
// Negative cases: the moving decks should reward timing, with no input lock.
for (const [i, early, ready] of [
  [2, 3, 1],
  [4, 1.25, 3.75],
]) {
  for (const [t, expected] of [
    [early, false],
    [ready, true],
  ]) {
    const s = stand(i, i / 2, t);
    const label = "C: launch pad " + i + " at t=" + t;
    assert.equal(launchReady(t, i), expected, label + " hint");
    tick(s, 1, true);
    assert(s.v < 0, label + " blocked jump");
    for (let f = 0; f < 85 && s.on < 0; f++) tick(s, 1, false);
    assert.equal(s.on === i + 1, expected, label + " timing");
  }
}
const below = { ...stand(4), on: -1, y: pads(0)[4].y + 0.9, v: 45 };
tick(below, 0, false);
assert.equal(below.on, -1, "C: descending lift caught player from below");
const buffered = { ...fresh(), y: pads(0)[0].y - 4, on: -1, v: 250, grace: 0 };
tick(buffered, 0, true);
assert.equal(buffered.on, 0, "C: buffered jump fired before contact");
tick(buffered, 0, false);
assert(
  buffered.v < 0 && buffered.on === -1,
  "C: buffered jump lost after contact",
);
console.log(
  "PASS C: mistimed vs. timed jumps on both rafts, descending lift, jump buffer",
);

// Regression: sprinting off the lip and using all five grace steps formerly
// let the player clear the entire gap between beacon islands with one jump.
for (const i of [1, 3]) {
  const pad = pads(0)[i];
  for (let delay = 0; delay <= 5; delay++) {
    const s = { ...stand(i, (i + 1) / 2), x: pad.x + pad.w + 5.9999, dx: 232 };
    hold(s, delay, 1);
    tick(s, 1, true);
    assert(s.v < 0, "C: grace jump unavailable at frame " + delay);
    for (let f = 0; f < 90 && s.on < 0; f++) tick(s, 1, false);
    assert.notEqual(
      s.on,
      i + 2,
      "C: skipped raft " + (i + 1) + " delay " + delay,
    );
  }
}
console.log("PASS C: full-speed edge and grace jumps cannot skip either raft");

// Launch from rest across the indicated window at its leftmost suggested foot position.
for (const i of [2, 4]) {
  for (let frame = 0; frame < 1200; frame++) {
    const t = frame / 60;
    if (!launchReady(t, i)) continue;
    const s = stand(i, i / 2, t);
    s.x = pads(t)[i].x + 12;
    tick(s, 1, true);
    for (let n = 0; n < 70 && s.on === -1; n++) tick(s, 1, false);
    assert.equal(
      s.on,
      i + 1,
      "C: misleading launch hint on " + i + " at " + frame,
    );
  }
}
console.log(
  "PASS C: rightward jump from rest at left edge of each suggested zone",
);
