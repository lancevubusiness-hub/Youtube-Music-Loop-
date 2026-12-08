(() => {
  "use strict";

  const elements = {
    title: document.querySelector("#track-title"),
    playhead: document.querySelector("#playhead"),
    loopLabel: document.querySelector("#loop-label"),
    loopStatus: document.querySelector("#loop-status"),
    setA: document.querySelector("#set-a"),
    setB: document.querySelector("#set-b"),
    toggle: document.querySelector("#toggle-controls"),
    clear: document.querySelector("#clear-loop"),
    feedback: document.querySelector("#feedback")
  };

  let activeTabId = null;
  let refreshTimer = 0;
  let controlsHiddenByPopup = false;

  function formatTime(value) {
    if (!Number.isFinite(value) || value < 0) return "--:--";
    const seconds = Math.floor(value);
    const minutes = Math.floor(seconds / 60);
    const remainder = String(seconds % 60).padStart(2, "0");
    return `${minutes}:${remainder}`;
  }

  function setUnavailable(message) {
    elements.title.textContent = "YouTube Music isn’t open";
    elements.playhead.textContent = "--:--";
    elements.loopLabel.textContent = "Open music.youtube.com to use the looper.";
    elements.loopStatus.textContent = "Unavailable";
    elements.feedback.textContent = message;
  }

  async function send(type) {
    if (activeTabId === null) throw new Error("YouTube Music is not active.");
    return chrome.tabs.sendMessage(activeTabId, { type });
  }

  async function setPanelNodeVisibility(visible) {
    if (activeTabId === null) return;
    await chrome.scripting.executeScript({
      target: { tabId: activeTabId },
      func: (isVisible) => {
        document.documentElement.dataset.ytmAbPanelVisible = String(isVisible);
        const panel = document.querySelector("#ytm-ab-loop-layer .ytm-ab-controls");
        if (panel) panel.hidden = !isVisible;
      },
      args: [visible]
    });
  }

  async function setFloatingControlsVisible(visible) {
    controlsHiddenByPopup = !visible;
    let state = null;
    try {
      state = await send(visible ? "YTM_AB_SHOW" : "YTM_AB_HIDE");
    } catch (_) {
      // The DOM fallback also handles a content script left over from an older extension version.
    }
    await setPanelNodeVisibility(visible);
    if (state) render(state);
  }

  async function connect() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !window.YtmPopupCore.isYouTubeMusicUrl(tab.url)) {
      setUnavailable("Switch to a YouTube Music tab, then open this extension.");
      return;
    }

    activeTabId = tab.id;
    try {
      await setPanelNodeVisibility(false);
    } catch (_) {
      // The panel may not have been injected yet.
    }
    try {
      await send("YTM_AB_GET_STATE");
    } catch (_) {
      try {
        await chrome.scripting.insertCSS({ target: { tabId: activeTabId }, files: ["content.css"] });
        await chrome.scripting.executeScript({
          target: { tabId: activeTabId },
          files: ["loop-core.js", "content.js"]
        });
      } catch (_) {
        setUnavailable("Chrome couldn’t attach the controls to this tab. Reopen YouTube Music and try again.");
        return;
      }
    }

    try {
      await setFloatingControlsVisible(false);
      await refresh();
      refreshTimer = window.setInterval(refresh, 500);
    } catch (_) {
      setUnavailable("The page is still starting. Close and reopen this panel in a moment.");
    }
  }

  function render(state) {
    elements.title.textContent = state.title || "YouTube Music";
    elements.playhead.textContent = `${formatTime(state.currentTime)} / ${formatTime(state.duration)}`;
    elements.loopLabel.textContent = state.start !== null && state.end !== null
      ? `${formatTime(state.start)}  →  ${formatTime(state.end)}`
      : state.start !== null ? `A at ${formatTime(state.start)} · set B to finish` : "Choose a start and end";
    const active = state.enabled && state.start !== null && state.end !== null;
    elements.loopStatus.textContent = active ? "Loop active" : "Ready";
    elements.loopStatus.dataset.active = String(active);
    const controlsVisible = state.uiVisible && !controlsHiddenByPopup;
    elements.toggle.textContent = controlsVisible ? "Hide timeline controls" : "Show timeline controls";
    elements.setA.disabled = !state.duration;
    elements.setB.disabled = !state.duration;
    elements.toggle.disabled = false;
    elements.clear.disabled = state.start === null && state.end === null;
  }

  async function refresh() {
    try {
      render(await send("YTM_AB_GET_STATE"));
      elements.feedback.textContent = "";
    } catch (_) {
      window.clearInterval(refreshTimer);
      setUnavailable("The YouTube Music tab is no longer available.");
    }
  }

  async function runCommand(type, successMessage) {
    try {
      render(await send(type));
      elements.feedback.textContent = successMessage;
    } catch (_) {
      elements.feedback.textContent = "Could not update the loop. Reopen the extension panel.";
    }
  }

  elements.setA.addEventListener("click", () => runCommand("YTM_AB_SET_A_NOW", "Start point set at the playhead."));
  elements.setB.addEventListener("click", () => runCommand("YTM_AB_SET_B_NOW", "End point set; the loop starts at A."));
  elements.toggle.addEventListener("click", async () => {
    try {
      await setFloatingControlsVisible(controlsHiddenByPopup);
      elements.feedback.textContent = "Timeline controls updated.";
    } catch (_) {
      elements.feedback.textContent = "Could not update the timeline controls.";
    }
  });
  elements.clear.addEventListener("click", () => runCommand("YTM_AB_CLEAR", "Loop points cleared."));
  window.addEventListener("unload", () => window.clearInterval(refreshTimer));

  connect().catch(() => setUnavailable("Could not connect to the active tab."));
})();
