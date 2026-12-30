import http from "node:http";
import { spawn } from "node:child_process";

const port = 4000;

const serverIsRunning = () =>
  new Promise((resolve) => {
    const request = http.get({ host: "localhost", port, path: "/" }, (response) => {
      response.resume();
      resolve(response.statusCode >= 200 && response.statusCode < 500);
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

const vite = spawn(
  process.platform === "win32" ? "npm.cmd" : "npm",
  ["run", "dev:raw", "--", "--port", String(port)],
  { stdio: "inherit", shell: false }
);

vite.on("exit", (code) => process.exit(code ?? 1));
