import { track } from "../src/track";
import { commands, controller } from "./gestures";
type Host = {
  postMessage: (s: string) => void;
  addEventListener: (
    type: string,
    cb: (e: MessageEvent<string>) => void,
  ) => void;
};
const host = (window as unknown as { chrome?: { webview?: Host } }).chrome
  ?.webview;
const video = document.querySelector("video")!,
  practice = document.querySelector<HTMLButtonElement>("#practice")!,
  count = document.querySelector<HTMLElement>("#count")!,
  canvas = document.querySelector("canvas")!,
  ctx = canvas.getContext("2d")!,
  button = document.querySelector("button")!,
  output = document.querySelector("output")!,
  menu = document.querySelector("nav")!;
for (const name of commands) {
  const b = document.createElement("b");
  b.textContent = name;
  menu.append(b);
}
const send = (s: string) => host?.postMessage(s);
let current: AbortController | undefined;
function stop(reason = "Camera off") {
  current?.abort();
  current = undefined;
  video.srcObject = null;
  practice.hidden = false;
  count.hidden = true;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  output.className = "";
  button.className = "";
  button.textContent = "Start Windows control";
  output.value = reason;
  render(-1);
}
function render(index: number) {
  menu.hidden = index < 0;
  document.querySelector("section")!.hidden = !menu.hidden;
  Array.from(menu.children).forEach((el, i) =>
    el.classList.toggle("on", i === index),
  );
}
function markers(
  hands: { x: number; y: number }[][],
  pinch: boolean,
  two: boolean,
) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.clearRect(0, 0, w, h);
  const scale = Math.min(w / video.videoWidth, h / video.videoHeight);
  for (const hand of hands) {
    ctx.strokeStyle = pinch || two ? "#8bffcc" : "#fff";
    ctx.lineWidth = 2;
    for (const i of two ? [8, 12] : [4, 8]) {
      const x = w / 2 + (0.5 - hand[i].x) * video.videoWidth * scale;
      const y = h / 2 + (hand[i].y - 0.5) * video.videoHeight * scale;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
async function start(training: boolean) {
  const c = (current = new AbortController());
  let clicks = 0,
    flashUntil = 0;
  const input = controller((action) => {
    if (action === "click") {
      clicks++;
      count.textContent = clicks === 1 ? "1 click" : clicks + " clicks";
    }
    if (!training || action === "stop") send(action);
  });
  practice.hidden = true;
  count.hidden = !training;
  count.textContent = "0 clicks";
  button.className = "live";
  button.textContent = training ? "Stop practice" : "Stop Windows control";
  output.value = "Starting camera…";
  const fail = () => {
    if (!c.signal.aborted) {
      send("stop");
      stop("Check camera access");
    }
  };
  try {
    await track(
      video,
      c.signal,
      (hands, t) => {
        send("frame");
        const status = input.frame(
          hands,
          t,
          video.videoWidth / video.videoHeight,
        );
        markers(hands, input.pinched(), input.twoFingers());
        if (status === "Click") flashUntil = t + 450;
        const flash = t < flashUntil && !input.pinched();
        output.value = flash ? "Click ✓" : status;
        output.classList.toggle("hit", flash || input.pinched());
        render(input.selection());
      },
      fail,
    );
  } catch {
    fail();
  }
}
if (host) {
  practice.disabled = false;
  practice.onclick = (e) => {
    if (e.isTrusted && !current) send("practice");
  };
  button.disabled = false;
  button.onclick = (e) => {
    if (e.isTrusted) send(current ? "stop" : "arm");
  };
  host.addEventListener("message", (e) => {
    if (e.data === "armed" || e.data === "practice") {
      if (!current) void start(e.data === "practice");
    } else if (current || e.data !== "Camera off") stop(e.data);
  });
} else output.value = "Open Holo Windows.cmd";
