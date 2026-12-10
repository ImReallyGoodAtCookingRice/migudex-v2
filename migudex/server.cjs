/* Prasant Baral | Local MIGUDEX server */
const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
const { createGzip } = require("node:zlib");
const { pipeline, Readable } = require("node:stream");
const hub = require("./scripts/competitive.cjs");
const game = require("./scripts/game-profile.cjs");
const root = __dirname,
  port = Number(process.env.PORT || 5502);
function acceptsGzip(req) {
  const encodings = (req.headers["accept-encoding"] || "").toLowerCase().split(",").map(part => part.trim());
  const entry = encodings.find(part => /^gzip(?:\s*;|$)/.test(part)) ??
    encodings.find(part => /^\*(?:\s*;|$)/.test(part));
  if (!entry) return false;
  const quality = /;\s*q\s*=\s*([\d.]+)/.exec(entry);
  return !quality || Number(quality[1]) > 0;
}

// Strings and readable streams share the same on-the-wire representation.
// Precompressed art and fonts go directly to the socket.
function send(res, status, type, content, size, cache) {
  const text = /^(text\/|application\/json|image\/svg\+xml)/.test(type);
  const compressed = text && size >= 1024 && acceptsGzip(res.req);
  res.writeHead(status, {
    "Content-Type": type + (text ? "; charset=utf-8" : ""),
    "Cache-Control": cache,
    "X-Content-Type-Options": "nosniff",
    ...(text ? {Vary: "Accept-Encoding"} : {}),
    ...(compressed ? {"Content-Encoding": "gzip"} : {"Content-Length": size}),
  });
  if (res.req.method === "HEAD") {
    if (typeof content !== "string") content.destroy();
    return res.end();
  }
  if (!compressed && typeof content === "string") return res.end(content);
  const source = typeof content === "string" ? Readable.from([content]) : content;
  const streams = compressed ? [source, createGzip({level: 4}), res] : [source, res];
  pipeline(streams, error => { if (error && !res.destroyed) res.destroy(error); });
}
function json(res, status, data) {
  const value = JSON.stringify(data);
  return send(res, status, "application/json", value, Buffer.byteLength(value), "no-store");
}
async function body(req) {
  let text = "";
  req.setEncoding("utf8");
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 60000) throw Error("Request too large.");
  }
  let data;
  try {
    data = JSON.parse(text || "{}");
  } catch {
    throw Error("The request must contain valid JSON.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    throw Error("Expected a JSON object.");
  return data;
}
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webp": "image/webp",
  ".glb": "model/gltf-binary",
  ".gif": "image/gif",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
// Only the two production browser entry points of the lockfile-pinned UI runtime are public.
const reactFiles = new Map([
  ["/vendor/react.js", ["react", "react.production.min.js"]],
  ["/vendor/react-dom.js", ["react-dom", "react-dom.production.min.js"]],
]);
function serveReact(req, res, pathname) {
  const entry = reactFiles.get(pathname);
  if (!entry || req.method !== "GET") return false;
  const runtime = process.env.MIGUDEX_RUNTIME || "C:/Stuff/Study Support/runtimes/migudex";
  // Resolve the player runtime locally or in its configured install. The workspace also has React 19.
  const local = path.join(root, "node_modules", entry[0], "package.json");
  const manifest = fs.existsSync(local) ? local : require.resolve(path.resolve(runtime, "node_modules", entry[0], "package.json"));
  const file = path.join(path.dirname(manifest), "umd", entry[1]);
  send(res, 200, "text/javascript", fs.createReadStream(file), fs.statSync(file).size, "no-cache");
  return true;
}
function createServer() {
  return http.createServer(handleRequest);
}
async function handleRequest(req, res) {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/battle-engine/") && await require("./scripts/battle-assets.cjs").serveBattleAsset(req, res, url.pathname)) return;
    if (url.pathname.startsWith("/vendor/") && serveReact(req, res, url.pathname)) return;
    if (url.pathname.startsWith("/api/")) {
      if (req.method === "GET") {
        if (url.pathname === "/api/battle-visuals")
          return json(res, 200, require("./scripts/battle-visuals.cjs").battleVisuals());
        if (url.pathname === "/api/meta") return json(res, 200, hub.meta());
        if (url.pathname === "/api/analysis-rules")
          return json(res, 200, hub.analysisRules(url.searchParams.get("format")));
        if (url.pathname === "/api/catalog")
          return json(
            res,
            200,
            hub.catalog(Number(url.searchParams.get("gen"))),
          );
        if (url.pathname === "/api/profile") {
          const species = url.searchParams.get("species"),
            format = url.searchParams.get("format"),
            version = url.searchParams.get("version");
          return json(
            res,
            200,
            version
              ? game.gameProfile(species, format, version)
              : hub.profile(species, format),
          );
        }
      }
      if (req.method === "POST") {
        const origin = req.headers.origin;
        const localPort = req.socket.localPort;
        const allowedOrigins = ["http://localhost:" + localPort, "http://127.0.0.1:" + localPort];
        if (process.env.MIGUDEX_PUBLIC_ORIGIN) {
          allowedOrigins.push(new URL(process.env.MIGUDEX_PUBLIC_ORIGIN).origin);
        }
        if (origin && !allowedOrigins.includes(origin)) {
          return json(res, 403, { error: "Origin not allowed." });
        }
        const data = await body(req);
        if (url.pathname === "/api/recommendations")
          return json(res, 200, require("./scripts/recommendations.cjs").recommend(data));
        if (url.pathname === "/api/acquisition")
          return json(
            res,
            200,
            game.acquisition(
              data.species,
              data.format,
              data.version,
              data.moves,
            ),
          );
        if (url.pathname === "/api/starter")
          return json(
            res,
            200,
            game.starter(data.species, data.format, data.version),
          );
        if (url.pathname === "/api/validate")
          return json(res, 200, hub.checkSet(data.set, data.format));
        if (url.pathname === "/api/team")
          return json(res, 200, hub.checkTeam(data.team, data.format));
        if (url.pathname === "/api/import") {
          if (typeof data.text !== "string" || data.text.length > 20000)
            throw Error("Paste a Showdown team export.");
          const team = hub.Teams.import(data.text);
          if (!team?.length) throw Error("No Pokémon found in that export.");
          return json(res, 200, hub.checkTeam(team, data.format));
        }
      }
      return json(res, 404, { error: "Unknown endpoint." });
    }
    let relative = decodeURIComponent(url.pathname).replace(/^\/+/, ""),
      file = path.resolve(root, relative || "index.html");
    if (
      !file.startsWith(root + path.sep) ||
      relative
        .split(/[\\/]/)
        .some(
          (s) =>
            s.startsWith(".") ||
            ["scripts", "tests", "skills", "competitive-data", "node_modules"].includes(
              s,
            ),
        ) ||
      !mime[path.extname(file)]
    )
      return json(res, 404, { error: "Not found" });
    const stat = fs.statSync(file, {throwIfNoEntry: false});
    if (!stat?.isFile())
      return json(res, 404, { error: "Not found" });
    // Social previews use the published origin when configured. On a local
    // server use its actual bound port, independently of incoming Host headers.
    if (path.extname(file) === ".html") {
      const published = process.env.MIGUDEX_PUBLIC_ORIGIN;
      const origin = published ? new URL(published) : new URL("http://127.0.0.1:" + req.socket.localPort);
      if (!["http:", "https:"].includes(origin.protocol)) throw Error("Use an HTTP(S) MIGUDEX_PUBLIC_ORIGIN.");
      const page = await fs.promises.readFile(file, "utf8");
      const html = page.replaceAll("http://127.0.0.1:5502/", origin.origin + "/");
      return send(res, 200, "text/html", html, Buffer.byteLength(html), "no-cache");
    }
    send(res, 200, mime[path.extname(file)], fs.createReadStream(file), stat.size, "no-cache");
  } catch (e) {
    json(res, 400, { error: e.message });
  }
}
function watchChanges(server) {
  const { execFile } = require("node:child_process");
  const script = path.join(root, "scripts", "backup.cjs");
  let timer, dirty = false, closing = false;
  let writes = Promise.resolve();
  function save() {
    clearTimeout(timer);
    // Snapshot hashing and copying may take seconds on disk. Serialize the
    // child jobs and combine edits while the previous check is running.
    writes = writes.then(() => {
      if (!dirty) return;
      dirty = false;
      return new Promise(resolve => {
        execFile(process.execPath, [script, "--if-changed"], { windowsHide: true },
          (error, stdout) => {
            if (error) console.error("Backup failed:", error.message);
            else if (stdout.trim()) console.log(stdout.trim());
            resolve();
          });
      });
    });
    return writes;
  }
  function schedule() {
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(save, 10000);
  }
  const watcher = fs.watch(root, { recursive: true }, (_, name) => {
    if (
      name &&
      !name
        .split(/[\\/]/)
        .some((x) => [".git", ".cache", "node_modules"].includes(x))
    )
      schedule();
  });
  schedule();
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, async () => {
      if (closing) return;
      closing = true;
      watcher.close();
      await save();
      server.close(() => process.exit(0));
    });
  console.log(
    "Numbered backups check for changed files on startup, after edits settle, and before a normal stop.",
  );
}
async function startServer({ port: listenPort = port, watch = false } = {}) {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(listenPort, process.env.MIGUDEX_HOST || "127.0.0.1", () => {
      server.removeListener("error", reject);
      resolve();
    });
  });
  if (watch) watchChanges(server);
  console.log(`MIGUDEX: http://127.0.0.1:${server.address().port}`);
  return server;
}
if (require.main === module) {
  startServer({ watch: process.argv.includes("--watch") }).catch((error) => {
    console.error(error.code === "EADDRINUSE"
      ? `Port ${port} is in use. Open the running server or choose another PORT.`
      : error.message);
    process.exitCode = 1;
  });
}
module.exports = { createServer, startServer };
