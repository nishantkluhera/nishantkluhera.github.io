import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { createApp, isBlockedPath } = require("./server.js");

test("isBlockedPath rejects dotfiles and server/package files", () => {
  assert.equal(isBlockedPath("/server.js"), true);
  assert.equal(isBlockedPath("/package.json"), true);
  assert.equal(isBlockedPath("/metadata.json"), true);
  assert.equal(isBlockedPath("/.claude/launch.json"), true);
  assert.equal(isBlockedPath("/node_modules/express/package.json"), true);
  assert.equal(isBlockedPath("/"), false);
  assert.equal(isBlockedPath("/style.css"), false);
  assert.equal(isBlockedPath("/script.js"), false);
});

test("static server serves index.html, assets, blocks internal files, and returns 404.html", async () => {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });

  try {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.match(homeHtml, /Nishant Luhera/);
    assert.doesNotMatch(homeHtml, /Kernel Panic/i);
    assert.doesNotMatch(homeHtml, /Spider-Punk/i);
    assert.doesNotMatch(homeHtml, /Founding Engineer/i);

    const heroArtRes = await fetch(
      `${baseUrl}/src/assets/images/hero_systems_collage_1797959953020.jpg`,
    );
    assert.equal(heroArtRes.status, 200);

    const studioArtRes = await fetch(
      `${baseUrl}/src/assets/images/studio_craft_collage_1797959952668.jpg`,
    );
    assert.equal(studioArtRes.status, 200);

    const cssRes = await fetch(`${baseUrl}/style.css`);
    assert.equal(cssRes.status, 200);

    const jsRes = await fetch(`${baseUrl}/script.js`);
    assert.equal(jsRes.status, 200);

    const blockedRes = await fetch(`${baseUrl}/server.js`);
    assert.equal(blockedRes.status, 404);

    const notFoundRes = await fetch(`${baseUrl}/non-existent-route`);
    assert.equal(notFoundRes.status, 404);
    const notFoundHtml = await notFoundRes.text();
    assert.match(notFoundHtml, /404/);
    assert.doesNotMatch(notFoundHtml, /Kernel Panic/i);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
