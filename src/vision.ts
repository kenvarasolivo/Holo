export type Point = { x: number; y: number };
const pose = [
  [0.49, 0.89],
  [0.61, 0.76],
  [0.71, 0.64],
  [0.79, 0.52],
  [0.84, 0.42],
  [0.61, 0.44],
  [0.64, 0.3],
  [0.66, 0.19],
  [0.67, 0.1],
  [0.49, 0.41],
  [0.49, 0.25],
  [0.49, 0.14],
  [0.49, 0.045],
  [0.39, 0.45],
  [0.36, 0.3],
  [0.34, 0.21],
  [0.33, 0.13],
  [0.3, 0.52],
  [0.245, 0.42],
  [0.21, 0.35],
  [0.18, 0.29],
];
const bones = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [5, 9, 10, 11, 12],
  [9, 13, 14, 15, 16],
  [13, 17, 18, 19, 20],
  [17, 0],
];
export function sample(x = 0, y = 0, pinch = false) {
  const h = pose.map(([u, v]) => ({ x: u + x, y: v + y }));
  if (pinch) {
    h[8] = { x: 0.58 + x, y: 0.4 + y };
    h[7] = { x: 0.65 + x, y: 0.34 + y };
    h[4] = { x: 0.62 + x, y: 0.42 + y };
    h[3] = { x: 0.71 + x, y: 0.5 + y };
  }
  return h;
}
export function penSample(x: number, y: number, down: boolean) {
  const hand = pose.map(([u, v]) => ({
    x: x + (u - pose[8][0]) * 0.55,
    y: y + (v - pose[8][1]) * 0.55,
  }));
  for (const i of down ? [12, 16, 20] : [16, 20]) {
    hand[i - 1].y = hand[i - 2].y + 0.05;
    hand[i].y = hand[i - 2].y + 0.11;
  }
  return hand;
}
export function skeleton(canvas: HTMLCanvasElement, hands: Point[][]) {
  const ctx = canvas.getContext("2d")!,
    w = canvas.width,
    h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  for (const hand of hands) {
    const xy = (i: number): [number, number] => [
      (1 - hand[i].x) * w,
      hand[i].y * h,
    ];
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#39deff";
    for (const chain of bones) {
      ctx.beginPath();
      chain.forEach((i) => ctx.lineTo(...xy(i)));
      ctx.stroke();
    }
    hand.forEach((_, i) => {
      ctx.beginPath();
      ctx.arc(...xy(i), i % 4 === 0 ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = i % 4 === 0 ? "white" : "#64edff";
      ctx.fill();
    });
  }
}

export function ink(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const strokes: { color: string; points: Point[] }[] = [];
  let writing = false;
  function frame(w: number, h: number) {
    const img = document.querySelector<HTMLImageElement>("#background");
    if (!img?.naturalWidth) return { x: 0, y: 0, w, h };
    const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const width = img.naturalWidth * scale,
      height = img.naturalHeight * scale;
    return { x: (w - width) / 2, y: (h - height) / 2, w: width, h: height };
  }
  // Keep history in image coordinates, but rasterize only the newest curve.
  type Stroke = (typeof strokes)[number];
  function segment(stroke: Stroke, i: number, finish = false) {
    const { points, color } = stroke;
    const f = frame(canvas.width, canvas.height);
    const xy = (a: Point, b = a): [number, number] => [
      f.x + ((a.x + b.x) * f.w) / 2,
      f.y + ((a.y + b.y) * f.h) / 2,
    ];
    const tip = points[i];
    ctx.beginPath();
    if (!i) {
      ctx.fillStyle = color;
      ctx.arc(...xy(tip), 3, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const prev = points[i - 1];
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.strokeStyle = color;
    if (finish) {
      ctx.moveTo(...xy(prev, tip));
      ctx.lineTo(...xy(tip));
    } else {
      ctx.moveTo(...xy(points[i - 2] ?? prev, prev));
      ctx.quadraticCurveTo(...xy(prev), ...xy(prev, tip));
    }
    ctx.stroke();
  }
  function end() {
    if (!writing) return;
    writing = false;
    const stroke = strokes.at(-1)!;
    if (stroke.points.length > 1)
      segment(stroke, stroke.points.length - 1, true);
  }
  function paint() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const stroke of strokes) {
      stroke.points.forEach((_, i) => segment(stroke, i));
      if (stroke.points.length > 1)
        segment(stroke, stroke.points.length - 1, true);
    }
  }
  new ResizeObserver(() => {
    end();
    canvas.width = canvas.clientWidth * 2;
    canvas.height = canvas.clientHeight * 2;
    paint();
  }).observe(canvas);
  return {
    draw(x: number, y: number, color: string) {
      const rect = canvas.getBoundingClientRect();
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom)
        return end();
      const f = frame(rect.width, rect.height);
      if (!f.w || !f.h) return;
      if (!writing) strokes.push({ color, points: [] });
      writing = true;
      const stroke = strokes.at(-1)!;
      const point = {
        x: (x - rect.left - f.x) / f.w,
        y: (y - rect.top - f.y) / f.h,
      };
      const last = stroke.points.at(-1);
      if (
        last &&
        Math.hypot((last.x - point.x) * f.w, (last.y - point.y) * f.h) < 0.6
      )
        return;
      stroke.points.push(point);
      segment(stroke, stroke.points.length - 1);
    },
    end,
    undo() {
      writing = false;
      strokes.pop();
      paint();
    },
    clear() {
      writing = false;
      strokes.length = 0;
      paint();
    },
  };
}
