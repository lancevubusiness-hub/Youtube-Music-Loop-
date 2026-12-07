(() => {
  "use strict";

  const api = Object.freeze({
    clampTime(value, duration) {
      if (!Number.isFinite(value) || !Number.isFinite(duration) || duration <= 0) return null;
      return Math.max(0, Math.min(duration, value));
    },

    isOutsideLoop(time, start, end) {
      if (![time, start, end].every(Number.isFinite) || end <= start) return false;
      return time < start || time >= end;
    }
  });

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    globalThis.YtmAbLoopCore = api;
  }
})();
