const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const popupCore = require("../popup-core.js");

const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

test("toolbar action opens a popup and requests only scoped scripting access", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.action.default_popup, "popup.html");
  assert.deepEqual(new Set(manifest.permissions), new Set(["activeTab", "scripting"]));
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.content_scripts, undefined);
});

test("all popup and runtime assets referenced by the manifest exist", () => {
  const runtimeFiles = [
    manifest.action.default_popup,
    "popup.css",
    "popup.js",
    "popup-core.js",
    "content.css",
    "content.js",
    "loop-core.js",
    manifest.icons["128"],
    manifest.action.default_icon["128"]
  ];
  for (const file of runtimeFiles) assert.equal(fs.existsSync(path.join(root, file)), true, `${file} exists`);
});

test("popup injects only on the exact YouTube Music origin", () => {
  const popup = fs.readFileSync(path.join(root, "popup.js"), "utf8");
  assert.match(popup, /isYouTubeMusicUrl\(tab\.url\)/);
  assert.match(popup, /chrome\.scripting\.executeScript/);
  assert.match(popup, /chrome\.scripting\.insertCSS/);
});

test("origin guard rejects lookalike, insecure, and malformed URLs", () => {
  assert.equal(popupCore.isYouTubeMusicUrl("https://music.youtube.com/watch?v=track"), true);
  assert.equal(popupCore.isYouTubeMusicUrl("http://music.youtube.com/watch?v=track"), false);
  assert.equal(popupCore.isYouTubeMusicUrl("https://music.youtube.com.evil.example/"), false);
  assert.equal(popupCore.isYouTubeMusicUrl("https://youtube.com/"), false);
  assert.equal(popupCore.isYouTubeMusicUrl("not a url"), false);
});
