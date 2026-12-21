import { preview } from "vite";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
const server = await preview({ preview: { host: "127.0.0.1", port: 4173 } });
const url = server.resolvedUrls.local[0];
console.log(
  "Holo is running at",
  url,
  "\nClose this terminal to stop the local server.",
);
const edge = [
  process.env["ProgramFiles(x86)"],
  process.env.ProgramFiles,
  process.env.LOCALAPPDATA,
]
  .map((dir) => dir + "/Microsoft/Edge/Application/msedge.exe")
  .find(existsSync);
if (edge)
  spawn(edge, ["--app=" + url], { stdio: "ignore", detached: true }).unref();
