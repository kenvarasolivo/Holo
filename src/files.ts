// ImageJ's bundled sample stores 27 contiguous, uncompressed 8-bit planes.
// This decoder is specific to the sample, not a medical file importer.
export async function sampleStack() {
  const response = await fetch(new URL("mri-stack.tif", document.baseURI));
  const bytes = new Uint8Array(await response.arrayBuffer());
  const canvas = document.createElement("canvas");
  canvas.width = 186;
  canvas.height = 226;
  const ctx = canvas.getContext("2d")!,
    image = ctx.createImageData(186, 226);
  let offset = 768;
  return Array.from({ length: 27 }, () => {
    for (let j = 0; j < image.data.length; j += 4) {
      image.data[j] = image.data[j + 1] = image.data[j + 2] = bytes[offset++];
      image.data[j + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL();
  });
}
export function picture(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = async () => {
      const img = new Image();
      img.src = String(reader.result);
      try {
        await img.decode();
        resolve(img.src);
      } catch {
        reject();
      }
    };
    reader.readAsDataURL(file);
  });
}
export function composite(
  source: HTMLCanvasElement | HTMLImageElement,
  overlay?: HTMLCanvasElement,
) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  canvas.width = overlay?.width || source.width;
  canvas.height = overlay?.height || source.height;
  const { width: w, height: h } = canvas;
  ctx.fillStyle = "#091527";
  ctx.fillRect(0, 0, w, h);
  if (source instanceof HTMLImageElement) {
    const k = Math.min(w / source.naturalWidth, h / source.naturalHeight);
    const width = source.naturalWidth * k,
      height = source.naturalHeight * k;
    ctx.drawImage(source, (w - width) / 2, (h - height) / 2, width, height);
  } else if (source !== overlay) ctx.drawImage(source, 0, 0, w, h);
  if (overlay) ctx.drawImage(overlay, 0, 0);
  return canvas.toDataURL();
}
