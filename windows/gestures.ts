type Point = { x: number; y: number };
export const commands = [
  "Switch app",
  "Task view",
  "Desktop",
  "Right click",
  "Cancel",
  "Stop",
];
export function controller(send: (action: string) => void) {
  let aimedUntil = -1,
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
  // Use two palm dimensions so wrist foreshortening doesn't hide contact.
  const gap = (a: Point[]) =>
    distance(a[4], a[8]) /
    Math.max(0.035, distance(a[0], a[9]), distance(a[5], a[17]));
  function release() {
    if (down) send("up");
    aimedUntil = -1;
    pointing = confirmed = down = held = false;
    scroll = anchor = undefined;
    palm = span = 0;
  }
  const move = () =>
    send("move " + Math.round(x * 10000) + " " + Math.round(y * 10000));
  const selected = () => Math.min(2, Math.floor(y * 3)) * 2 + Number(x > 0.5);
  function frame(hands: Point[][], t: number, ratio = 4 / 3) {
    aspect = ratio;
    if (!hands.length) {
      if (!down && t - lastSeen < 160) return "Finding hand…";
      release();
      return "Show one hand";
    }
    if (t - lastSeen > 600) release();
    const elapsed = Math.min(80, Math.max(1, t - lastSeen));
    lastSeen = t;
    const h = hands[0],
      tip = h[8];
    const pinch = (a: Point[]) => gap(a) < (held || span ? 0.58 : 0.39);
    const extended = (i: number) =>
      distance(h[i], h[0]) > distance(h[i - 2], h[0]) * 1.15;
    if (hands.length > 1) {
      const d = distance(tip, hands[1][8]),
        prev = span;
      const bothPinched = hands.every(pinch);
      release();
      if (menu || !bothPinched) return "Pinch with both hands";
      span = prev || d;
      if (Math.abs(d - span) > 0.065) {
        send(d > span ? "zoomIn" : "zoomOut");
        span = d;
      }
      return "Zoom";
    }
    span = 0;
    if (
      !held &&
      !pinch(h) &&
      [8, 12, 16, 20].every(extended) &&
      distance(h[4], h[5]) > 0.5 * distance(h[0], h[9])
    ) {
      const start = palm || t;
      release();
      palm = start;
      if (t - start > 700) {
        menu = !menu;
        palm = Infinity;
      }
      return menu ? "Point, then pinch to choose" : "Open palm";
    }
    palm = 0;
    if (pinch(h)) {
      scroll = undefined;
      if (!held && t > aimedUntil) return "Point first, then pinch";
      if (!held) {
        held = true;
        since = t;
        anchor = tip;
        confirmed = gap(h) < 0.24;
      } else {
        confirmed = true;
      }
      if (menu) {
        if (t - since > 90) {
          const action = [
            "switch",
            "tasks",
            "desktop",
            "right",
            "cancel",
            "stop",
          ][selected()];
          if (action !== "cancel") send(action);
          menu = false;
          release();
        }
        return "Selecting";
      }
      // Holding still is a click, even when the user releases slowly.
      if (
        !down &&
        t - since >= 150 &&
        gap(h) < 0.39 &&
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
    if (t <= aimedUntil && gap(h) < 0.56) return "Closing fingers";
    if (!extended(8) || (extended(16) && extended(20))) {
      scroll = undefined;
      pointing = false;
      return "Point to move";
    }
    if (!menu && extended(12) && !extended(16) && !extended(20)) {
      pointing = false;
      scroll ??= tip.y;
      if (Math.abs(tip.y - scroll) > 0.035) {
        aimedUntil = -1;
        send(tip.y < scroll ? "wheelUp" : "wheelDown");
        scroll = tip.y;
      }
      return "Scrolling";
    }
    scroll = undefined;
    if (gap(h) < 0.58) return "Separate thumb and index";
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
  };
}
