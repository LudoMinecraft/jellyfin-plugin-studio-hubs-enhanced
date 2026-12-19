// Serves the plugin's web files the way StudioHubsEnhancedController does, plus this folder.
// Run: node test/server.mjs   then open http://localhost:8096/
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const web = join(here, "../Jellyfin.Plugin.StudioHubsEnhanced/Web");
const config = join(here, "../Jellyfin.Plugin.StudioHubsEnhanced/Configuration");
const types = { ".js": "application/javascript", ".css": "text/css", ".html": "text/html", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4" };

createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replaceAll("\\", "/");
  const file = path.startsWith("/StudioHubsEnhanced/") ? join(web, path.replace(/^\/StudioHubsEnhanced\/(Resources\/)?/, ""))
    : path === "/configPage.html" ? join(config, path)
    : join(here, path === "/" ? "index.html" : path);
  let size;
  try { size = statSync(file).size; } catch { res.writeHead(404).end(); return; }
  const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range || "");
  const start = range ? +range[1] : 0;
  const end = range?.[2] ? +range[2] : size - 1;
  res.writeHead(range ? 206 : 200, {
    "Content-Type": types[extname(file)] || "application/octet-stream",
    "Content-Length": end - start + 1,
    "Accept-Ranges": "bytes",
    "Cache-Control": "no-store",
    ...(range && { "Content-Range": `bytes ${start}-${end}/${size}` })
  });
  createReadStream(file, { start, end }).pipe(res);
}).listen(process.env.PORT || 8096, "127.0.0.1");
