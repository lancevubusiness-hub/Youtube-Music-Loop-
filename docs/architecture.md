# Project layout

This is a small Manifest V3 extension with no build step or runtime dependencies.

- `manifest.json` declares the toolbar popup, store icon, and the `activeTab` and `scripting` permissions.
- `popup.html`, `popup.css`, and `popup.js` provide the toolbar UI and inject the content controls only after the user opens the popup on YouTube Music; `popup-core.js` provides the tested exact-origin guard.
- `loop-core.js` contains DOM-independent range and seek coordination helpers used by the player and unit tests.
- `content.js` finds the active YouTube Music timeline, adds the movable panel and markers, handles popup commands, and enforces the A/B range against the page's media element.
- `content.css` styles only extension-owned elements using the `ytm-ab-loop` prefix.
- `icon128.png` is the extension and store icon.
- `docs/store-listing.md` contains the prepared Chrome Web Store copy and submission notes.
- `tests/loop-core.test.cjs` covers clamping, seek completion, cancellation, and playback recovery with Node's built-in test runner.
- `tests/manifest.test.cjs` checks popup wiring, permission scope, and required assets.
- `docs/algorithm-notes.md` explains the constant-time range check and why native/ML dependencies would not improve playback.

The extension has no broad site access. Opening its popup grants temporary access to the active tab; the popup injects scripts only when the tab's origin is exactly `https://music.youtube.com`. It does not store or transmit page data. Loop seeks wait for `seeked` (with a one-second fallback), cancel stale jumps, and resume playback only when it had been playing before the seek.

The panel is positioned in the viewport and can be moved with its dotted grip. The A and B markers stay aligned to the timeline and can be moved by dragging or keyboard arrows. Once both markers exist, loop enforcement is always active; clearing the markers returns playback to YouTube Music's normal behavior.

## Compatibility

The extension targets desktop Chrome and Chromium browsers on Windows, macOS, and Linux. Chrome does not install extensions on Android or iOS. Mobile use requires a browser that supports desktop-style extensions or a separate mobile implementation.
