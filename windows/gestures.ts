import { fingerTap, pose } from "../src/poses.ts";
import type { Point } from "../src/vision";
export const commands = [
  "Switch app",
  "Task view",
  "Desktop",
  "Right click",
  "Cancel",
  "Stop",
];
export function controller(send: (action: string) => void) {
  const tap = fingerTap();
  let wasTwo = false,
    zoomPalms = false,
    aimedUntil = -1,
    lastSeen = -Infinity,
    pointing = false,
    confirmed = false,
    held = false,
    down = false,
    since = 0,
    palm = 0,
    scroll: number | undefined,
    span = 0;
  let x = 0.5,
    y = 0.5,
    anchor: Point | undefined,
    menu = false;
  const clamp = (n: number) => Math.min(1, Math.max(0, (n - 0.14) / 0.72));
  let aspect = 4 / 3;
  const distance = (a: Point, b: Point) =>
    Math.hypot((a.x - b.x) * aspect, a.y - b.y);
  function release() {
    tap.reset();
    wasTwo = false;
    if (down) send("up");
    aimedUntil = -1;
    pointing = confirmed = down = held = false;
    scroll = anchor = undefined;
    palm = span = 0;
  }
  const move = () =>
    send("move " + Math.round(x * 10000) + " " + Math.round(y * 10000));
  const selected = () => Math.min(2, Math.floor(y * 3)) * 2 + Number(x > 0.5);
  function choose() {
    const action = ["switch", "tasks", "desktop", "right", "cancel", "stop"][
      selected()
    ];
    if (action !== "cancel") send(action);
    menu = false;
    release();
  }
  function frame(hands: Point[][], t: number, ratio = 4 / 3) {
    aspect = ratio;
    if (!hands.length) {
      tap.reset();
      pointing = false;
      if (!down && t - lastSeen < 160) return "Finding hand…";
      release();
      return "Show one hand";
    }
    if (t - lastSeen > 600) release();
    const elapsed = Math.min(80, Math.max(1, t - lastSeen));
    lastSeen = t;
    const h = hands[0],
      tip = h[8];
    const shape = pose(h, aspect, wasTwo);
    const threshold = held || (span && !zoomPalms) ? 0.58 : 0.39;
    const pinch = shape.gap < threshold;
    if (hands.length > 1) {
      const other = pose(hands[1], aspect);
      const palms = shape.palm && other.palm;
      const joint = palms ? 9 : 8;
      const d = distance(h[joint], hands[1][joint]),
        prev = palms === zoomPalms ? span : 0;
      zoomPalms = palms;
      const bothPinched = pinch && other.gap < threshold;
      release();
      if (menu || (!bothPinched && !palms)) return "Open both hands";
      span = prev || d;
      if (Math.abs(d - span) > 0.065) {
        send(d > span ? "zoomIn" : "zoomOut");
        span = d;
      }
      return "Zoom";
    }
    if (span && zoomPalms && shape.palm) palm = Infinity;
    span = 0;
    const pair = shape.two && !held && !pinch;
    const tapped = tap.update(
      t,
      tip,
      aspect,
      pair,
      shape.point && !pinch,
      pointing && !wasTwo,
    );
    wasTwo = pair;
    if (tapped) {
      if (menu) {
        choose();
        return "Selected";
      }
      send("click");
      release();
      return "Click";
    }
    if (!held && !pinch && shape.palm) {
      const start = palm || t;
      release();
      palm = start;
      if (t - start > 700) {
        menu = !menu;
        palm = Infinity;
      }
      return menu ? "Point, then tap to choose" : "Open palm";
    }
    palm = 0;
    if (pinch) {
      scroll = undefined;
      if (!held && t > aimedUntil) return "Point first, then pinch";
      if (!held) {
        held = true;
        since = t;
        anchor = tip;
        confirmed = shape.gap < 0.24;
      } else {
        confirmed = true;
      }
      if (menu) {
        if (t - since > 90) {
          choose();
        }
        return "Selecting";
      }
      // Holding still is a click, even when the user releases slowly.
      if (
        !down &&
        t - since >= 150 &&
        shape.gap < 0.39 &&
        anchor &&
        distance(anchor, tip) > 0.032
      ) {
        send("down");
        down = true;
      }
      if (down && anchor) {
        x = Math.min(1, Math.max(0, x + (anchor.x - tip.x) / 0.72));
        y = Math.min(1, Math.max(0, y + (tip.y - anchor.y) / 0.72));
        anchor = tip;
        move();
      }
      return down ? "Dragging" : "Pinched · release to click";
    }
    if (held) {
      const click = !down && !menu && (confirmed || t - since >= 65);
      if (click) send("click");
      release();
      return click ? "Click" : "Released";
    }
    // Keep the last target while fingers curl together, even across a lost frame.
    if (!pair && t <= aimedUntil && shape.gap < 0.56) return "Closing fingers";
    if (!shape.point && !pair) {
      scroll = undefined;
      pointing = false;
      return "Point to move";
    }
    if (pair) {
      aimedUntil = -1;
      pointing = false;
      if (menu)
        return tap.ready()
          ? "Lower to select"
          : tap.pending()
            ? "Hold briefly"
            : "Point to choose";
      scroll ??= tip.y;
      if (Math.abs(tip.y - scroll) > 0.035) {
        tap.reset();
        send(tip.y < scroll ? "wheelUp" : "wheelDown");
        scroll = tip.y;
      }
      return tap.ready()
        ? "Lower to click"
        : tap.pending()
          ? "Hold briefly"
          : "Scrolling";
    }
    scroll = undefined;
    if (shape.gap < 0.58) return "Separate thumb and index";
    const dx = clamp(1 - tip.x) - x,
      dy = clamp(tip.y) - y;
    const delta = Math.hypot(dx, dy);
    const tau = 14 + 85 / (1 + (delta / 0.025) ** 2);
    const rate = pointing ? 1 - Math.exp(-elapsed / tau) : 1;
    aimedUntil = t + 650;
    pointing = true;
    if (delta < 0.003 && rate !== 1)
      return menu ? commands[selected()] : "Pointing";
    x += dx * rate;
    y += dy * rate;
    if (!menu) move();
    return menu ? commands[selected()] : "Pointing";
  }
  return {
    frame,
    release,
    selection: () => (menu ? selected() : -1),
    pinched: () => held,
    twoFingers: () => wasTwo,
  };
}
