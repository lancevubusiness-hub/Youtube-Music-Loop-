const test = require("node:test");
const assert = require("node:assert/strict");
const loopCore = require("../loop-core.js");

function fakeClock() {
  let nextId = 0;
  const timers = new Map();
  return {
    schedule(callback) {
      const id = ++nextId;
      timers.set(id, callback);
      return id;
    },
    cancel(id) { timers.delete(id); },
    runAll() {
      for (const [id, callback] of [...timers]) {
        if (!timers.has(id)) continue;
        timers.delete(id);
        callback();
      }
    },
    get pending() { return timers.size; }
  };
}

function fakeMedia({ paused = false, pauseOnSeek = false, throwOnSeek = false } = {}) {
  const listeners = new Map();
  let currentTime = 5;
  return {
    paused,
    pauseOnSeek,
    throwOnSeek,
    playCalls: 0,
    get currentTime() { return currentTime; },
    set currentTime(value) {
      if (this.throwOnSeek) throw new Error("seek rejected");
      currentTime = value;
      if (this.pauseOnSeek) this.paused = true;
    },
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(listener);
    },
    removeEventListener(type, listener) { listeners.get(type)?.delete(listener); },
    dispatch(type) {
      for (const listener of [...(listeners.get(type) || [])]) listener();
    },
    play() {
      this.playCalls += 1;
      this.paused = false;
      return Promise.resolve();
    }
  };
}

function seekFixture(media, start = 12) {
  const clock = fakeClock();
  const state = { looping: false };
  const current = { media, start };
  const controller = loopCore.createSeekController({
    getMedia: () => current.media,
    getStart: () => current.start,
    setLooping: (looping) => { state.looping = looping; },
    schedule: (callback) => clock.schedule(callback),
    cancelSchedule: (id) => clock.cancel(id)
  });
  return { controller, clock, state, current };
}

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

test("waits for seek completion and resumes a player paused by the seek", () => {
  const media = fakeMedia({ pauseOnSeek: true });
  const { controller, clock, state } = seekFixture(media);
  assert.equal(controller.seekToStart(), true);
  assert.equal(media.currentTime, 12);
  assert.equal(state.looping, true);
  assert.equal(media.playCalls, 0);

  media.dispatch("seeked");
  assert.equal(state.looping, false);
  assert.equal(media.paused, false);
  assert.equal(media.playCalls, 1);
  assert.equal(clock.pending, 0);
});

test("does not start playback when the player was paused before seeking", () => {
  const media = fakeMedia({ paused: true, pauseOnSeek: true });
  const { controller, state } = seekFixture(media);
  controller.seekToStart();
  media.dispatch("seeked");
  assert.equal(media.paused, true);
  assert.equal(media.playCalls, 0);
  assert.equal(state.looping, false);
});

test("does not call play when the player remains running through a seek", () => {
  const media = fakeMedia();
  const { controller, state } = seekFixture(media);
  controller.seekToStart();
  media.dispatch("seeked");
  assert.equal(media.paused, false);
  assert.equal(media.playCalls, 0);
  assert.equal(state.looping, false);
});

test("uses the fallback if the browser never emits seeked", () => {
  const media = fakeMedia({ pauseOnSeek: true });
  const { controller, clock, state } = seekFixture(media);
  controller.seekToStart();
  clock.runAll();
  assert.equal(state.looping, false);
  assert.equal(media.paused, false);
  assert.equal(media.playCalls, 1);
});

test("a newer loop seek supersedes an older in-flight seek", () => {
  const media = fakeMedia({ pauseOnSeek: true });
  const { controller, clock, state, current } = seekFixture(media, 12);
  controller.seekToStart();
  current.start = 20;
  controller.seekToStart();
  assert.equal(media.currentTime, 20);
  assert.equal(clock.pending, 1);

  media.dispatch("seeked");
  assert.equal(state.looping, false);
  assert.equal(media.playCalls, 1);
  assert.equal(clock.pending, 0);
});

test("cancelling a seek prevents a replaced player from resuming", () => {
  const originalMedia = fakeMedia({ pauseOnSeek: true });
  const replacementMedia = fakeMedia({ paused: true });
  const current = { media: originalMedia, start: 12 };
  const clock = fakeClock();
  const state = { looping: false };
  const controller = loopCore.createSeekController({
    getMedia: () => current.media,
    getStart: () => current.start,
    setLooping: (looping) => { state.looping = looping; },
    schedule: (callback) => clock.schedule(callback),
    cancelSchedule: (id) => clock.cancel(id)
  });

  controller.seekToStart();
  current.media = replacementMedia;
  controller.cancel();
  originalMedia.dispatch("seeked");
  assert.equal(originalMedia.playCalls, 0);
  assert.equal(state.looping, false);
  assert.equal(clock.pending, 0);
});

test("does nothing when media is missing or the start point is invalid", () => {
  const media = fakeMedia();
  const { controller, clock, state, current } = seekFixture(media);
  current.media = null;
  assert.equal(controller.seekToStart(), false);
  current.media = media;
  current.start = Number.POSITIVE_INFINITY;
  assert.equal(controller.seekToStart(), false);
  assert.equal(clock.pending, 0);
  assert.equal(state.looping, false);
});

test("releases the seek lock if the media element rejects a seek", () => {
  const media = fakeMedia({ throwOnSeek: true });
  const { controller, clock, state } = seekFixture(media);
  assert.equal(controller.seekToStart(), false);
  assert.equal(state.looping, false);
  assert.equal(clock.pending, 0);
  media.dispatch("seeked");
  assert.equal(media.playCalls, 0);
});

test("handles a rejected play request without leaking an error", async () => {
  const media = fakeMedia({ pauseOnSeek: true });
  media.play = () => {
    media.playCalls += 1;
    return Promise.reject(new Error("play blocked"));
  };
  const { controller, clock, state } = seekFixture(media);
  controller.seekToStart();
  media.dispatch("seeked");
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(media.playCalls, 1);
  assert.equal(state.looping, false);
  assert.equal(clock.pending, 0);
});
