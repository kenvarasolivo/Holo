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
  Cog,
  HeartPulse,
  PenLine,
  Layers,
  Upload,
  Download,
  ChevronLeft,
  Bookmark,
  ScanLine,
  Play,
  Undo2,
  Trash2,
  Pointer,
  HandGrab,
  ZoomIn,
  ChevronRight,
  ShieldCheck,
  Square,
  Activity,
} from "lucide-react";
import { scene, parts, notes, type Tool } from "./scene";
import { sampleStack, picture, composite } from "./files";
import { gestures } from "./hands";
import { track } from "./track";
import { sample, penSample, skeleton, ink, type Point } from "./vision";
import "./style.css";

const tabs = ["Engineering", "Healthcare", "Teaching"],
  colors = ["#54eaff", "#be99ff", "#ffc675", "#ff82ac", "#ffffff"];
const toolStatus = [
  ["Rotating", "Moving", "Scaling"],
  ["Browsing", "Contrast", "Scaling"],
];
const guide = [
  "Point|Aim with one finger",
  "Raise and lower middle finger|Select",
  "Slide two fingers|Use the active tool",
  "Spread two palms|Zoom in",
  "Bring palms together|Zoom out",
  "Hold one palm|Commands",
];
function App() {
  const [page, setPage] = useState(0),
    [tool, setTool] = useState(0),
    [airPen, setAirPen] = useState(false),
    [panel, show] = useState(""),
    [full, expand] = useState(false);
  const [part, select] = useState(-1),
    [spread, explode] = useState(true),
    [wire, mesh] = useState(false),
    [file, setFile] = useState("");
  const [stack, setStack] = useState<string[]>([]),
    [slice, setSlice] = useState(13),
    [magnification, magnify] = useState(1),
    [contrast, adjust] = useState(1),
    [marks, mark] = useState<number[]>([]),
    [sampleSeries, setSample] = useState(true);
  const [background, setBackground] = useState("triangle.svg"),
    [title, setTitle] = useState("Geometry lesson");
  const images = useRef<string[]>([]),
    distance = useRef(0);
  const [error, warn] = useState("");
  const labels =
    page === 1 ? ["Browse", "Contrast", "Scale"] : ["Rotate", "Move", "Scale"];
  const [step, caption] = useState("");
  const [input, setInput] = useState(""),
    [status, info] = useState(""),
    [count, setCount] = useState(21),
    [color, paint] = useState(colors[0]);
  const stage = useRef<ReturnType<typeof scene> | null>(null),
    pen = useRef<ReturnType<typeof ink> | null>(null),
    controller = useRef<AbortController | null>(null);
  const cursor = useRef<HTMLDivElement>(null),
    video = useRef<HTMLVideoElement>(null),
    preview = useRef<HTMLCanvasElement>(null);
  const state = useRef({ page, tool, panel, color, stack, airPen });
  state.current = { page, tool, panel, color, stack, airPen };
  const active = input === "camera",
    demo = input === "demo",
    engineering = page === 0,
    medical = page === 1,
    draw = page === 2;
  function browse(d: number) {
    setSlice((v) =>
      Math.max(0, Math.min(state.current.stack.length - 1, v + d)),
    );
  }
  function zoom(r: number) {
    if (state.current.panel) return;
    if (state.current.page === 1)
      magnify((z) => Math.max(0.5, Math.min(4, z * r)));
    if (state.current.page === 0) stage.current?.scale(r);
  }
  function drag(dx: number, dy: number, x: number, y: number) {
    const { page, tool, panel, color } = state.current;
    if (panel) return;
    if (page === 2) pen.current?.draw(x, y, color);
    else if (page === 0)
      stage.current?.drag(["Rotate", "Move", "Scale"][tool] as Tool, dx, dy);
    else if (tool === 0) {
      distance.current += dx - dy;
      const steps = Math.trunc(distance.current / 16);
      if (steps) {
        browse(steps);
        distance.current -= steps * 16;
      }
    } else if (tool === 1)
      adjust((v) => Math.min(3, Math.max(0.4, v - dy * 0.01)));
    else zoom(Math.exp(-dy * 0.009));
  }
  function reset() {
    if (state.current.page === 2) pen.current?.clear();
    else if (state.current.page === 1) {
      magnify(1);
      adjust(1);
      distance.current = 0;
      setSlice(Math.floor(state.current.stack.length / 2));
    } else stage.current?.reset();
  }
  function board(url: string, name: string) {
    pen.current?.clear();
    setTitle(name);
    setBackground(url);
    navigate(2);
  }
  function snapshot() {
    if (engineering) {
      stage.current?.render();
      return composite(document.querySelector<HTMLCanvasElement>("#stage")!);
    }
    if (medical) {
      const image = document.querySelector<HTMLImageElement>("#scan")!;
      const c = document.createElement("canvas");
      c.width = image.naturalWidth;
      c.height = image.naturalHeight;
      const ctx = c.getContext("2d")!;
      ctx.filter = "contrast(" + contrast + ")";
      const k = Math.max(1, magnification);
      ctx.drawImage(
        image,
        ((1 - k) * c.width) / 2,
        ((1 - k) * c.height) / 2,
        c.width * k,
        c.height * k,
      );
      return c.toDataURL();
    }
    const canvas = document.querySelector<HTMLCanvasElement>("#ink")!;
    return composite(
      document.querySelector<HTMLImageElement>("#background") || canvas,
      canvas,
    );
  }
  function save() {
    const a = document.createElement("a");
    a.href = snapshot();
    a.download =
      "Holo-" + tabs[page] + (medical ? "-" + (slice + 1) : "") + ".png";
    a.click();
  }
  async function open(files: File[]) {
    warn("");
    try {
      if (engineering) {
        if (files[0].size > 30000000) throw Error();
        stage.current!.load(await files[0].arrayBuffer());
        setFile(files[0].name);
        select(-1);
        mesh(false);
      } else if (medical) {
        const urls = await Promise.all(
          files
            .sort((a, b) =>
              a.name.localeCompare(b.name, undefined, { numeric: true }),
            )
            .map(picture),
        );
        setStack(urls);
        setSample(false);
        setSlice(0);
        mark([]);
        adjust(1);
        magnify(1);
      } else board(await picture(files[0]), files[0].name);
    } catch {
      warn(
        engineering
          ? "Choose a valid STL under 30 MB."
          : "Choose a PNG or JPEG image.",
      );
    }
  }
  function stop() {
    controller.current?.abort();
    controller.current = null;
    setInput("");
    caption("");
    info("");
    setCount(21);
    video.current!.srcObject = null;
    cursor.current!.hidden = true;
    document.querySelector(".target")?.classList.remove("target");
    skeleton(preview.current!, [sample()]);
    pen.current?.end();
  }
  async function start(simulated = false) {
    stop();
    show("");
    const c = (controller.current = new AbortController());
    setInput(simulated ? "demo" : "camera");
    info("Starting…");
    setCount(0);
    const pointer = cursor.current!;
    const read = gestures(
      pointer,
      drag,
      zoom,
      () => show((p) => (p ? "" : "Commands")),
      !simulated,
      (x, y) => {
        distance.current = 0;
        if (state.current.page === 2) drag(0, 0, x, y);
      },
    );
    function frame(hands: Point[][], t: number) {
      const { page, panel, airPen } = state.current;
      if (last.current) return;
      const message = read(
        hands,
        t,
        page === 2 && !panel && airPen,
        simulated
          ? 4 / 3
          : video.current!.videoWidth / video.current!.videoHeight,
        page !== 2 && !panel,
      );
      if (c.signal.aborted) return;
      if (message !== "Pinching" && message !== "Writing") pen.current?.end();
      info(
        message === "Sliding" ? toolStatus[page][state.current.tool] : message,
      );
      setCount(hands.length * 21);
      skeleton(preview.current!, hands);
    }
    if (simulated) {
      if (innerWidth <= 880) window.scrollTo(0, 0);
      setTool(0);
      if (engineering) {
        if (!file) {
          select(2);
          explode(true);
        }
        stage.current?.reset();
      }
      if (medical) reset();
      caption(
        draw
          ? airPen
            ? "One finger to write, two to lift"
            : "Circle a detail with a pinch"
          : medical
            ? "Browse adjacent slices"
            : file
              ? "Rotate your model"
              : "Inspect the stator windings",
      );
      const bounds = document.querySelector("#ink")!.getBoundingClientRect();
      const begin = performance.now();
      function animate(t: number) {
        if (c.signal.aborted) return;
        const progress = (t - begin) / 4600;
        if (progress >= 1) {
          if (draw || progress >= 1.7) {
            stop();
            return;
          }
          caption(
            medical
              ? "Zoom in on the current slice"
              : "Spread both hands to inspect detail",
          );
          const gap =
            0.175 + 0.065 * Math.sin(((progress - 1) * Math.PI) / 0.7);
          const pair = [-gap, gap].map((offset) =>
            sample().map((p) => ({
              x: (p.x - 0.5) * 0.49 + 0.5 + offset,
              y: p.y * 0.72 + 0.14,
            })),
          );
          frame(pair, t);
          requestAnimationFrame(animate);
          return;
        }
        const a =
          Math.max(0, Math.min(1, (progress - 0.12) / 0.76)) * Math.PI * 2;
        const down = progress > 0.1 && progress < 0.9;
        if (draw) {
          const x =
            0.86 -
            (0.72 *
              (bounds.left + bounds.width * (0.53 + 0.095 * Math.sin(a)))) /
              innerWidth;
          const y =
            0.14 +
            (0.72 * (bounds.top + bounds.height * (0.48 + 0.1 * Math.cos(a)))) /
              innerHeight;
          frame(
            [airPen ? penSample(x, y, down) : sample(x - 0.58, y - 0.4, down)],
            t,
          );
        } else {
          frame(
            [
              penSample(
                0.5 + 0.14 * Math.sin(a),
                0.38 + 0.105 * Math.cos(a),
                !down,
              ),
            ],
            t,
          );
        }
        requestAnimationFrame(animate);
      }
      requestAnimationFrame(animate);
      return;
    }
    function fail() {
      if (!c.signal.aborted) {
        stop();
        show("Camera unavailable");
      }
    }
    try {
      await track(video.current!, c.signal, frame, fail);
    } catch {
      fail();
    }
  }
  useEffect(() => {
    skeleton(preview.current!, [sample()]);
    sampleStack()
      .then((urls) => {
        images.current = urls;
        setStack((old) => (old.length ? old : urls));
      })
      .catch(() => warn("Sample unavailable. Open a local series."));
    pen.current = ink(document.querySelector("#ink")!);
    try {
      stage.current = scene(document.querySelector("#stage")!);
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
      if (e.key.toLowerCase() === "r" && state.current.page !== 2) reset();
    });
    window.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
    });
  }, []);
  useEffect(() => {
    stage.current?.configure(part, spread, wire, !!file);
  }, [part, spread, wire, file, page]);
  function navigate(i: number) {
    if (demo) stop();
    pen.current?.end();
    setPage(i);
    setTool(0);
    show("");
    warn("");
    distance.current = 0;
  }
  const nav = [Cog, HeartPulse, PenLine].map((Icon, i) => (
    <button key={i} aria-pressed={page === i} onClick={() => navigate(i)}>
      <Icon />
      {tabs[i]}
    </button>
  ));
  const rail = draw ? (
    <>
      {colors.map((c) => (
        <button
          key={c}
          aria-label={"Ink " + c}
          aria-pressed={color === c}
          onClick={() => paint(c)}
        >
          <i style={{ background: c }} />
        </button>
      ))}
      <button aria-label="Undo" onClick={() => pen.current?.undo()}>
        <Undo2 />
      </button>
      <button aria-label="Clear drawing" onClick={reset}>
        <Trash2 />
      </button>
    </>
  ) : (
    <>
      {[medical ? Layers : Rotate3D, medical ? Activity : Move, Scaling].map(
        (Icon, i) => (
          <button
            key={i}
            aria-pressed={tool === i}
            onClick={() => {
              setTool(i);
              show("");
            }}
          >
            <Icon />
            {labels[i]}
          </button>
        ),
      )}
      <button onClick={reset}>
        <RotateCcw />
        Reset
      </button>
    </>
  );
  const camera = (
    <button
      className="camera"
      onClick={() => {
        show("");
        active ? stop() : start();
      }}
    >
      {active ? <VideoOff /> : <Video />}
      {active ? "Stop camera" : "Enable camera"}
    </button>
  );
  const last = useRef<Point | null>(null);
  return (
    <main>
      <header>
        <div className="brand">
          <svg
            viewBox="0 0 40 40"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          >
            {[0, 60, 120].map((a) => (
              <ellipse
                key={a}
                cx="20"
                cy="20"
                rx="18"
                ry="8"
                transform={"rotate(" + a + " 20 20)"}
              />
            ))}
          </svg>
          Holo
        </div>
        <nav>{nav}</nav>
        <div className="actions">
          {camera}
          {document.fullscreenEnabled && (
            <button
              aria-label="Toggle fullscreen"
              onClick={() =>
                full
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen()
              }
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          )}
        </div>
      </header>
      <div className="workspace">
        <div className="center">
          <div
            className={draw ? "viewport board" : "viewport"}
            onPointerDown={(e) => {
              distance.current = 0;
              if ((e.target as Element).closest("button")) return;
              last.current = { x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
              if (draw) drag(0, 0, e.clientX, e.clientY);
            }}
            onLostPointerCapture={() => {
              last.current = null;
              pen.current?.end();
            }}
            onPointerMove={(e) => {
              if (last.current) {
                drag(
                  e.clientX - last.current.x,
                  e.clientY - last.current.y,
                  e.clientX,
                  e.clientY,
                );
                last.current = { x: e.clientX, y: e.clientY };
              }
            }}
            onWheel={(e) => zoom(Math.exp(-e.deltaY * 0.0015))}
          >
            <canvas
              id="stage"
              style={{ visibility: engineering ? "visible" : "hidden" }}
            />

            {medical && stack[slice] && (
              <img
                id="scan"
                alt={"Slice " + (slice + 1)}
                draggable={false}
                src={stack[slice]}
                style={{
                  transform: "scale(" + magnification + ")",
                  filter: "contrast(" + contrast + ")",
                }}
              />
            )}
            {draw && background && (
              <img
                id="background"
                src={background}
                draggable={false}
                alt="Teaching reference"
              />
            )}
            <canvas id="ink" hidden={!draw} />
            <div hidden={!engineering}>
              {parts.map((n, i) => (
                <button
                  id={"part" + i}
                  key={i}
                  className="tag"
                  aria-label={"Isolate " + n}
                  onClick={() => select(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
          <div className="context">
            {step ||
              (engineering
                ? file || parts[part] || "Brushless motor"
                : medical
                  ? "Slice " +
                    (slice + 1) +
                    " / " +
                    stack.length +
                    "  /  " +
                    Math.round(magnification * 100) +
                    "%"
                  : title)}
          </div>
          <footer>
            <div className="rail glass">{rail}</div>
            <div className="hint">
              {input ? <Hand /> : <Mouse />}
              {input && draw && airPen
                ? "Point"
                : input
                  ? draw
                    ? "Pinch and drag"
                    : "Slide two fingers"
                  : "Drag"}{" "}
              to {draw ? "draw" : labels[tool].toLowerCase()}
              {!draw && (
                <>
                  <b />
                  {input
                    ? "Spread hands"
                    : navigator.maxTouchPoints
                      ? "Use Scale"
                      : "Scroll"}{" "}
                  to zoom
                </>
              )}
            </div>
          </footer>
        </div>
        <aside className="left">
          <div className="intro">
            <small>
              <i />{" "}
              {engineering
                ? "Design review"
                : medical
                  ? "Training only"
                  : "Presentation"}
            </small>
            <h1>
              {engineering
                ? "Part inspection"
                : medical
                  ? "Image review"
                  : "Whiteboard"}
            </h1>
            <p>
              {engineering
                ? "Inspect a part hands-free at the workbench."
                : medical
                  ? "Browse a teaching series without touching the workstation."
                  : "Mark up a reference image while presenting."}
            </p>
          </div>
          {engineering ? (
            <section className="glass">
              <h3>
                <Layers />
                {file ? "Local model" : "Motor assembly"}
              </h3>
              {file ? (
                <>
                  <p>{file}</p>
                  <button
                    className="unit"
                    onClick={() => {
                      setFile("");
                      reset();
                    }}
                  >
                    Load sample motor
                  </button>
                </>
              ) : (
                <>
                  {parts.map((n, i) => (
                    <button
                      className="unit"
                      key={n}
                      aria-pressed={i === part}
                      onClick={() => select(i === part ? -1 : i)}
                    >
                      <em>{i + 1}</em>
                      {n}
                      <ChevronRight />
                    </button>
                  ))}
                  {part >= 0 ? (
                    <>
                      <p>{notes[part]}</p>
                      <button className="demo" onClick={() => select(-1)}>
                        Show assembly
                      </button>
                    </>
                  ) : (
                    <button
                      className="layer"
                      aria-pressed={spread}
                      onClick={() => explode(!spread)}
                    >
                      Exploded view
                      <b />
                    </button>
                  )}
                </>
              )}
              <button
                className="layer"
                aria-pressed={wire}
                onClick={() => mesh(!wire)}
              >
                Wireframe
                <b />
              </button>
            </section>
          ) : medical ? (
            <section className="glass">
              <h3>
                <Layers />
                {sampleSeries ? "Brain MRI" : "Local series"}
              </h3>
              <div className="row">
                <button aria-label="Previous slice" onClick={() => browse(-1)}>
                  <ChevronLeft />
                </button>
                {slice + 1} of {stack.length}
                <button aria-label="Next slice" onClick={() => browse(1)}>
                  <ChevronRight />
                </button>
              </div>
              <input
                aria-label="Slice"
                type="range"
                min={0}
                max={Math.max(0, stack.length - 1)}
                value={slice}
                onChange={(e) => setSlice(+e.target.value)}
              />
              <button
                className="demo"
                onClick={() =>
                  mark(
                    marks.includes(slice)
                      ? marks.filter((v) => v !== slice)
                      : [...marks, slice],
                  )
                }
              >
                <Bookmark />
                {marks.includes(slice) ? "Unmark slice" : "Bookmark slice"}
              </button>
              <div className="marks">
                {marks.map((v) => (
                  <button key={v} onClick={() => setSlice(v)}>
                    {v + 1}
                  </button>
                ))}
              </div>
              {sampleSeries ? (
                <p className="credit">
                  <a href="https://imagej.net/ij/images/mri-stack.zip">
                    ImageJ sample
                  </a>{" "}
                  &middot; No diagnostic use
                </p>
              ) : (
                <button
                  onClick={() => {
                    setStack(images.current);
                    setSample(true);
                    mark([]);
                    setSlice(13);
                    adjust(1);
                    magnify(1);
                  }}
                >
                  Load sample MRI
                </button>
              )}
            </section>
          ) : (
            <section className="glass">
              <h3>
                <PenLine />
                Lesson board
              </h3>
              <p>
                {airPen
                  ? "With the camera on, point with just your index finger to write. Raise your middle finger too to lift the pen."
                  : "Pinch to write and release to lift the pen. Or drag with a mouse or stylus."}
              </p>
              <button
                className="unit"
                aria-pressed={airPen}
                onClick={() => {
                  if (demo) stop();
                  pen.current?.end();
                  setAirPen(!airPen);
                }}
              >
                Air pen {airPen ? "on" : "off"}
                <PenLine />
              </button>
              <button
                className="unit"
                onClick={() => board("triangle.svg", "Geometry lesson")}
              >
                Geometry sample
              </button>
              <button className="unit" onClick={() => board("", "Whiteboard")}>
                New blank board
              </button>
            </section>
          )}
          <section className="glass files">
            <label>
              <Upload />
              {engineering
                ? "Open STL"
                : medical
                  ? "Open image series"
                  : "Open image"}
              <input
                type="file"
                multiple={medical}
                accept={engineering ? ".stl" : "image/jpeg,image/png"}
                onChange={(e) => {
                  if (e.target.files?.length)
                    open([...Array.from(e.target.files)]);
                  e.target.value = "";
                }}
              />
            </label>
            {!draw && (
              <button
                disabled={medical && !stack.length}
                onClick={() =>
                  board(
                    snapshot(),
                    engineering
                      ? file || parts[part] || "Motor assembly"
                      : "Slice " + (slice + 1),
                  )
                }
              >
                <PenLine />
                Annotate view
              </button>
            )}
            <button disabled={medical && !stack.length} onClick={save}>
              <Download />
              Save PNG
            </button>
            {error && <p role="alert">{error}</p>}
          </section>
        </aside>
        <aside className="right">
          <section className="glass">
            <h3>
              <ScanLine />
              Hand tracking
            </h3>
            <div className="preview">
              <video muted playsInline ref={video} hidden={!active} />
              <canvas ref={preview} width="480" height="360" />
              <small>{active ? "Camera" : demo ? "Replay" : "Sample"}</small>
            </div>
            <div className="readout">
              <Activity />
              <div>{status || "Camera off"}</div>
              <span>{count} points</span>
            </div>
            {!active && (
              <button
                className="demo"
                onClick={() => (demo ? stop() : start(true))}
              >
                {demo ? <Square /> : <Play />}
                {demo ? "Stop demo" : "Play gesture demo"}
              </button>
            )}
          </section>
          <section className="glass guide">
            <h3>
              <Hand />
              Gestures
            </h3>
            {[Pointer, HandGrab, draw ? Hand : ZoomIn].map((Icon, i) => (
              <div className="gesture" key={i}>
                <Icon />
                {
                  (draw && airPen
                    ? ["One finger", "Two fingers", "Pinch"]
                    : [
                        "Point + tap",
                        draw ? "Pinch & drag" : "Two fingers",
                        draw ? "Open palm" : "Two palms",
                      ])[i]
                }
                <span>
                  {
                    (draw && airPen
                      ? ["Write", "Lift pen", "Select"]
                      : [
                          "Select",
                          draw ? "Draw" : labels[tool],
                          draw ? "Menu" : "Zoom",
                        ])[i]
                  }
                </span>
              </div>
            ))}
            <button onClick={() => show("Gesture guide")}>
              Gesture guide <ChevronRight />
            </button>
          </section>
        </aside>
      </div>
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
            {panel === "Commands" ? (
              <>
                <div className="rail">{nav}</div>
                <div className="rail">{rail}</div>
              </>
            ) : panel === "Gesture guide" ? (
              <>
                <p>
                  Point at a button until it lights up. Briefly raise your
                  middle finger alongside your index finger, then lower it to
                  select. To use a viewer tool, start away from buttons and move
                  both fingers together.
                </p>
                {guide.map((g) => (
                  <div className="row" key={g}>
                    {g.split("|").map((v) => (
                      <span key={v}>{v}</span>
                    ))}
                  </div>
                ))}
                <p>
                  In Teaching, enable Air pen to write with one finger and lift
                  with two. Pinching still works for selecting and dragging. You
                  can also zoom with two pinches.
                </p>
                <p>
                  <ShieldCheck /> Video stays on this device. Press Esc to stop
                  tracking.
                </p>
                {camera}
              </>
            ) : panel === "3D unavailable" ? (
              <p>
                Enable WebGL 2 and hardware acceleration to view the 3D scenes.
              </p>
            ) : (
              <>
                <p>
                  Check camera permissions and close other apps using your
                  webcam. You can also try the gesture demo.
                </p>
                <button className="camera" onClick={() => start()}>
                  Try again
                </button>
              </>
            )}
          </section>
        </div>
      )}
      <div id="cursor" ref={cursor} hidden />
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
