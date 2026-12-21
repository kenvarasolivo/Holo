import { preview } from "vite";
import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.HOLO_CHROMIUM,
  args: [
    "--enable-unsafe-swiftshader",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  for (const base of ["/", "/Holo/"]) {
    const server = await preview({
      base,
      preview: { host: "127.0.0.1", port: 0 },
    });
    const page = await browser.newPage();
    try {
      const url = server.resolvedUrls.local[0];
      const requests = [];
      page.on("request", (req) => requests.push(req.url()));
      await page.goto(url);
      await page.getByText("Enable camera").click();
      await page.getByText("Show your hand").waitFor({ timeout: 15000 });
      assert(requests.includes(url + "hand.task"));
      assert(requests.some(r => r.startsWith(url + "wasm/") && r.endsWith(".wasm")));
      console.log("Camera startup passed at", url);
    } finally {
      await page.close();
      server.httpServer.close();
      server.httpServer.closeAllConnections();
    }
  }
} finally {
  await browser.close();
}
