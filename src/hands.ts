import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
type Point = { x: number; y: number };
export function gestures(
  cursor: HTMLElement,
  drag: (x: number, y: number) => void,
  zoom: (r: number) => void,
  menu: () => void,
  interactive = true,
) {
  let selected = false;
  let last: Point | undefined,
    pressed = false,
    span = 0,
    palm = 0,
    button: HTMLButtonElement | null = null;
  function clear() {
    selected = false;
    last = undefined;
    pressed = false;
    span = palm = 0;
    cursor.hidden = true;
    button?.classList.remove("target");
    button = null;
  }
  return (hands: Point[][], time: number) => {
    if (!hands.length) {
      clear();
      return "Show your hand";
    }
    const dist = (a: Point, b: Point) =>
      Math.hypot(((a.x - b.x) * 4) / 3, a.y - b.y);
    const pinched = (h: Point[]) =>
      dist(h[4], h[8]) < dist(h[0], h[9]) * (pressed || span ? 0.49 : 0.31);
    const h = hands[0],
      pinch = pinched(h);
    if (!pinch) selected = false;
    if (selected) return "Selected";
    if (pinch && hands[1] && pinched(hands[1])) {
      const d = Math.max(0.08, dist(h[8], hands[1][8]));
      if (span) zoom(d / span);
      clear();
      span = d;
      return "Zooming";
    }
    if (span && pinch) {
      span = 0;
      selected = true;
      pressed = true;
      return "Release pinch";
    }
    span = 0;
    const open =
      !pinch &&
      [8, 12, 16, 20].every(
        (i) => dist(h[i], h[0]) > 1.2 * dist(h[i - 2], h[0]),
      ) &&
      dist(h[4], h[5]) > 0.52 * dist(h[0], h[9]);
    if (!open) palm = 0;
    else if (!palm) palm = time;
    else if (time - palm > 650) {
      menu();
      palm = Infinity;
    }
    const clamp = (v: number) => Math.max(0, Math.min(1, (v - 0.14) / 0.72));
    let x = clamp(1 - h[8].x) * innerWidth,
      y = clamp(h[8].y) * innerHeight;
    if (last) {
      x = last.x * 0.54 + x * 0.46;
      y = last.y * 0.54 + y * 0.46;
    }
    if (pinch && !pressed && button) {
      button.click();
      clear();
      selected = true;
      pressed = true;
      return "Selected";
    }
    if (pinch && pressed && last && !button) drag(x - last.x, y - last.y);
    if (!pinch) {
      button?.classList.remove("target");
      button = interactive
        ? (document.elementFromPoint(x, y)?.closest("button") ?? null)
        : null;
      button?.classList.add("target");
    }
    cursor.hidden = false;
    cursor.style.left = x + "px";
    cursor.style.top = y + "px";
    cursor.classList.toggle("pinch", pinch);
    last = { x, y };
    pressed = pinch;
    return pinch ? "Pinching" : open ? "Open palm" : "Pointing";
  };
}
export async function track(
  video: HTMLVideoElement,
  signal: AbortSignal,
  onFrame: (hands: NormalizedLandmark[][], now: number) => void,
  fail: () => void,
) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: 640, height: 480, facingMode: "user" },
    audio: false,
  });
  const stop = () => stream.getTracks().forEach((t) => t.stop());
  if (signal.aborted) {
    stop();
    return;
  }
  signal.addEventListener("abort", stop);
  stream.getVideoTracks()[0].onended = fail;
  video.srcObject = stream;
  await video.play();
  const { FilesetResolver, HandLandmarker } =
    await import("@mediapipe/tasks-vision");
  const detector = await HandLandmarker.createFromOptions(
    await FilesetResolver.forVisionTasks(
      new URL("wasm", document.baseURI).href,
    ),
    {
      baseOptions: {
        modelAssetPath: new URL("hand.task", document.baseURI).href,
      },
      runningMode: "VIDEO",
      numHands: 2,
    },
  );
  if (signal.aborted) {
    detector.close();
    return;
  }
  signal.addEventListener("abort", () => detector.close());
  let prev = -1;
  function frame(now: number) {
    if (signal.aborted) return;
    try {
      if (video.readyState >= 2 && video.currentTime !== prev) {
        prev = video.currentTime;
        onFrame(detector.detectForVideo(video, now).landmarks, now);
      }
      requestAnimationFrame(frame);
    } catch {
      fail();
    }
  }
  requestAnimationFrame(frame);
}
