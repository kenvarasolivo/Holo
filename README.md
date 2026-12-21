# Holo

Holo is a browser-based 3D workspace with local webcam gesture tracking.

## Windows desktop control

Double-click **Holo Windows.cmd** on x64 Windows to open a separate always-on-top controller. The first build uses Node.js 22, Windows PowerShell, the .NET Framework compiler and the WebView2 Runtime. It downloads the pinned WebView2 SDK from NuGet. Run `npm run build:windows` after source changes. The built `windows/bin` folder can be copied as a unit and run via Holo.exe without Node.

Choose **Practice clicks safely** to check detection without moving or clicking the Windows cursor. The camera preview marks the thumb and index fingertips. Point until the preview says **Pointing**, touch the tips until the markers turn green, then separate them. The counter should increase once. Stop practice and choose **Start Windows control** when ready. **Ctrl + Shift + F8** stops tracking globally. Minimizing or closing the controller also stops it. If a hand disappears, a held drag is released. Camera timeout stops control.

- Point with the index finger extended, thumb apart and remaining fingers curled. Pinch thumb and index and release to click. To drag, hold the pinch for 0.4 seconds and move your hand, then release to drop.
- Raise index and middle fingers and move vertically to scroll. Pinch with both hands and spread or close them for Ctrl + wheel zoom in supported apps.
- Hold a spread palm for 0.7 seconds to open commands. Point to highlight an option in the controller, then pinch to choose. Options include app switching, Task View, showing the desktop, right-click at the last cursor position, cancel and stop.

Use ordinary desktop apps at the same privilege level. Elevated windows, UAC prompts and the lock screen are outside the intended scope. The controller does not provide text dictation or arbitrary keyboard input.

Run `node --experimental-strip-types windows/check.mjs` for gesture checks. The built executable accepts `--self-test` to test WebView2 with simulated video and native mouse and keyboard output disabled.

## Deploy

Push the changes to [kenvarasolivo/Holo](https://github.com/kenvarasolivo/Holo) first. Both hosts serve the same static build. No API keys or environment variables are needed. Open the deployed HTTPS URL directly to grant webcam access.

- **Vercel** — [Import Holo](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2Fkenvarasolivo%2FHolo), keep the repository root as the project directory and select **Deploy**. The project configuration runs `npm ci` and `npm run build` and serves `dist`.
- **GitHub Pages** — Choose **GitHub Actions** as the source in [Pages settings](https://github.com/kenvarasolivo/Holo/settings/pages). Open the [deployment workflow](https://github.com/kenvarasolivo/Holo/actions/workflows/pages.yml), select **Run workflow** and choose `main`. Repeat for each release. The default site address is https://kenvarasolivo.github.io/Holo/.

To test the production build locally, run `npm ci`, `npx playwright install chromium`, `npm run build` and `node check-deploy.mjs`. The test checks webcam startup with a simulated camera at both URL paths.

## Run locally

Double-click Holo.cmd on Windows with Node.js 22 installed. Keep the terminal open while using the Edge window. Close the terminal to stop serving the app. After editing, run npm run build to refresh the launcher build or npm run dev for live changes.

Drag anywhere on the scene to use Rotate, Move or Scale. Scroll to resize, press R to reset, or select a shape to center it. Enable camera requests video only. Use one index finger to aim, then touch thumb to index to select a highlighted button. Pinch away from buttons and drag to manipulate the object. Pinch with both hands and vary the distance between them to zoom. Hold a spread palm for about 0.65 seconds to toggle commands. Release between gestures. Escape or hiding the tab stops tracking.

The web version and Holo.cmd only control the 3D scene. Both modes process video locally. The local model is Google's [MediaPipe hand landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task). The public/wasm runtime is copied from @mediapipe/tasks-vision. Refresh it when upgrading the package.

Run npm test with the dev server running at localhost port 5173. The browser test uses a simulated camera and synthetic landmarks. Use npx playwright install chromium if the browser is missing.
