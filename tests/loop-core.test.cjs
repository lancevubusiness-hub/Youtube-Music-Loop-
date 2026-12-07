const test = require("node:test");
const assert = require("node:assert/strict");
const loopCore = require("../loop-core.js");

test("clamps marker positions to the track", () => {
  assert.equal(loopCore.clampTime(-3, 100), 0);
  assert.equal(loopCore.clampTime(101, 100), 100);
  assert.equal(loopCore.clampTime(42.5, 100), 42.5);
});

test("rejects invalid durations and positions", () => {
  assert.equal(loopCore.clampTime(3, 0), null);
  assert.equal(loopCore.clampTime(Number.NaN, 100), null);
  assert.equal(loopCore.clampTime(3, Number.POSITIVE_INFINITY), null);
});

test("keeps playback inside the half-open A/B range", () => {
  assert.equal(loopCore.isOutsideLoop(9.99, 10, 20), true);
  assert.equal(loopCore.isOutsideLoop(10, 10, 20), false);
  assert.equal(loopCore.isOutsideLoop(19.999, 10, 20), false);
  assert.equal(loopCore.isOutsideLoop(20, 10, 20), true);
});

test("does not enforce incomplete or invalid loop ranges", () => {
  assert.equal(loopCore.isOutsideLoop(5, 5, 5), false);
  assert.equal(loopCore.isOutsideLoop(5, 8, 5), false);
  assert.equal(loopCore.isOutsideLoop(Number.NaN, 1, 2), false);
});
