// MediaPipe loads its WASM runtime via importScripts, requiring a classic worker.
let detector;
self.onmessage = async ({ data }) => {
  const { base, bundle, bitmap, time } = data;
  try {
    if (base) {
      const { FilesetResolver, HandLandmarker } = await import(bundle);
      detector = await HandLandmarker.createFromOptions(
        await FilesetResolver.forVisionTasks(new URL("wasm", base).href),
        {
          baseOptions: { modelAssetPath: new URL("hand.task", base).href },
          runningMode: "VIDEO",
          numHands: 2,
        },
      );
      self.postMessage({ ready: true });
    } else {
      const { landmarks } = detector.detectForVideo(bitmap, time);
      self.postMessage({ landmarks, time });
    }
  } catch (error) {
    console.error(error);
    self.postMessage({ failed: true });
  } finally {
    bitmap?.close();
  }
};
