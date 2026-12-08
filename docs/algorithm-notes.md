# How the loop stays inside A and B

This extension spends its time coordinating with YouTube Music's media element. The work per check is constant: read the current playhead, compare it with A and B, then seek to A if it is outside the half-open interval `[A, B)`. Each check is **O(1)** time and the controller uses **O(1)** extra memory.

It listens to the browser's `seeking`, `timeupdate`, `play`, and `seeked` events. A short 25 ms safety check catches player transitions that do not emit a timely update. A seek stays marked in progress until `seeked` arrives, with a one-second fallback for players that omit the event. New seeks cancel stale timers and carry forward the original playing state so overlapping jumps do not accidentally leave audio paused.

## Why there is no native or machine-learning runtime

The expensive work is decoding and playing the media, which YouTube Music and the browser already do natively. The extension only compares timestamps and updates the existing player. Calling C++/Rust through WebAssembly would add a build step and cross-language boundary without speeding up those browser operations. PyTorch has no role here: there is no model inference or audio analysis, so including it would add substantial download and memory cost without improving loop timing.

The small pure functions are in `loop-core.js` so their boundary and seek edge cases can be tested in Node without a browser. This Rust example shows the same boundary check for learning; the extension itself runs the JavaScript version.

```rust
fn is_outside_loop(time: f64, start: f64, end: f64) -> bool {
    time.is_finite()
        && start.is_finite()
        && end.is_finite()
        && end > start
        && (time < start || time >= end)
}
```
