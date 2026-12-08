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
    },

    createSeekController({ getMedia, getStart, setLooping, schedule, cancelSchedule, fallbackDelay = 1000 }) {
      let sequence = 0;
      let activeSeek = null;

      const cleanup = (seek) => {
        seek.media.removeEventListener("seeked", seek.finish);
        if (seek.timer !== null) cancelSchedule(seek.timer);
        seek.timer = null;
      };

      const cancel = () => {
        sequence += 1;
        if (activeSeek) cleanup(activeSeek);
        activeSeek = null;
        setLooping(false);
      };

      const seekToStart = ({ resumePlayback = true } = {}) => {
        const media = getMedia();
        const start = getStart();
        if (!media || !Number.isFinite(start)) return false;

        const token = ++sequence;
        const inheritedResume = activeSeek?.media === media && activeSeek.shouldResume;
        const shouldResume = resumePlayback && (!media.paused || inheritedResume);
        if (activeSeek) cleanup(activeSeek);
        setLooping(true);

        const seek = { media, shouldResume, timer: null, finish: null };
        seek.finish = () => {
          if (token !== sequence || activeSeek !== seek) return;
          cleanup(seek);
          activeSeek = null;
          setLooping(false);
          if (shouldResume && getMedia() === media && media.paused) {
            try {
              const playRequest = media.play();
              playRequest?.catch(() => {});
            } catch (_) {
              // A rejected play request should not break range enforcement.
            }
          }
        };

        activeSeek = seek;
        media.addEventListener("seeked", seek.finish, { once: true });
        seek.timer = schedule(seek.finish, fallbackDelay);
        try {
          media.currentTime = start;
        } catch (_) {
          if (activeSeek === seek) {
            cleanup(seek);
            activeSeek = null;
            setLooping(false);
          }
          return false;
        }
        return true;
      };

      return Object.freeze({ seekToStart, cancel });
    }
  });

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    globalThis.YtmAbLoopCore = api;
  }
})();
