# Holo

Holo is a browser-based spatial interaction lab with local webcam hand tracking. Choose **Play gesture demo** to try the controls without camera access. The replay uses synthetic landmarks, while **Enable camera** runs MediaPipe on live video.

- **Engineering** lets you inspect an illustrative brushless motor, isolate parts, toggle wireframe or open your own STL model up to 30 MB. Imported models are treated as a single mesh.
- **Healthcare** is an educational image viewer. Browse the [ImageJ MRI stack](https://imagej.net/ij/images/mri-stack.zip) or select local PNG/JPEG teaching images sorted by filename. Drag right or up to advance, bookmark slices, adjust contrast and zoom. This prototype is for teaching with de-identified material only. It does not interpret DICOM or support diagnostic use.
- **Teaching** lets you draw over a geometry lesson, a local image, or a snapshot from either viewer. Choose **Annotate view** to replace the current board with a snapshot. Use **Save PNG** to keep your work before changing boards or refreshing.

Files and annotations stay in browser memory. The gesture demo uses simulated hand positions and never requires a webcam.

## Windows desktop control

Double-click **Holo Windows.cmd** on x64 Windows to open a separate always-on-top controller. The first build uses Node.js 22, Windows PowerShell, the .NET Framework compiler and the WebView2 Runtime. It downloads the pinned WebView2 SDK from NuGet. Run `npm run build:windows` after source changes. The built `windows/bin` folder can be copied as a unit and run via Holo.exe without Node.

Choose **Practice clicks safely** to check detection without moving or clicking the Windows cursor. Point until the preview says **Pointing**. Raise your middle finger alongside your index finger. When the preview says **Lower to click**, lower just your middle finger. The counter should increase once. Stop practice and choose **Start Windows control** when ready. **Ctrl + Shift + F8** stops tracking globally. Minimizing or closing the controller also stops it. If a hand disappears, a held drag is released. Camera timeout stops control.

- Point with your index finger, keeping your thumb apart. Touch thumb to index and release to click. To drag, hold the pinch for 0.15 seconds and move your hand, then release to drop.
- Raise index and middle fingers and move vertically to scroll. Spread two open palms apart or bring them together for Ctrl + wheel zoom in supported apps.
- Hold a spread palm for 0.7 seconds to open commands. Point to highlight an option in the controller, then raise and lower your middle finger or pinch to choose. Options include app switching, Task View, showing the desktop, right-click at the last cursor position, cancel and stop.

Use ordinary desktop apps at the same privilege level. Elevated windows, UAC prompts and the lock screen are outside the intended scope. The controller does not provide text dictation or arbitrary keyboard input.

Run `node --experimental-strip-types windows/check.mjs` for gesture checks. The built executable accepts `--self-test` to test WebView2 with simulated video and native mouse and keyboard output disabled.

## Writing in Teaching

Choose **Air pen off** to turn it on, then try **Play gesture demo** or **Enable camera**. Hold up your index and middle fingers to aim. Fold your middle finger to start writing and raise it again to lift the pen. Keep your other fingers relaxed and curled. Pinch to select highlighted controls. With Air pen off, pinch and move to draw. A brief touch makes a dot.

The browser and Windows controller run hand detection in a local worker with one frame in flight. The whiteboard stores each stroke for undo and redraws only the newest segment while writing.

## Deploy

Push the changes to [kenvarasolivo/Holo](https://github.com/kenvarasolivo/Holo) first. Both hosts serve the same static build. No API keys or environment variables are needed. Open the deployed HTTPS URL directly to grant webcam access.

- **Vercel** — [Import Holo](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2Fkenvarasolivo%2FHolo), keep the repository root as the project directory and select **Deploy**. The project configuration runs `npm ci` and `npm run build` and serves `dist`.
- **GitHub Pages** — Choose **GitHub Actions** as the source in [Pages settings](https://github.com/kenvarasolivo/Holo/settings/pages). Open the [deployment workflow](https://github.com/kenvarasolivo/Holo/actions/workflows/pages.yml), select **Run workflow** and choose `main`. Repeat for each release. The default site address is https://kenvarasolivo.github.io/Holo/.

To test the production build locally, run `npm ci`, `npx playwright install chromium`, `npm run build` and `node check-deploy.mjs`. The test checks webcam startup with a simulated camera at both URL paths.

## Run locally

Double-click Holo.cmd on Windows with Node.js 22 installed. Keep the terminal open while using the Edge window. Close the terminal to stop serving the app. After editing, run npm run build to refresh the launcher build or npm run dev for live changes.

Choose a tool, then drag. Scroll to resize or press R to reset the viewer. Enable camera requests video only. Try **Play gesture demo** to see how each viewer works.

- **Select** by pointing at a button. Raise your middle finger alongside the index finger, keep still for a moment, then lower the middle finger. Pinching also selects.
- **Engineering** uses a two-finger slide to rotate or move the model. Select Scale and slide up or down for one-handed zoom.
- **Healthcare** uses the same slide to browse slices, adjust contrast or scale the image. Slide right or up to advance.
- **Both viewers** support spreading two open hands to zoom in and bringing them together to zoom out. The original pinch and two-pinch gestures also work.
- **Commands** open when you hold one palm up for about 0.65 seconds. Lower your hand between gestures.

Escape or hiding the tab stops tracking.

The web version and Holo.cmd control only the browser workspace. Both modes process video locally. The local model is Google's [MediaPipe hand landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task). The public/wasm runtime is copied from @mediapipe/tasks-vision. Refresh it when upgrading the package.

Run npm test with the dev server running at localhost port 5173. The browser test uses a simulated camera and synthetic landmarks. Use npx playwright install chromium if the browser is missing.
