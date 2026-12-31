import bundle from "@mediapipe/tasks-vision?url";
import type { Point } from "./vision";

export async function track(
  video: HTMLVideoElement,
  signal: AbortSignal,
  onFrame: (hands: Point[][], now: number) => void,
  fail: () => void,
) {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      width: 640,
      height: 480,
      facingMode: "user",
      frameRate: { ideal: 30 },
    },
    audio: false,
  });
  const stop = () => stream.getTracks().forEach((t) => t.stop());
  if (signal.aborted) return stop();
  signal.addEventListener("abort", stop);
  stream.getVideoTracks()[0].onended = fail;
  video.srcObject = stream;
  await video.play();
  if (signal.aborted) return;

  const worker = new Worker(new URL("detector.js", document.baseURI));
  let callback = 0;
  signal.addEventListener("abort", () => {
    video.cancelVideoFrameCallback(callback);
    worker.terminate();
  });
  // Request the next fresh camera frame only when inference has finished.
  async function capture(time: number) {
    try {
      const bitmap = await createImageBitmap(video);
      if (signal.aborted) return bitmap.close();
      worker.postMessage({ bitmap, time }, [bitmap]);
    } catch {
      fail();
    }
  }
  worker.onerror = fail;
  worker.onmessage = ({ data }) => {
    if (signal.aborted) return;
    if (data.failed) return fail();
    if (data.landmarks) onFrame(data.landmarks, data.time);
    if (!signal.aborted) callback = video.requestVideoFrameCallback(capture);
  };
  worker.postMessage({
    base: document.baseURI,
    bundle: new URL(bundle, document.baseURI).href,
  });
}
