# Changelog

## 1.1.1 — 2026-12-08

- Remove the floating control panel from the extension popup's opening flow so the toolbar popup is the single surface.
- Keep timeline markers visible while the optional control panel is hidden.
- Refine the A/B controls with larger monochrome targets, a softer system font, and a cleaner popup first paint.

## 1.1.0 — 2026-12-08

- Rename the extension to **YouTube Music Looper** across Chrome, the popup, and the store listing.
- Prepare a clean release package with only the files the extension needs.
- Keep the release package limited to the extension's runtime files, with no external dependencies.

## 1.0.0

- Add draggable A/B markers for YouTube Music playback.
- Loop the selected range and restart at A when both markers are set.
- Add a compact, movable timeline control panel and monochrome loop icon.
- Add a toolbar popup that sets points from the playhead and injects controls without a page reload.
- Coordinate seeks to prevent overlapping jumps and resume playback after interrupted seeks.
