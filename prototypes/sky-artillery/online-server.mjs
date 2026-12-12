import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createOnlineService, OnlineError } from "./online-service.mjs";

const staticFiles = new Map([
  ["/", "index.html"], ["/index.html", "index.html"], ["/style.css", "style.css"],
  ["/ui.mjs", "ui.mjs"], ["/engine.mjs", "engine.mjs"], ["/room.mjs", "room.mjs"],
  ["/online-ui.mjs", "online-ui.mjs"], ["/training.mjs", "training.mjs"],
]);
const contentType = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8",
  mjs: "text/javascript; charset=utf-8", png: "image/png",
};

function json(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

async function readCommand(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] ?? "")) {
    throw new OnlineError(415, "Yêu cầu cần dữ liệu JSON.");
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 2048) throw new OnlineError(413, "Yêu cầu quá lớn.");
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks));
    if (!value || Array.isArray(value) || typeof value !== "object") throw new Error();
    return value;
  } catch {
    throw new OnlineError(400, "Yêu cầu không hợp lệ.");
  }
}

export function createOnlineServer(service = createOnlineService(), route) {
  async function serveGame(req, res, path) {
    if (path === "/api/sky" && req.method === "POST") {
      const body = await readCommand(req);
      const token = /^Bearer ([a-f0-9]{48})$/.exec(req.headers.authorization ?? "")?.[1];
      json(res, 200, service.command(body, token));
      return;
    }
    const asset = /^\/pixel\/(?:[a-z0-9-]+\/)+[a-z0-9-]+\.png$/.test(path);
    const file = staticFiles.get(path) ?? (asset ? path.slice(1) : null);
    if (!file || !["GET", "HEAD"].includes(req.method)) {
      json(res, 404, { error: "Không tìm thấy." });
      return;
    }
    let data = await readFile(new URL(file, import.meta.url));
    if (file === "index.html") {
      data = data.toString().replace("</body>", '<script type="module" src="./online-ui.mjs"></script>\n</body>');
    }
    res.writeHead(200, {
      "Content-Type": contentType[file.split(".").at(-1)],
      "Cache-Control": route ? "no-store" : asset ? "public, max-age=3600" : "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "same-origin",
    });
    res.end(req.method === "HEAD" ? undefined : data);
  }

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://127.0.0.1");
      if (route) await route(req, res, url, serveGame);
      else await serveGame(req, res, url.pathname);
    } catch (error) {
      if (error instanceof OnlineError) json(res, error.status, { error: error.message });
      else if (error.code === "ENOENT") json(res, 404, { error: "Không tìm thấy." });
      else {
        console.error(error);
        json(res, 500, { error: "Máy chủ thử nghiệm gặp lỗi." });
      }
    }
  });
  server.requestTimeout = 10_000;
  server.headersTimeout = 5_000;
  const timer = setInterval(service.tick, 250).unref();
  server.on("close", () => clearInterval(timer));
  return server;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.SKY_PORT ?? 3000);
  createOnlineServer().listen(port, process.env.SKY_HOST ?? "127.0.0.1", () => {
    console.log(`Pháo Đài Gió online · cổng ${port}`);
  });
}
