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
  let ready = false,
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
  const distance = (a: Point, b: Point) =>
    Math.hypot(((a.x - b.x) * 4) / 3, a.y - b.y);
  function release() {
    if (down) send("up");
    ready = down = held = false;
    scroll = anchor = undefined;
    palm = span = 0;
  }
  const move = () =>
    send("move " + Math.round(x * 10000) + " " + Math.round(y * 10000));
  const selected = () => Math.min(2, Math.floor(y * 3)) * 2 + Number(x > 0.5);
  function frame(hands: Point[][], t: number) {
    if (!hands.length) {
      release();
      return "Show one hand";
    }
    const h = hands[0],
      tip = h[8];
    const pinch = (a: Point[]) =>
      distance(a[4], a[8]) <
      distance(a[0], a[9]) * (held || span ? 0.47 : 0.29);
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
      if (!ready) return "Point first";
      if (!held) {
        held = true;
        since = t;
        anchor = tip;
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
      if (!down && t - since >= 380) {
        send("down");
        down = true;
      }
      if (down && anchor) {
        x = Math.min(1, Math.max(0, x + (anchor.x - tip.x) / 0.72));
        y = Math.min(1, Math.max(0, y + (tip.y - anchor.y) / 0.72));
        anchor = tip;
        move();
      }
      return down ? "Dragging" : "Pinch";
    }
    if (held) {
      if (!down && !menu && t - since >= 55 && t - since < 380) send("click");
      release();
      return "Released";
    }
    if (!extended(8) || extended(16) || extended(20)) {
      release();
      return "Point to move";
    }
    if (!menu && extended(12)) {
      ready = false;
      scroll ??= tip.y;
      if (Math.abs(tip.y - scroll) > 0.035) {
        send(tip.y < scroll ? "wheelUp" : "wheelDown");
        scroll = tip.y;
      }
      return "Scrolling";
    }
    scroll = undefined;
    const rate = ready ? 0.36 : 1;
    x += (clamp(1 - tip.x) - x) * rate;
    y += (clamp(tip.y) - y) * rate;
    ready = true;
    if (!menu) move();
    return menu ? commands[selected()] : "Pointing";
  }
  return { frame, release, selection: () => (menu ? selected() : -1) };
}
