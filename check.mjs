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
  const capture = () => p.locator("#stage").screenshot();
  await p.getByText("Exploded view").waitFor();
  const first = await capture();
  await p.mouse.move(600, 380);
  await p.mouse.down();
  await p.mouse.move(710, 350);
  await p.mouse.up();
  assert(!first.equals(await capture()));
  await p.keyboard.press("r");
  assert(first.equals(await capture()));
  await p.getByText("Play gesture demo").click();
  await p.getByText("Rotating", { exact: true }).waitFor();
  await p.getByText("Show assembly").waitFor();
  await p.getByText("Zooming", { exact: true }).waitFor();
  await p.getByText("42 points").waitFor();
  await p.getByText("Camera off").waitFor();
  await p.getByText("Show assembly").click();
  await p.locator("input[type=file]").setInputFiles({
    name: "part.stl",
    mimeType: "model/stl",
    buffer: Buffer.from(
      "solid part\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid part",
    ),
  });
  await p.getByText("Load sample motor").click();
  await p.getByText("Healthcare").click();
  await p.getByText("14 of 27").waitFor();
  await p.getByLabel("Next slice").click();
  await p.getByText("Bookmark slice").click();
  await p.getByLabel("Previous slice").click();
  await p.getByRole("button", { name: "15", exact: true }).click();
  await p.getByText("15 of 27").waitFor();
  await p.getByText("Annotate view").click();
  await p.locator("#background").evaluate((img) => img.decode());
  const ink = () => p.locator("#ink").evaluate((c) => c.toDataURL());
  const blank = await ink();
  await p.mouse.move(400, 340);
  await p.mouse.down();
  await p.mouse.move(600, 280, { steps: 10 });
  await p.mouse.up();
  assert.notEqual(await ink(), blank);
  const download = p.waitForEvent("download");
  await p.getByText("Save PNG").click();
  const saved = await download;
  assert.equal(await saved.failure(), null);
  await p.getByLabel("Undo").click();
  assert.equal(await ink(), blank);
  await p.mouse.click(450, 320);
  assert.notEqual(await ink(), blank, "A pen tap should leave a dot");
  await p.getByLabel("Undo").click();
  await p.getByText("Air pen off").click();
  await p.getByText("Play gesture demo").click();
  await p.getByText("Writing", { exact: true }).waitFor();
  await p.getByText("Pen up", { exact: true }).waitFor();
  await p.getByText("Camera off").waitFor();
  assert.notEqual(await ink(), blank);
  await p.getByLabel("Undo").click();
  assert.equal(
    await ink(),
    blank,
    "Lifting the pen should end a single stroke",
  );
  await p.locator("input[type=file]").setInputFiles(await saved.path());
  await p.getByText("Engineering", { exact: true }).click();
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
  const gestures = await p.evaluate(async () => {
    const { gestures } = await import("/src/hands.ts");
    const { penSample, sample } = await import("/src/vision.ts");
    let clicks = 0,
      moves = 0,
      menus = 0,
      zoom = 1;
    const target = document.createElement("button");
    target.style =
      "position:fixed;left:45%;top:45%;width:10%;height:10%;z-index:99";
    target.onclick = () => clicks++;
    document.body.append(target);
    const read = gestures(
      document.createElement("div"),
      () => moves++,
      (r) => (zoom *= r),
      () => menus++,
    );
    const one = penSample(0.5, 0.5, true),
      two = penSample(0.5, 0.5, false);
    read([one], 0);
    read([two], 50);
    read([two], 150);
    read([one], 200);
    read([one], 250);
    read([two], 300);
    read([two], 400);
    read([penSample(0.4, 0.5, false)], 450);
    read([one], 500);
    target.remove();
    read([], 550);
    read([two], 600);
    read([penSample(0.501, 0.5, false)], 650);
    read([penSample(0.4, 0.5, false)], 700);
    read([one], 750);
    read([sample(-0.1), sample(0.1)], 800);
    read([sample(-0.2), sample(0.2)], 850);
    read([sample()], 900);
    read([sample()], 1700);
    return [clicks, moves, menus, Math.round(zoom)];
  });
  assert.deepEqual(gestures, [1, 1, 0, 2]);
  await p.getByText("Enable camera").click();
  await p.getByText("Show your hand").waitFor();
  await p.keyboard.press("Escape");
  await p.getByText("Enable camera").waitFor();
  assert.equal(await p.locator("video").evaluate((v) => v.srcObject), null);
  await p.getByRole("button", { name: "Engineering", exact: true }).click();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "mobile.png" });
  assert.deepEqual(errors, []);
  console.log("Workspace, gestures and camera checks passed");
} finally {
  await browser.close();
}
