import type { Point } from "./vision";

export function distance(a: Point, b: Point, aspect: number) {
  return Math.hypot((a.x - b.x) * aspect, a.y - b.y);
}

// Ignore thumb position when counting fingers. Measure from the wrist so
// the same poses work with either hand and with the hand tilted sideways.
export function pose(hand: Point[], aspect: number, wasTwo = false) {
  const d = (a: number, b: number) => distance(hand[a], hand[b], aspect);
  const size = Math.max(0.035, d(0, 9), d(5, 17));
  const up = (i: number) =>
    d(i, 0) > d(i - 2, 0) * (wasTwo && i <= 12 ? 1.1 : 1.16);
  const index = up(8),
    middle = up(12),
    ring = up(16),
    little = up(20);
  return {
    gap: d(4, 8) / size,
    point: index && !middle && !ring && !little,
    two: index && middle && !ring && !little,
    palm: index && middle && ring && little,
  };
}

// A tap must start and finish pointing. Motion, a tracking gap or a third
// pose cancels it, so ending a scroll cannot also activate a control.
export function fingerTap() {
  let anchor: Point | undefined,
    started = 0,
    last = -Infinity,
    confirmed = false;
  function reset() {
    anchor = undefined;
    confirmed = false;
  }
  function update(
    t: number,
    tip: Point,
    aspect: number,
    two: boolean,
    point: boolean,
    armed: boolean,
  ) {
    if (t - last > 180) {
      reset();
      armed = false;
    }
    last = t;
    if (anchor && (distance(anchor, tip, aspect) > 0.032 || t - started > 650))
      reset();
    if (two) {
      if (anchor) confirmed = t - started >= 75;
      else if (armed) {
        anchor = tip;
        started = t;
      }
      return false;
    }
    const click = point && confirmed;
    reset();
    return click;
  }
  return { update, reset, pending: () => !!anchor, ready: () => confirmed };
}
