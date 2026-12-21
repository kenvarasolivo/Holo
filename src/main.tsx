import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Video,
  VideoOff,
  Rotate3D,
  Move,
  Scaling,
  RotateCcw,
  Hand,
  Mouse,
  Maximize,
  Minimize,
  X,
  Scan,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { scene, names, type Tool } from "./scene";
import { lake } from "./lake";
import { gestures, track } from "./hands";
import "./style.css";

const tools = [Rotate3D, Move, Scaling, RotateCcw],
  labels = ["Rotate", "Move", "Scale", "Reset"];
function App() {
  const [choice, choose] = useState(0),
    [tool, setTool] = useState(0),
    [active, setActive] = useState(false),
    [status, info] = useState(""),
    [panel, show] = useState(""),
    [full, expand] = useState(false);
  const stage = useRef<ReturnType<typeof scene> | null>(null),
    controller = useRef<AbortController | null>(null);
  const mode = useRef(0),
    overlay = useRef(""),
    dragging = useRef(false);
  function select(i: number) {
    choose(i);
    stage.current?.reset(i);
    show("");
  }
  function action(i: number) {
    if (i === 3) stage.current?.reset();
    else {
      mode.current = i;
      setTool(i);
    }
    show("");
  }
  function drag(x: number, y: number) {
    if (!overlay.current)
      stage.current?.drag(labels[mode.current] as Tool, x, y);
  }
  function stop() {
    controller.current?.abort();
    controller.current = null;
    setActive(false);
    document.querySelector("video")!.srcObject = null;
    document.querySelector<HTMLElement>("#cursor")!.hidden = true;
    document.querySelector(".target")?.classList.remove("target");
  }
  async function start() {
    if (controller.current) {
      stop();
      return;
    }
    show("");
    setActive(true);
    info("Starting…");
    const c = (controller.current = new AbortController());
    const read = gestures(
      document.querySelector("#cursor")!,
      drag,
      (r) => {
        if (!overlay.current) stage.current?.scale(r);
      },
      () => show((p) => (p ? "" : "Commands")),
    );
    function fail() {
      if (!c.signal.aborted) {
        stop();
        show("Camera unavailable");
      }
    }
    try {
      await track(
        document.querySelector("video")!,
        c.signal,
        (hands, t) => info(read(hands, t)),
        fail,
      );
    } catch {
      fail();
    }
  }
  useEffect(() => {
    overlay.current = panel;
  }, [panel]);
  useEffect(() => {
    lake(document.querySelector("#lake")!);
    try {
      stage.current = scene(
        document.querySelector("#stage")!,
        Array.from(document.querySelectorAll(".dock canvas")),
      );
    } catch (e) {
      console.error(e);
      show("3D unavailable");
    }
    document.addEventListener("fullscreenchange", () =>
      expand(!!document.fullscreenElement),
    );
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        show("");
        stop();
      }
      if (e.key.toLowerCase() === "r") action(3);
    });
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
    });
  }, []);
  const rail = tools.map((Icon, i) => (
    <button
      key={i}
      aria-label={labels[i]}
      aria-pressed={i === tool}
      onClick={() => action(i)}
    >
      <Icon />
      <span>{labels[i]}</span>
    </button>
  ));
  return (
    <main>
      <canvas id="lake" />
      <div className="shade" />
      <div className="orbit">
        <i />
        <i />
        <i />
        <i />
      </div>
      <canvas
        id="stage"
        aria-label="3D workspace"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onLostPointerCapture={() => (dragging.current = false)}
        onPointerMove={(e) => {
          if (dragging.current) drag(e.movementX, e.movementY);
        }}
        onWheel={(e) => stage.current?.scale(Math.exp(-e.deltaY * 0.0015))}
      />
      <header>
        <div className="brand">
          <svg
            viewBox="0 0 42 38"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
          >
            {[0, 60, 120].map((a) => (
              <ellipse
                key={a}
                cx="21"
                cy="19"
                rx="18"
                ry="9"
                transform={"rotate(" + a + " 21 19)"}
              />
            ))}
          </svg>
          Holo
        </div>
        <div className="title">3D Workspace</div>
        <button className="camera" onClick={start}>
          {active ? <VideoOff /> : <Video />}
          {active ? "Stop camera" : "Enable camera"}
        </button>
        <button
          className="glass round"
          aria-label="Toggle fullscreen"
          onClick={() =>
            full
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen()
          }
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
      </header>
      <aside className="glass rail">{rail}</aside>
      <div className="preview glass" hidden={!active}>
        <video muted playsInline />
        <div>{status}</div>
      </div>
      <footer>
        <div className="dock glass">
          {names.map((n, i) => (
            <button
              key={n}
              aria-pressed={choice === i}
              onClick={() => select(i)}
            >
              <canvas />
              {n}
            </button>
          ))}
        </div>
        <div className="hint">
          {active ? <Hand /> : <Mouse />}
          {active ? "Pinch and drag" : "Drag"} to {labels[tool].toLowerCase()}{" "}
          <b /> {active ? "Two pinches" : "Scroll"} to zoom
        </div>
      </footer>
      <button className="guide glass" onClick={() => show("Gesture guide")}>
        <Hand />
        Gesture guide
      </button>
      {panel && (
        <div className="veil" onClick={() => show("")}>
          <section
            className="glass"
            role="dialog"
            aria-label={panel}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close"
              aria-label="Close"
              onClick={() => show("")}
            >
              <X />
            </button>
            <h2>{panel}</h2>
            {panel === "Gesture guide" ? (
              <>
                <p>Keep your hand in view with your palm facing the camera.</p>
                {[
                  "Point|Aim at a control",
                  "Pinch|Select a control",
                  "Pinch and drag|Use the active tool",
                  "Open palm|Hold to toggle commands",
                  "Pinch with both hands|Spread or close to zoom",
                ].map((s) => (
                  <div className="row" key={s}>
                    {s.split("|").map((v) => (
                      <span key={v}>{v}</span>
                    ))}
                  </div>
                ))}
                <p>
                  Tracking stays on this device. Press Esc to stop the camera.
                </p>
                <button
                  className="camera"
                  onClick={() => (active ? show("") : start())}
                >
                  {active ? "Got it" : "Enable camera"}
                </button>
              </>
            ) : panel === "Commands" ? (
              <>
                <div className="commands">{rail}</div>
                <div className="row">
                  <button onClick={() => select((choice + 4) % 5)}>
                    <ChevronLeft />
                    Previous
                  </button>
                  {names[choice]}
                  <button onClick={() => select((choice + 1) % 5)}>
                    Next
                    <ChevronRight />
                  </button>
                </div>
              </>
            ) : panel === "3D unavailable" ? (
              <p>
                Enable hardware acceleration in Edge and reopen Holo to use
                WebGL 2.
              </p>
            ) : (
              <>
                <p>
                  Allow camera access in Edge and Windows, then close any other
                  apps using your webcam. You can also use the mouse.
                </p>
                <button className="camera" onClick={start}>
                  <Scan />
                  Try again
                </button>
              </>
            )}
          </section>
        </div>
      )}
      <div id="cursor" hidden />
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
