import type { Point } from "./vision";
import { distance, fingerTap, pose } from "./poses";

export function gestures(
  cursor: HTMLElement,
  drag: (dx: number, dy: number, x: number, y: number) => void,
  zoom: (r: number) => void,
  menu: () => void,
  interactive = true,
  startStroke?: (x: number, y: number) => void,
) {
  const tap = fingerTap();
  let selected = false,
    wasTwo = false,
    aimed = false,
    sliding = false,
    slideStart: Point | undefined,
    zoomPose = "",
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
    tap.reset();
    aimed = wasTwo = sliding = false;
    slideStart = undefined;
    zoomPose = "";
    pending.length = 0;
    selected = pressed = wasWriting = false;
    last = palm = pointingSince = undefined;
    span = 0;
    cursor.hidden = true;
    target(null);
  }
  return (
    hands: Point[][],
    time: number,
    airPen = false,
    aspect = 4 / 3,
    viewer = true,
  ) => {
    const dt = Math.max(1, Math.min(time - previousTime, 80));
    previousTime = time;
    if (!hands.length) {
      clear();
      return "Show your hand";
    }
    const h = hands[0],
      { gap: contact, point, two, palm: spread } = pose(h, aspect, wasTwo);
    const pinch = contact < (pressed || zoomPose === "pinch" ? 0.55 : 0.36);
    if (!pinch) selected = false;
    if (selected) return "Selected";
    if (hands.length > 1) {
      const other = pose(hands[1], aspect);
      const mode =
        pinch && other.gap < (zoomPose === "pinch" ? 0.55 : 0.36)
          ? "pinch"
          : spread && other.palm
            ? "palms"
            : "";
      const joint = mode === "palms" ? 9 : 8;
      const d = Math.max(0.08, distance(h[joint], hands[1][joint], aspect));
      const previous = zoomPose === mode ? span : 0;
      clear();
      if (!viewer || airPen) return "Use one hand";
      if (!mode) return "Open both hands";
      zoomPose = mode;
      span = previous || d;
      if (Math.abs(d - span) > 0.008) {
        zoom(d / span);
        span = d;
      }
      return "Zooming";
    }
    if (span && pinch) {
      span = 0;
      selected = pressed = true;
      return "Release pinch";
    }
    if (span && zoomPose === "palms" && spread) palm = Infinity;
    span = 0;
    zoomPose = "";
    const open = !pinch && spread;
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
    const pair = two && !pinch;
    const tapped = tap.update(
      time,
      h[8],
      aspect,
      pair,
      point && !pinch,
      aimed && !!button,
    );
    if (tapped && button?.isConnected) {
      const choice = button;
      clear();
      choice.click();
      return "Selected";
    }
    aimed = point && !pinch;
    if (pair && !wasTwo) {
      sliding = false;
      slideStart = viewer && !airPen && !button ? h[8] : undefined;
      if (slideStart) startStroke?.(rawX, rawY);
    }
    if (!pair) {
      slideStart = undefined;
      sliding = false;
    }
    wasTwo = pair;
    if (tap.pending()) {
      cursor.classList.add("pinch");
      return tap.ready() ? "Lower to select" : "Hold briefly";
    }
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
      target(
        !pair && !open
          ? (hit?.closest<HTMLButtonElement>("button:not(:disabled)") ?? null)
          : null,
      );
    if (!viewer) slideStart = undefined;
    if (slideStart && last) {
      if (distance(slideStart, h[8], aspect) > 0.012) sliding = true;
      if (sliding && (x !== last.x || y !== last.y))
        drag(x - last.x, y - last.y, x, y);
    }
    const penPose = airPen && hit?.id === "ink" && point && !pinch;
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
    cursor.classList.toggle("pinch", active || sliding);
    wasWriting = writing;
    last = { x, y };
    pressed = pinch;
    if (button && aimed) return "Raise middle finger";
    if (slideStart) return sliding ? "Sliding" : "Move two fingers";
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
