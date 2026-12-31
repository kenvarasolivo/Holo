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
frame(1010, hand("pinch", 0.56));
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
frame(2300, hand("palm"));
frame(2700, hand("palm"));
frame(2800, hand("point", 0.8, 0.22));
frame(2900, pinch);
frame(3050, pinch);
assert.equal(events.pop(), "switch");
assert.equal(input.selection(), -1);
function checkClick(sequence, expected = 1) {
  const actions = [];
  const test = controller((a) => actions.push(a));
  for (const [t, h] of sequence) test.frame(h ? [h] : [], t);
  assert.deepEqual(
    actions.filter((a) => !a.startsWith("move ")),
    Array(expected).fill("click"),
  );
}
const bent = hand("point", 0.5, 0.51);
const near = hand("pinch");
near[4] = { x: 0.56, y: 0.27 };
checkClick([
  [0, point],
  [40, bent],
  [80, near],
  [130, near],
  [180, point],
]);
checkClick([
  [0, point],
  [40, pinch],
  [72, point],
]);
checkClick([[0, point], [50, pinch], [100], [160, point]]);
checkClick([[0, point], [50, pinch], [150], [280], [320, point]], 0);
checkClick([
  [0, point],
  [50, pinch],
  [300, pinch],
  [500, pinch],
  [900, pinch],
  [1030, point],
]);
checkClick(
  [
    [0, point],
    [50, near],
    [82, point],
  ],
  0,
);
checkClick(
  [
    [0, pinch],
    [100, pinch],
    [180, point],
  ],
  0,
);
checkClick([
  [0, point],
  [70, pinch],
  [180, point],
  [200, pinch],
  [260, point],
]);

const two = hand("scroll");
checkClick([
  [0, point],
  [40, two],
  [140, two],
  [190, point],
]);
checkClick(
  [
    [0, point],
    [40, two],
    [90, point],
  ],
  0,
);
checkClick([[0, point], [40, two], [140, two], [170], [210, point]], 0);
checkClick(
  [
    [0, point],
    [40, two],
    [140, two],
    [180, hand("scroll", 0.58)],
    [210, point],
  ],
  0,
);
checkClick(
  [
    [0, two],
    [100, two],
    [160, point],
  ],
  0,
);
const actions = [];
const test = controller((a) => actions.push(a));
test.frame([point], 0);
test.frame([two], 40);
test.frame([hand("scroll", 0.5, 0.34)], 150);
test.frame([point], 200);
test.frame([hand("palm", 0.4), hand("palm", 0.6)], 250);
test.frame([hand("palm", 0.3), hand("palm", 0.7)], 330);
test.frame([hand("palm", 0.4), hand("palm", 0.6)], 420);
test.frame([hand("palm")], 500);
test.frame([hand("palm")], 950);
test.frame([hand("palm")], 1350);
assert.equal(test.selection(), -1);
assert.deepEqual(
  actions.filter((a) => !a.startsWith("move ")),
  ["wheelDown", "zoomIn", "zoomOut"],
);
console.log("Windows gesture tests passed");
