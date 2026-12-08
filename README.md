# YouTube Music A/B Loop

Loop the part of a YouTube Music track you want to hear again. Open the extension popup to set A and B at the playhead, or use the movable timeline controls to place and drag each point.

## Features

- Set loop points from the timeline or drag the small A/B markers.
- Open a monochrome popup from the Chrome toolbar to set points at the current playhead.
- Inject the controls into an already-open YouTube Music tab without refreshing it.
- Move the compact control panel with its dotted grip.
- Keep using YouTube Music's native play and pause controls.
- No account, tracking, remote service, or build step.
- Uses `activeTab` and `scripting` only after you open the extension on a tab; there are no broad host permissions.

## Load locally in Chrome

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder (the one containing `manifest.json`).
3. Open YouTube Music. Pin **YouTube Music A-B Loop** in Chrome's Extensions menu for quick access.

## Use

1. Click the extension icon. Its popup opens and the timeline controls appear on the current YouTube Music tab without a page refresh.
2. In the popup, choose **Set start now** and **Set end now** to use the current playhead, or use **A** and **B** on the timeline to place exact points.
3. Playback jumps to A and loops inside the range. Drag the timeline markers to fine-tune it.
4. Use **Clear loop points** in the popup or **×** on the timeline to return to normal playback.

## Compatibility

Works with desktop Chrome on Windows, macOS, and Linux. Chrome does not support extensions on Android or iOS. See [the compatibility notes](docs/architecture.md).

## Project files

See [the architecture notes](docs/architecture.md) for the role of each file, [the algorithm notes](docs/algorithm-notes.md) for the timing and complexity details, and [the store listing draft](docs/store-listing.md) for prepared Chrome Web Store copy.

## Run the checks

With Node.js installed, run `node --test` from this folder to check range boundaries, seek completion, playback recovery, manifest scope, and popup assets.
