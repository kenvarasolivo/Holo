import { track } from "../src/hands";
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
async function start() {
  const c = (current = new AbortController());
  const input = controller(send);
  button.className = "live";
  button.textContent = "Stop Windows control";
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
        output.value = input.frame(hands, t);
        render(input.selection());
      },
      fail,
    );
  } catch {
    fail();
  }
}
if (host) {
  button.disabled = false;
  button.onclick = (e) => {
    if (e.isTrusted) send(current ? "stop" : "arm");
  };
  host.addEventListener("message", (e) => {
    if (e.data === "armed") {
      if (!current) void start();
    } else if (current || e.data !== "Camera off") stop(e.data);
  });
} else output.value = "Open Holo Windows.cmd";
