# Project layout

This is a small Manifest V3 extension with no build step or runtime dependencies.

- `manifest.json` limits injection to `https://music.youtube.com/*` and declares the store icon.
- `loop-core.js` contains the small, DOM-independent boundary helpers used by the player and unit tests.
- `content.js` finds the active YouTube Music timeline, adds the movable panel and markers, and enforces the A/B range against the page's media element.
- `content.css` styles only extension-owned elements using the `ytm-ab-loop` prefix.
- `icon128.png` is the extension and store icon.
- `docs/store-listing.md` contains the prepared Chrome Web Store copy and submission notes.
- `tests/loop-core.test.cjs` covers clamping and loop-boundary behavior with Node's built-in test runner.

The extension requests no broad browser permissions. Its scripts run only on YouTube Music. Loop seeks wait for `seeked` (with a one-second fallback), avoid overlapping jumps, and resume playback only when it had been playing before the seek.

The panel is positioned in the viewport and can be moved with its dotted grip. The A and B markers stay aligned to the timeline and can be moved by dragging or keyboard arrows. Once both markers exist, loop enforcement is always active; clearing the markers returns playback to YouTube Music's normal behavior.

## Compatibility

The extension targets desktop Chrome and Chromium browsers on Windows, macOS, and Linux. Chrome does not install extensions on Android or iOS. Mobile use requires a browser that supports desktop-style extensions or a separate mobile implementation.
