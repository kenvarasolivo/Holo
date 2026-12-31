import type { Point } from "./vision";

export function gestures(
  cursor: HTMLElement,
  drag: (dx: number, dy: number, x: number, y: number) => void,
  zoom: (r: number) => void,
  menu: () => void,
  interactive = true,
  startStroke?: (x: number, y: number) => void,
) {
  let selected = false,
    last: Point | undefined,
    pressed = false,
    wasWriting = false,
    span = 0,
    palm: number | undefined,
    pointingSince: number | undefined,
    previousTime = 0,
    offset = { x: 0, y: 0 },
    button: HTMLButtonElement | null = null;
  function target(next: HTMLButtonElement | null) {
    if (button === next) return;
    button?.classList.remove("target");
    button = next;
    button?.classList.add("target");
  }
  // Preserve the first few samples while checking for an intentional pen pose.
  const pending: Point[] = [];
  function clear() {
    pending.length = 0;
    selected = pressed = wasWriting = false;
    last = palm = pointingSince = undefined;
    span = 0;
    cursor.hidden = true;
    target(null);
  }
  return (hands: Point[][], time: number, airPen = false, aspect = 4 / 3) => {
    const dt = Math.max(1, Math.min(time - previousTime, 80));
    previousTime = time;
    if (!hands.length) {
      clear();
      return "Show your hand";
    }
    const dist = (a: Point, b: Point) =>
      Math.hypot((a.x - b.x) * aspect, a.y - b.y);
    const gap = (h: Point[]) =>
      dist(h[4], h[8]) / Math.max(0.035, dist(h[0], h[9]), dist(h[5], h[17]));
    const h = hands[0],
      contact = gap(h);
    const pinch = contact < (pressed || span ? 0.55 : 0.36);
    if (!pinch) selected = false;
    if (selected) return "Selected";
    if (hands.length > 1) {
      const both = pinch && gap(hands[1]) < (span ? 0.55 : 0.36);
      const d = Math.max(0.08, dist(h[8], hands[1][8]));
      const previous = span;
      clear();
      if (!both || airPen) return "Use one hand";
      if (previous && Math.abs(d - previous) > 0.004) zoom(d / previous);
      span = previous && Math.abs(d - previous) <= 0.004 ? previous : d;
      return "Zooming";
    }
    if (span && pinch) {
      span = 0;
      selected = pressed = true;
      return "Release pinch";
    }
    span = 0;
    const extended = (i: number) =>
      dist(h[i], h[0]) > 1.16 * dist(h[i - 2], h[0]);
    const open =
      !pinch &&
      [8, 12, 16, 20].every(extended) &&
      dist(h[4], h[5]) > 0.52 * dist(h[0], h[9]);
    if (!open) palm = undefined;
    else {
      palm ??= time;
      if (time - palm > 650) {
        menu();
        palm = Infinity;
      }
    }

    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    const rawX = ((0.86 - h[8].x) / 0.72) * innerWidth;
    const rawY = ((h[8].y - 0.14) / 0.72) * innerHeight;
    // Keep the aim point fixed as the index bends to touch the thumb.
    if (pinch && !pressed) {
      if (button?.isConnected) {
        const choice = button;
        clear();
        selected = pressed = true;
        choice.click();
        return "Selected";
      }
      offset =
        interactive && last
          ? { x: last.x - rawX, y: last.y - rawY }
          : { x: 0, y: 0 };
    }
    let x = clamp((rawX + (pinch ? offset.x : 0)) / innerWidth) * innerWidth;
    let y = clamp((rawY + (pinch ? offset.y : 0)) / innerHeight) * innerHeight;
    if (last) {
      const delta = Math.hypot(x - last.x, y - last.y);
      // Damp small tremors while following fast strokes with little lag.
      const tau = 9 + 65 / (1 + (delta / 10) ** 2);
      const closing = !airPen && !pinch && contact < 0.49 && !pressed;
      const rate = closing || delta < 1.3 ? 0 : 1 - Math.exp(-dt / tau);
      x = last.x + (x - last.x) * rate;
      y = last.y + (y - last.y) * rate;
    }
    const hit =
      (interactive || airPen) && !pinch
        ? document.elementFromPoint(x, y)
        : null;
    if (interactive)
      target(hit?.closest<HTMLButtonElement>("button:not(:disabled)") ?? null);
    const penPose =
      airPen &&
      hit?.id === "ink" &&
      extended(8) &&
      !extended(12) &&
      !extended(16) &&
      !extended(20) &&
      !pinch;
    if (penPose) {
      pointingSince ??= time;
      if (!wasWriting) pending.push({ x, y });
    } else {
      pointingSince = undefined;
      pending.length = 0;
    }
    const writing = pointingSince !== undefined && time - pointingSince >= 85;
    const active = airPen ? writing : pinch;
    const continuing = airPen ? wasWriting : pressed;
    if (active) {
      if (continuing && last) {
        if (x !== last.x || y !== last.y) drag(x - last.x, y - last.y, x, y);
      } else if (writing) {
        startStroke?.(pending[0].x, pending[0].y);
        for (let i = 1; i < pending.length; i++) {
          const a = pending[i - 1],
            b = pending[i];
          drag(b.x - a.x, b.y - a.y, b.x, b.y);
        }
        pending.length = 0;
      } else startStroke?.(x, y);
    }
    cursor.hidden = false;
    cursor.style.transform =
      "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%)";
    cursor.classList.toggle("pinch", active);
    wasWriting = writing;
    last = { x, y };
    pressed = pinch;
    return writing
      ? "Writing"
      : open
        ? "Open palm"
        : airPen && (pinch || hit?.id === "ink")
          ? "Pen up"
          : pinch
            ? "Pinching"
            : "Pointing";
  };
}
