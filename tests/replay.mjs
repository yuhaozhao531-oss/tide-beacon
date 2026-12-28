import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";
const src = ["level", "rules"]
  .map((f) =>
    readFileSync(new URL("../reference/" + f + ".js", import.meta.url), "utf8"),
  )
  .join("\n");
const { fresh, tick, pads } = new Function(src + ";return {fresh,tick,pads}")();
let a = fresh();
for (let i = 0; i < 47; i++) tick(a, 1, false);
assert.equal(a.falls, 1);
assert.equal(a.n, 0);
function run(delay, trace = false) {
  let s = fresh();
  for (let i = 0; i < delay; i++) tick(s, 0, false);
  let k = 0;
  const visited = new Set();
  const record = [];
  for (let frame = 0; frame < 700 && !s.won; frame++) {
    const p = pads(s.t);
    visited.add(s.on);
    if (s.on >= 0 && s.on > k) k = s.on;
    const left = p[k].x;
    const jump = k < 6 && s.on === k && s.x >= left + p[k].w - 30;
    const go = k < 6 ? p[k + 1].x + p[k + 1].w / 2 : 920;
    const dir = s.x < go - 12 ? 1 : s.x > go + 14 ? -1 : 0;
    if (trace && (jump || frame % 25 === 0))
      console.log(
        frame,
        s.x.toFixed(1),
        s.y.toFixed(1),
        s.on,
        k,
        s.n,
        s.falls,
        jump,
      );
    record.push([dir, jump]);
    tick(s, dir, jump);
    if (s.falls) break;
  }
  assert.equal(s.won, true, "failed at tide " + delay + ", pad " + k);
  assert.equal(s.n, 3, "progress " + delay);
  assert.equal(s.falls, 0, "falls " + delay);
  for (let i = 0; i <= 6; i++)
    assert(visited.has(i) || s.on === i, "missing pad " + i + " at " + delay);
  const replay = fresh();
  for (let i = 0; i < delay; i++) tick(replay, 0, false);
  for (let [d, j] of record) tick(replay, d, j);
  assert.deepEqual(replay, s, "replay " + delay);
  return record.length;
}
console.log("Replay frames", run(0, process.argv.includes("--trace")));
for (let start = 0; start < 360; start += 5) run(start);
console.log(
  "PASS: fall recovery, 72 tide offsets, all three beacons, deterministic win",
);
for (const k of [1, 2, 3]) {
  const r = fresh();
  Object.assign(r, { n: k, x: 146, y: 455, on: -1, v: 200 });
  tick(r, 0, false);
  assert.equal(r.n, k);
  assert.equal(r.x, pads(r.t)[2 * k - 1].x + pads(r.t)[2 * k - 1].w / 2);
  assert.equal(r.on, 2 * k - 1);
  assert.equal(r.falls, 1);
}
const locked = fresh();
Object.assign(locked, { x: 911, y: 193, on: 6, n: 2 });
tick(locked, 0, false);
assert.equal(locked.won, false);
const air = fresh();
tick(air, 1, true);
const vy = air.v;
tick(air, 1, true);
assert(air.v > vy);
console.log("PASS: three checkpoints, locked exit, no double jump");

assert.equal(a.n, 0);
for (const [i, n, want] of [
  [1, 0, 1],
  [1, 1, 1],
  [3, 0, 0],
  [5, 1, 1],
  [5, 2, 3],
]) {
  const s = fresh(),
    p = pads(0)[i];
  Object.assign(s, { x: p.x + p.w / 2, y: p.y, on: i, n });
  for (let f = 0; f < 20; f++) tick(s, 0, false);
  assert.equal(s.n, want, "order or duplicate at " + i);
}
for (const i of [2, 4]) {
  const s = fresh(),
    p = pads(0)[i];
  Object.assign(s, { x: p.x + 35, y: p.y, on: i });
  for (let f = 0; f < 360; f++) {
    tick(s, 0, false);
    const q = pads(s.t)[i];
    assert.equal(s.on, i);
    assert(Math.abs(s.x - q.x - 35) < 1e-6);
    assert.equal(s.y, q.y);
  }
}
console.log(
  "PASS: ordered collection, no duplicates, two 360-frame raft rides",
);
