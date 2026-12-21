import assert from "node:assert/strict";
import { controller } from "./gestures.ts";

const events = [];
const input = controller((action) => events.push(action));
function hand(pose, x = 0.5, y = 0.27) {
  const h = Array.from({ length: 21 }, () => ({ x, y: 0.52 }));
  h[0].y = 0.78;
  h[8] = { x, y };
  h[4] = pose === "pinch" ? h[8] : { x: x + 0.18, y: 0.48 };
  if (pose === "scroll" || pose === "palm") h[12].y = y;
  if (pose === "palm") h[16].y = h[20].y = y;
  return h;
}
const frame = (time, ...hands) => input.frame(hands, time);
const pinch = hand("pinch"),
  point = hand("point");
frame(0, pinch);
frame(500, pinch);
frame(550);
assert.deepEqual(events, []);
frame(600, point);
frame(650, pinch);
frame(790, point);
assert.equal(events.pop(), "click");
frame(800, point);
frame(850, pinch);
frame(1300, pinch);
frame(1400);
assert.deepEqual(
  events.slice(-3).map((s) => s.split(" ")[0]),
  ["down", "move", "up"],
);
frame(1500, hand("scroll"));
frame(1600, hand("scroll", 0.5, 0.34));
assert.equal(events.pop(), "wheelDown");
frame(1700, pinch, hand("pinch", 0.7));
frame(1800, pinch, hand("pinch", 0.8));
assert.equal(events.pop(), "zoomIn");
frame(1900, hand("palm"));
frame(2700, hand("palm"));
frame(2800, hand("point", 0.8, 0.22));
frame(2900, pinch);
frame(3050, pinch);
assert.equal(events.pop(), "switch");
assert.equal(input.selection(), -1);
console.log("Windows gesture tests passed");
