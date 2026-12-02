import { createConnection } from "node:net";
import { isAbsolute } from "node:path";

const [socketPath, extra] = process.argv.slice(2);
if (!socketPath || extra !== undefined || !isAbsolute(socketPath)) {
  process.stderr.write("Usage: context-graph-socket ABSOLUTE_SOCKET_PATH\n");
  process.exit(2);
}
const socket = createConnection(socketPath);
socket.on("error", () => {
  process.stderr.write("Checkpoint graph endpoint is unavailable\n");
  process.exitCode = 1;
});
socket.on("close", () => process.stdin.pause());
process.stdin.pipe(socket);
socket.pipe(process.stdout, { end: false });
