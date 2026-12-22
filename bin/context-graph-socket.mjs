import { createConnection } from "node:net";
import { isAbsolute } from "node:path";

// A caller may have closed its diagnostic pipe as well as its output pipe.
process.stderr.on("error", () => { process.exitCode ||= 1; });

const [socketPath, extra] = process.argv.slice(2);
if (!socketPath || extra !== undefined || !isAbsolute(socketPath)) {
  process.stderr.write("Usage: context-graph-socket ABSOLUTE_SOCKET_PATH\n");
  process.exit(2);
}
const socket = createConnection(socketPath);
function fail() {
  if (process.exitCode) return;
  process.exitCode = 1;
  process.stdin.unpipe(socket);
  process.stdin.pause();
  socket.destroy();
  process.stderr.write("Checkpoint graph endpoint is unavailable\n");
}
process.stdin.on("error", fail);
process.stdout.on("error", fail);
socket.on("error", fail);
socket.on("close", () => process.stdin.pause());
process.stdin.pipe(socket);
socket.pipe(process.stdout, { end: false });
