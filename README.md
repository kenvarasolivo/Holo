# Holo

Double-click Holo.cmd on Windows with Node.js 22 installed. Keep the terminal open while using the Edge window. Close the terminal to stop serving the app. After editing, run npm run build to refresh the launcher build or npm run dev for live changes.

Drag anywhere on the scene to use Rotate, Move or Scale. Scroll to resize, press R to reset, or select a shape to center it. Enable camera requests video only. Use one index finger to aim, then touch thumb to index to select a highlighted button. Pinch away from buttons and drag to manipulate the object. Pinch with both hands and vary the distance between them to zoom. Hold a spread palm for about 0.65 seconds to toggle commands. Release between gestures. Escape or hiding the tab stops tracking.

The app only controls its own scene. No Windows input injection, accounts, remote inference or video storage. The local model is Google's [MediaPipe hand landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task). The public/wasm runtime is copied from @mediapipe/tasks-vision. Refresh it when upgrading the package.

Run npm test with the dev server running at localhost port 5173. The browser test uses a simulated camera and synthetic landmarks. Use npx playwright install chromium if the browser is missing.
