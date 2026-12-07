# Project layout

This is a small Manifest V3 extension with no build step or runtime dependencies.

- `manifest.json` limits injection to `https://music.youtube.com/*` and declares the store icon.
- `content.js` finds the active YouTube Music timeline, adds the movable panel and markers, and enforces the A/B range against the page's media element.
- `content.css` styles only extension-owned elements using the `ytm-ab-loop` prefix.
- `icon128.png` is the extension and store icon.
- `docs/store-listing.md` contains the prepared Chrome Web Store copy and submission notes.

The panel is positioned in the viewport and can be moved with its dotted grip. The A and B markers stay aligned to the timeline and can be moved by dragging or keyboard arrows. Once both markers exist, loop enforcement is always active; clearing the markers returns playback to YouTube Music's normal behavior.

## Compatibility

The extension targets desktop Chrome and Chromium browsers on Windows, macOS, and Linux. Chrome does not install extensions on Android or iOS. Mobile use requires a browser that supports desktop-style extensions or a separate mobile implementation.
