import { lstatSync } from "node:fs";
import { createServer } from "node:http";
import { createConnection } from "node:net";
import { dirname, isAbsolute } from "node:path";

const providerHosts = new Map([
  ["codex", "chatgpt.com"],
  ["litellm", "llm.megabyte.space"],
  ["claude-deepseek", "api.deepseek.com"],
]);
const [path, provider = "codex", extra] = process.argv.slice(2);
const host = providerHosts.get(provider);
if (!path || extra !== undefined || !isAbsolute(path) || !host) {
  throw new Error("Usage: provider-relay ABSOLUTE_SOCKET_PATH [codex|litellm|claude-deepseek]");
}
const directory = lstatSync(dirname(path));
if (!directory.isDirectory() || directory.uid !== process.getuid() || (directory.mode & 0o077) !== 0) {
  throw new Error("Provider relay requires a private service-owned socket directory");
}
process.umask(0o077);

const sockets = new Set();
const counts = { connected: 0, denied: 0, failed: 0 };
const server = createServer({ maxHeaderSize: 8192, headersTimeout: 5000, requestTimeout: 5000 }, (_request, response) => {
  counts.denied += 1;
  response.writeHead(403, { Connection: "close" }).end();
});
server.maxConnections = 32;
server.on("connection", (socket) => {
  sockets.add(socket);
  socket.setTimeout(8000, () => socket.destroy());
  socket.once("close", () => sockets.delete(socket));
  socket.on("error", () => socket.destroy());
});
server.on("connect", (request, client, head) => {
  if (request.url !== host + ":443") {
    counts.denied += 1;
    client.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
    return;
  }
  // Let the upstream deadline produce a response before the client idle timer fires.
  client.setTimeout(0);
  const upstream = createConnection({ host, port: 443 });
  let established = false;
  let failed = false;
  function fail(status) {
    if (failed || client.destroyed) return;
    failed = true;
    counts.failed += 1;
    if (established) {
      client.destroy();
    } else {
      client.setTimeout(8000);
      client.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
    }
    upstream.destroy();
  }
  upstream.setTimeout(8000, () => fail("504 Gateway Timeout"));
  upstream.once("error", () => fail("502 Bad Gateway"));
  upstream.once("close", () => {
    if (established) client.destroy();
    else fail("502 Bad Gateway");
  });
  client.once("close", () => upstream.destroy());
  upstream.once("connect", () => {
    if (failed || client.destroyed) return;
    established = true;
    counts.connected += 1;
    client.setTimeout(90000);
    upstream.setTimeout(90000);
    client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
    if (head.length) upstream.write(head);
    client.pipe(upstream);
    upstream.pipe(client);
  });
});
server.listen(path);
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.once(signal, () => {
    for (const socket of sockets) socket.destroy();
    server.close(() => process.stderr.write(JSON.stringify(counts) + "\n"));
  });
}
