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
  const p = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173");
  await p.getByText("Knot").waitFor();
  const capture = () => p.locator("#stage").screenshot();
  const first = await capture();
  await p.mouse.move(600, 380);
  await p.mouse.down();
  await p.mouse.move(710, 350);
  await p.mouse.up();
  assert(!first.equals(await capture()));
  await p.keyboard.press("r");
  assert(first.equals(await capture()));
  await p.screenshot({ path: "test.png" });
  await p.getByText("Cube").click();
  assert(!first.equals(await capture()));
  const results = await p.evaluate(async () => {
    const { gestures } = await import("/src/hands.ts");
    let moves = 0,
      ratio = 1,
      menus = 0;
    const read = gestures(
      document.createElement("div"),
      () => moves++,
      (r) => (ratio *= r),
      () => menus++,
    );
    function hand(x, pinch = true) {
      let h = Array.from({ length: 21 }, () => ({ x, y: 0.5 }));
      h[0] = { x, y: 0.75 };
      for (let i of [8, 12, 16, 20]) h[i] = { x, y: 0.35 };
      h[4] = pinch ? h[8] : { x: x + 0.2, y: 0.5 };
      return h;
    }
    read([hand(0.5)], 1);
    read([hand(0.45)], 10);
    read([hand(0.45), hand(0.65)], 20);
    read([hand(0.35), hand(0.75)], 30);
    read([], 40);
    read([hand(0.5, false)], 50);
    read([hand(0.5, false)], 800);
    read([hand(0.5, false)], 900);
    return [moves, Math.round(ratio), menus];
  });
  assert.deepEqual(results, [1, 2, 1]);
  await p.getByText("Enable camera").click();
  await p.getByText("Show your hand").waitFor();
  await p.keyboard.press("Escape");
  await p.getByText("Enable camera").waitFor();
  assert.equal(await p.locator("video").evaluate((v) => v.srcObject), null);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "mobile.png" });
  assert.deepEqual(errors, []);
  console.log("Workspace, gestures and camera checks passed");
} finally {
  await browser.close();
}
