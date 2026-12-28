// Stand-ins for the three hosted services the app talks to:
//   wss://localhost:443        Neon's websocket endpoint, piped to the local Postgres
//   http://localhost:55480     Vercel Blob; uploads land in public/zz-blob-test
//   http://localhost:55480/resend  Resend; each email is appended to .verify/emails.jsonl
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import { createRequire } from "node:module";

const root = process.env.VERIFY_ROOT;
const dir = process.env.VERIFY_DIR;
const { WebSocketServer } = createRequire(path.join(root, "package.json"))(
  "ws",
);
const uploads = path.join(root, "public/zz-blob-test");

const tls = https.createServer({
  key: fs.readFileSync(path.join(dir, "key.pem")),
  cert: fs.readFileSync(path.join(dir, "cert.pem")),
});
new WebSocketServer({ server: tls }).on("connection", (socket) => {
  const postgres = net.connect(55432, "127.0.0.1");
  socket.on("message", (data) => postgres.write(data));
  postgres.on("data", (data) => socket.readyState === 1 && socket.send(data));
  socket.on("close", () => postgres.destroy());
  socket.on("error", () => postgres.destroy());
  postgres.on("close", () => socket.close());
  postgres.on("error", () => socket.close());
});
// macOS lets an unprivileged process take 443 only on every address, so other
// machines are turned away here instead.
tls.on("connection", (socket) => {
  const from = socket.remoteAddress ?? "";
  if (from !== "::1" && !from.endsWith("127.0.0.1")) socket.destroy();
});
tls.listen(443);

function handle(request, body) {
  if (request.url.startsWith("/resend")) {
    fs.appendFileSync(path.join(dir, "emails.jsonl"), `${body}\n`);
    return { id: "verify-email" };
  }
  if (request.url.includes("delete")) return null;

  const pathname =
    new URL(request.url, "http://x").searchParams.get("pathname") ?? "file";
  const name = pathname.replace(/[^a-z0-9-]/gi, "_");
  fs.mkdirSync(uploads, { recursive: true });
  fs.writeFileSync(path.join(uploads, name), body);
  const url = `/zz-blob-test/${name}`;
  return {
    url,
    downloadUrl: url,
    pathname,
    contentType: request.headers["x-content-type"] ?? "image/jpeg",
    contentDisposition: "inline",
    etag: "verify",
  };
}
http
  .createServer((request, response) => {
    const chunks = [];
    request.on("data", (chunk) => chunks.push(chunk));
    request.on("end", () => {
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify(handle(request, Buffer.concat(chunks))));
    });
  })
  .listen(55480, "127.0.0.1", () => console.log("services ready"));
