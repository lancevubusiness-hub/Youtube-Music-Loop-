# YouTube Music A/B Loop

Loop the part of a YouTube Music track you want to hear again. Set A and B on the timeline; playback returns to A and stays inside that range until you clear the markers.

## Features

- Set loop points from the timeline or drag the small A/B markers.
- Move the compact control panel with its dotted grip.
- Keep using YouTube Music's native play and pause controls.
- No account, tracking, remote service, or build step.

## Load locally in Chrome

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder (the one containing `manifest.json`).
3. Open or refresh `https://music.youtube.com`.

## Use

1. Click **A**, then click the timeline at the loop start.
2. Click **B**, then click the timeline at the loop end. Playback jumps back to A and loops between the points.
3. Drag the markers or the dotted grip to adjust the range or move the controls.
4. Click **×** to remove both markers and return to normal playback.

## Compatibility

Works with desktop Chrome on Windows, macOS, and Linux. Chrome does not support extensions on Android or iOS. See [the compatibility notes](docs/architecture.md).

## Project files

See [the architecture notes](docs/architecture.md) for the role of each file and [the store listing draft](docs/store-listing.md) for prepared Chrome Web Store copy.

## Run the checks

With Node.js installed, run `node --test` from this folder to check the loop boundary helpers.
