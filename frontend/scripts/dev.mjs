import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const port = 4000;

const serverIsRunning = () =>
  new Promise((resolve) => {
    const request = http.get({ host: "localhost", port, path: "/" }, (response) => {
      response.resume();
      resolve(response.statusCode >= 200 && response.statusCode < 400);
    });
    request.on("error", () => resolve(false));
    request.setTimeout(800, () => {
      request.destroy();
      resolve(false);
    });
  });

if (await serverIsRunning()) {
  console.log(`Dev server already running at http://localhost:${port}/`);
  process.exit(0);
}

const viteBin = fileURLToPath(new URL("../../node_modules/vite/bin/vite.js", import.meta.url));
const vite = spawn(
  process.execPath,
  [viteBin, "--bypass-lock", "--port", String(port)],
  { stdio: "inherit", shell: false }
);

vite.on("exit", (code) => process.exit(code ?? 1));
