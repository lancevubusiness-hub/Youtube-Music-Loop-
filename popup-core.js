(() => {
  "use strict";

  const api = Object.freeze({
    isYouTubeMusicUrl(value) {
      try {
        return new URL(value).origin === "https://music.youtube.com";
      } catch (_) {
        return false;
      }
    }
  });

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    globalThis.YtmPopupCore = api;
  }
})();
