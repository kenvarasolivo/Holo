# Holo

Holo is a browser-based 3D workspace with local webcam gesture tracking.

## Deploy

Push the changes to [kenvarasolivo/Holo](https://github.com/kenvarasolivo/Holo) first. Both hosts serve the same static build. No API keys or environment variables are needed. Open the deployed HTTPS URL directly to grant webcam access.

- **Vercel** — [Import Holo](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2Fkenvarasolivo%2FHolo), keep the repository root as the project directory and select **Deploy**. The project configuration runs `npm ci` and `npm run build` and serves `dist`.
- **GitHub Pages** — Choose **GitHub Actions** as the source in [Pages settings](https://github.com/kenvarasolivo/Holo/settings/pages). Open the [deployment workflow](https://github.com/kenvarasolivo/Holo/actions/workflows/pages.yml), select **Run workflow** and choose `main`. Repeat for each release. The default site address is https://kenvarasolivo.github.io/Holo/.

To test the production build locally, run `npm ci`, `npx playwright install chromium`, `npm run build` and `node check-deploy.mjs`. The test checks webcam startup with a simulated camera at both URL paths.

## Run locally

Double-click Holo.cmd on Windows with Node.js 22 installed. Keep the terminal open while using the Edge window. Close the terminal to stop serving the app. After editing, run npm run build to refresh the launcher build or npm run dev for live changes.

Drag anywhere on the scene to use Rotate, Move or Scale. Scroll to resize, press R to reset, or select a shape to center it. Enable camera requests video only. Use one index finger to aim, then touch thumb to index to select a highlighted button. Pinch away from buttons and drag to manipulate the object. Pinch with both hands and vary the distance between them to zoom. Hold a spread palm for about 0.65 seconds to toggle commands. Release between gestures. Escape or hiding the tab stops tracking.

The app only controls its own scene. No Windows input injection, accounts, remote inference or video storage. The local model is Google's [MediaPipe hand landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task). The public/wasm runtime is copied from @mediapipe/tasks-vision. Refresh it when upgrading the package.

Run npm test with the dev server running at localhost port 5173. The browser test uses a simulated camera and synthetic landmarks. Use npx playwright install chromium if the browser is missing.
