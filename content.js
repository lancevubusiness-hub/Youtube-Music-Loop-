(() => {
  "use strict";

  const loopCore = window.YtmAbLoopCore;
  const MIN_LOOP_SECONDS = 0.25;
  const state = {
    start: null,
    end: null,
    armed: null,
    enabled: false,
    trackKey: "",
    looping: false,
    draggingPanel: false,
    panelPosition: null
  };

  let progressBar = null;
  let layer = null;
  let media = null;
  let markerA = null;
  let markerB = null;
  let lineA = null;
  let lineB = null;
  let controls = null;
  let dragHandle = null;
  let setAButton = null;
  let setBButton = null;
  let clearButton = null;
  let statusText = null;
  let syncQueued = false;
  let seekSequence = 0;
  let seekFallbackTimer = 0;
  let activeSeekCleanup = null;

  const formatTime = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) return "--:--";
    const total = Math.floor(seconds);
    const minutes = Math.floor(total / 60);
    const remainder = String(total % 60).padStart(2, "0");
    if (minutes >= 60) {
      return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${remainder}`;
    }
    return `${minutes}:${remainder}`;
  };

  function getDuration() {
    if (media && Number.isFinite(media.duration) && media.duration > 0) return media.duration;
    const max = Number(progressBar?.getAttribute("aria-valuemax"));
    return Number.isFinite(max) && max > 0 ? max : 0;
  }

  function getTrackKey() {
    const title = document.querySelector(".ytmusicTrackInfoTitle")?.textContent?.trim()
      || document.title
      || "";
    const source = media?.currentSrc || media?.getAttribute("src") || "";
    return [title, source].join("|");
  }

  function render() {
    if (!layer) return;
    const duration = getDuration();
    const startPct = state.start !== null && duration ? (state.start / duration) * 100 : 0;
    const endPct = state.end !== null && duration ? (state.end / duration) * 100 : 0;

    markerA.hidden = state.start === null;
    markerB.hidden = state.end === null;
    lineA.hidden = state.start === null;
    lineB.hidden = state.end === null;
    if (state.start !== null) {
      markerA.style.left = `${startPct}%`;
      markerA.setAttribute("aria-label", `Loop start A at ${formatTime(state.start)}. Drag to adjust.`);
      lineA.style.left = `${startPct}%`;
    }
    if (state.end !== null) {
      markerB.style.left = `${endPct}%`;
      markerB.setAttribute("aria-label", `Loop end B at ${formatTime(state.end)}. Drag to adjust.`);
      lineB.style.left = `${endPct}%`;
    }

    setAButton.textContent = state.start === null ? "A" : `A ${formatTime(state.start)}`;
    setBButton.textContent = state.end === null ? "B" : `B ${formatTime(state.end)}`;
    setAButton.classList.toggle("ytm-ab-armed", state.armed === "start");
    setBButton.classList.toggle("ytm-ab-armed", state.armed === "end");
    setAButton.setAttribute("aria-pressed", String(state.armed === "start"));
    setBButton.setAttribute("aria-pressed", String(state.armed === "end"));
    clearButton.disabled = state.start === null && state.end === null;
    statusText.textContent = state.start !== null && state.end !== null
      ? `${formatTime(state.start)}–${formatTime(state.end)}`
      : state.armed ? `Click timeline for ${state.armed === "start" ? "A" : "B"}` : "Set A, then B";
  }

  function seekToStart({ resumePlayback = true } = {}) {
    if (!media || state.start === null) return;
    const targetMedia = media;
    const shouldResume = resumePlayback && !targetMedia.paused;
    const token = ++seekSequence;
    activeSeekCleanup?.();
    state.looping = true;

    const finishSeek = () => {
      if (token !== seekSequence) return;
      targetMedia.removeEventListener("seeked", finishSeek);
      window.clearTimeout(seekFallbackTimer);
      seekFallbackTimer = 0;
      activeSeekCleanup = null;
      state.looping = false;

      // Some YTM seeks pause playback as part of the timeline interaction.
      // Resume only if the player was already running when the loop seek began.
      if (shouldResume && media === targetMedia && targetMedia.paused) {
        const playRequest = targetMedia.play();
        playRequest?.catch(() => {});
      }
    };

    activeSeekCleanup = () => {
      targetMedia.removeEventListener("seeked", finishSeek);
      window.clearTimeout(seekFallbackTimer);
      seekFallbackTimer = 0;
    };
    targetMedia.addEventListener("seeked", finishSeek, { once: true });
    try {
      targetMedia.currentTime = state.start;
    } catch (_) {
      activeSeekCleanup?.();
      activeSeekCleanup = null;
      state.looping = false;
      return;
    }
    seekFallbackTimer = window.setTimeout(finishSeek, 1000);
  }

  function activateLoop() {
    if (state.start === null || state.end === null || state.end <= state.start) return;
    state.enabled = true;
    seekToStart();
    render();
  }

  function resetRange() {
    state.start = null;
    state.end = null;
    state.armed = null;
    state.enabled = false;
    state.looping = false;
    render();
  }

  function clampTime(value) {
    return loopCore.clampTime(value, getDuration());
  }

  function setMarker(kind, value) {
    const time = clampTime(value);
    if (time === null) return;
    const minGap = Math.min(MIN_LOOP_SECONDS, getDuration() / 2);
    if (kind === "start") {
      state.start = state.end === null ? time : Math.min(time, Math.max(0, state.end - minGap));
    } else {
      state.end = state.start === null ? time : Math.max(time, Math.min(getDuration(), state.start + minGap));
    }
    if (state.start !== null && state.end !== null && state.end > state.start) state.enabled = true;
    render();
  }

  function createButton(text, className, title) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = text;
    button.title = title;
    return button;
  }

  function placePanel(left, top) {
    if (!controls) return;
    const rect = controls.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
    const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
    state.panelPosition = {
      left: Math.max(8, Math.min(maxLeft, left)),
      top: Math.max(8, Math.min(maxTop, top))
    };
    controls.style.left = `${state.panelPosition.left}px`;
    controls.style.top = `${state.panelPosition.top}px`;
  }

  function positionPanelInitially() {
    if (state.panelPosition) {
      placePanel(state.panelPosition.left, state.panelPosition.top);
      return;
    }
    const barRect = progressBar.getBoundingClientRect();
    const panelRect = controls.getBoundingClientRect();
    placePanel(barRect.right - panelRect.width, barRect.top - panelRect.height - 8);
  }

  function activateFromTimeline(event) {
    if (!state.armed || event.target.closest?.("#ytm-ab-loop-layer")) return;
    const duration = getDuration();
    const rect = progressBar.getBoundingClientRect();
    if (!duration || rect.width <= 0) return;
    const fraction = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    setMarker(state.armed, fraction * duration);
    state.armed = null;
    // This click is choosing a marker, not a normal seek. Letting YTM's slider
    // handler run afterward can override the A seek and leave playback paused.
    event.preventDefault();
    event.stopImmediatePropagation();
    if (state.start !== null && state.end !== null) activateLoop();
    render();
  }

  function createUI() {
    if (!progressBar || layer?.isConnected) return;
    layer?.remove();
    layer = document.createElement("div");
    layer.id = "ytm-ab-loop-layer";
    layer.setAttribute("aria-label", "A-B loop markers");

    lineA = document.createElement("div");
    lineA.className = "ytm-ab-line";
    lineB = document.createElement("div");
    lineB.className = "ytm-ab-line ytm-ab-line-end";
    layer.append(lineA, lineB);

    markerA = createButton("A", "ytm-ab-marker", "Drag loop start (A)");
    markerA.dataset.kind = "start";
    markerB = createButton("B", "ytm-ab-marker ytm-ab-marker-end", "Drag loop end (B)");
    markerB.dataset.kind = "end";
    layer.append(markerA, markerB);

    controls = document.createElement("div");
    controls.className = "ytm-ab-controls";
    dragHandle = createButton("⠿", "ytm-ab-drag", "Drag to move the loop controls");
    dragHandle.setAttribute("aria-label", "Move loop controls");
    setAButton = createButton("A", "ytm-ab-set-a", "Set loop start A, then click the timeline");
    setBButton = createButton("B", "ytm-ab-set-b", "Set loop end B, then click the timeline");
    clearButton = createButton("×", "ytm-ab-clear", "Clear both loop points and return to normal playback");
    statusText = document.createElement("span");
    statusText.className = "ytm-ab-status";
    statusText.setAttribute("aria-live", "polite");
    controls.append(dragHandle, setAButton, setBButton, clearButton, statusText);
    layer.append(controls);
    document.body.append(layer);
    positionPanelInitially();

    setAButton.addEventListener("click", (event) => {
      event.stopPropagation();
      state.armed = state.armed === "start" ? null : "start";
      render();
    });
    setBButton.addEventListener("click", (event) => {
      event.stopPropagation();
      state.armed = state.armed === "end" ? null : "end";
      render();
    });
    clearButton.addEventListener("click", (event) => {
      event.stopPropagation();
      resetRange();
    });

    dragHandle.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const rect = controls.getBoundingClientRect();
      dragHandle.setPointerCapture(event.pointerId);
      state.draggingPanel = true;
      state.dragOffset = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    });
    dragHandle.addEventListener("pointermove", (event) => {
      if (!state.draggingPanel) return;
      placePanel(event.clientX - state.dragOffset.x, event.clientY - state.dragOffset.y);
    });
    const stopPanelDrag = () => { state.draggingPanel = false; };
    dragHandle.addEventListener("pointerup", stopPanelDrag);
    dragHandle.addEventListener("pointercancel", stopPanelDrag);

    for (const marker of [markerA, markerB]) {
      marker.addEventListener("pointerdown", (event) => {
        event.stopPropagation();
        marker.setPointerCapture(event.pointerId);
        marker.dataset.dragging = "true";
      });
      marker.addEventListener("pointermove", (event) => {
        if (marker.dataset.dragging !== "true") return;
        const rect = progressBar.getBoundingClientRect();
        const duration = getDuration();
        if (duration && rect.width > 0) {
          const fraction = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
          setMarker(marker.dataset.kind, fraction * duration);
        }
        event.stopPropagation();
      });
      const finishDrag = (event) => {
        marker.dataset.dragging = "false";
        if (state.start !== null && state.end !== null) activateLoop();
        event.stopPropagation();
      };
      marker.addEventListener("pointerup", finishDrag);
      marker.addEventListener("pointercancel", finishDrag);
      marker.addEventListener("click", (event) => event.stopPropagation());
      marker.addEventListener("keydown", (event) => {
        const current = marker.dataset.kind === "start" ? state.start : state.end;
        if (current === null || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        const step = event.shiftKey ? 5 : 1;
        setMarker(marker.dataset.kind, current + (event.key === "ArrowRight" ? step : -step));
        if (state.start !== null && state.end !== null) activateLoop();
      });
    }

    progressBar.addEventListener("click", activateFromTimeline, true);
    render();
  }

  function enforceLoopBounds() {
    if (!media || !state.enabled || state.start === null || state.end === null || state.looping) return;
    const time = media.currentTime;
    if (loopCore.isOutsideLoop(time, state.start, state.end)) seekToStart();
  }

  function onSeeking() {
    if (!media || !state.enabled || state.start === null || state.end === null || state.looping) return;
    if (loopCore.isOutsideLoop(media.currentTime, state.start, state.end)) {
      seekToStart({ resumePlayback: !media.paused });
    }
  }

  function setMedia(nextMedia) {
    if (media === nextMedia) return;
    if (media) {
      media.removeEventListener("timeupdate", enforceLoopBounds);
      media.removeEventListener("seeking", onSeeking);
      media.removeEventListener("play", onSeeking);
    }
    seekSequence += 1;
    activeSeekCleanup?.();
    activeSeekCleanup = null;
    state.looping = false;
    media = nextMedia;
    if (media) {
      media.addEventListener("timeupdate", enforceLoopBounds);
      media.addEventListener("seeking", onSeeking);
      media.addEventListener("play", onSeeking);
      media.addEventListener("loadedmetadata", render);
    }
    const key = getTrackKey();
    if (key) state.trackKey = key;
    resetRange();
  }

  function sync() {
    const nextBar = document.querySelector(".ytMusicMiniPlayerProgressBar")
      || document.querySelector("ytmusic-player-bar tp-yt-paper-slider#progress-bar")
      || document.querySelector("ytmusic-player-bar #progress-bar")
      || document.querySelector("#progress-bar");
    if (nextBar && nextBar !== progressBar) {
      layer?.remove();
      progressBar = nextBar;
      layer = null;
      controls = null;
      createUI();
    }

    if (progressBar && layer) {
      const rect = progressBar.getBoundingClientRect();
      const visible = rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
      layer.style.display = visible ? "block" : "none";
      layer.style.left = `${rect.left}px`;
      layer.style.top = `${rect.top}px`;
      layer.style.width = `${rect.width}px`;
      layer.style.height = `${rect.height}px`;
      if (controls && state.panelPosition && !state.draggingPanel) {
        placePanel(state.panelPosition.left, state.panelPosition.top);
      }
    }

    const nextMedia = document.querySelector("video.html5-main-video") || document.querySelector("video");
    if (nextMedia !== media) setMedia(nextMedia);

    const key = getTrackKey();
    if (key && state.trackKey && key !== state.trackKey) {
      state.trackKey = key;
      resetRange();
    } else if (key && !state.trackKey) {
      state.trackKey = key;
    }
    render();
  }

  function queueSync() {
    if (syncQueued) return;
    syncQueued = true;
    window.setTimeout(() => {
      syncQueued = false;
      sync();
    }, 100);
  }

  const observer = new MutationObserver(queueSync);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("yt-navigate-finish", queueSync);
  window.addEventListener("resize", queueSync);
  document.addEventListener("scroll", queueSync, true);
  window.setInterval(sync, 1000);
  window.setInterval(enforceLoopBounds, 25);
  sync();
})();
