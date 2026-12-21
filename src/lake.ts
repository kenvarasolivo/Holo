// Render a static panorama once, independent of the WebGL frame rate.
export function lake(canvas: HTMLCanvasElement) {
  const w = (canvas.width = 2200),
    h = (canvas.height = 1320),
    ctx = canvas.getContext("2d")!;
  let seed = 3187;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const noise = Float32Array.from({ length: 65536 }, () => rand() - 0.5);
  function n(x: number) {
    const i = Math.floor(x);
    return noise[i & 65535] * (1 - x + i) + noise[(i + 1) & 65535] * (x - i);
  }
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  ["#475e93", "#899bca", "#d6bfd5", "#ffcead"].forEach((c, i) =>
    sky.addColorStop(i / 3, c),
  );
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(1510, 745, 0, 1510, 745, 850);
  glow.addColorStop(0, "#fff6c8");
  glow.addColorStop(0.4, "#ffb99770");
  glow.addColorStop(1, "#ffaf9600");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  const line = 807;
  const colors = [
    "#d39da5",
    "#b1849d",
    "#937b9c",
    "#716994",
    "#565888",
    "#3f4975",
    "#2a365c",
    "#202b4d",
  ];
  colors.forEach((c, j) => {
    const base = line + j * 6;
    const g = ctx.createLinearGradient(0, base - 250, 0, base);
    g.addColorStop(0, c);
    g.addColorStop(1, j < 5 ? c + "88" : c);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let i = 0; i < w; i++) {
      let x = i / w,
        d = Math.abs(x - 0.62 + j * 0.012) * 2;
      let height = 140 - j * 37 + d * (125 + j * 13);
      for (let k = 0; k < 11; k++)
        height += n(1000 * j + 420 * k + x * 4 * 2 ** k) * 195 * 0.56 ** k;
      ctx.lineTo(i, base - Math.max(0, height) * (j > 4 ? 1.12 : 1));
    }
    ctx.lineTo(w, base);
    ctx.fill();
  });
  const data = ctx.getImageData(0, 0, w, h),
    a = data.data;
  for (let y = 0; y < h; y++) {
    const v = (y - line) / (h - line),
      wave = rand() - 0.5;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (v >= 0) {
        const dy = (wave + n(x / (12 + v * 80) + y * 39)) * v * 72;
        const sy = Math.min(line - 1, Math.floor(line - v * 610 + dy));
        const ii = 4 * (sy * w + x);
        for (let k = 0; k < 3; k++)
          a[i + k] = a[ii + k] * (0.85 - 0.56 * v) + [6, 11, 26][k] + dy * 0.19;
      }
      const grain = (rand() - 0.5) * 5;
      for (let k = 0; k < 3; k++) a[i + k] += grain;
    }
  }
  ctx.putImageData(data, 0, 0);
}
