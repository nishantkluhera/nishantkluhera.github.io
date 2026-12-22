const express = require("express");
const path = require("path");

const BLOCKED_SEGMENTS = new Set([
  "server.js",
  "server.test.mjs",
  "package.json",
  "package-lock.json",
  "metadata.json",
  "node_modules",
  "LICENSE",
  "README.md",
]);

function isBlockedPath(reqPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(reqPath);
  } catch {
    return true;
  }
  const segments = decoded.split("/").filter(Boolean);
  return segments.some(
    (seg) => seg.startsWith(".") || BLOCKED_SEGMENTS.has(seg),
  );
}

function createApp(rootDir = __dirname) {
  const app = express();
  const notFoundPage = path.join(rootDir, "404.html");

  app.disable("x-powered-by");

  app.use((req, res, next) => {
    if (isBlockedPath(req.path)) {
      return res.status(404).sendFile(notFoundPage);
    }
    next();
  });

  app.use(
    express.static(rootDir, {
      dotfiles: "ignore",
      index: "index.html",
      extensions: ["html"],
    }),
  );

  app.use((req, res) => {
    res.status(404).sendFile(notFoundPage);
  });

  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const host = "0.0.0.0";
  const app = createApp();
  app.listen(port, host, () => {
    console.log(`Server listening on http://${host}:${port}`);
  });
}

module.exports = { createApp, isBlockedPath };
