# H206 · East Campus

A full-scale model of the townhouse. Start outside the gray door, walk up through A/B to the common room, then continue past C/D and the red landing to E/F. The bedrooms and storage spaces open from the same four flights of stairs.

## Open the suite

From the project directory on the Mac, run `npm start` and open [H206 in Chrome](http://127.0.0.1:4206/). The production build includes the lighting, surface textures and resident assets. Allow a few seconds for Chrome to prepare the room. Use a desktop with hardware-accelerated WebGL 2.

Click **Explore**, then press **E** to open the door. Look toward the opening to close it from the other side. A moving door waits if you stand in its path.

| Input | Action |
| --- | --- |
| W A S D | Walk forward, left, back or right. Hold left Shift to walk slowly. |
| Mouse or arrow keys | Look around. Drag if the browser declines mouse capture. |
| E | Open or close a nearby door. The shower curtain draws back automatically as you approach. |
| Esc | Pause and release the pointer. Use **Resume** or Enter to walk again. |
| R | Return to the entrance and reset the doors. |
| L | Hide or restore both people and both cats. |
| B | Toggle diffuse bounce while keeping direct and reflected light. |
| **Views** | Choose a time in the reference walk while paused. |

A view restores the estimated phone position, roll, doors and lighting state. To walk from a shot taken over furniture, the camera settles at eye level on nearby free floor space. Use a 16∶9 window to compare landscape shots and a portrait window for the opening plaque.

## Compare with the walkthrough

Open the [local comparison viewer](private/comparisons/index.html) as a file in Chrome. **Pair** shows both images. **Wipe** lets you slide between them. **Light** compares two renders at the same exposure. The arrow keys change the time. The link to the 3D scene needs the local server running.

Start with [0∶48](http://127.0.0.1:4206/?view=48) for the lounge and kitchen, [1∶21](http://127.0.0.1:4206/?view=81) for the sill, [1∶54](http://127.0.0.1:4206/?view=114) for the vanity, [2∶40](http://127.0.0.1:4206/?view=160) for D and [3∶25](http://127.0.0.1:4206/?view=205) for the view back down. The [camera file](src/poses.json) gives the coordinates for each comparison.

The reference archive, video, stills, floor plans and comparisons belong in `private/`. Keep these materials local. The public repository contains the source, runtime assets and tools. The production server binds only to 127.0.0.1 and serves only `dist/`. No source pictures are used as projected scenery.

## Rebuild

Use Node.js 24 and npm. If setting up a fresh checkout with the included baked assets, run `npm ci`, then `npm run build` and `npm start`. If the server is already running, refresh Chrome after rebuilding.

To change geometry, finishes or lights, install the Apple command line tools for C++20 and run these commands from the project root.

```sh
npm run bake
npm run build
npm start
```

The tracer runs locally and writes the two files in `public/gi/`. A production build checks the scene against the lighting data. For an unbaked editing preview run `npm run dev` and add `?preview` to the local Vite URL. The normal walkthrough uses the baked result.

## Verify

```sh
npm test
npm run test:lighting
npm run test:residents
node src/architecture/check.mjs
node scripts/measure.mjs
```

The optional image checks use installed Google Chrome, FFmpeg and the packages in [scripts/requirements.txt](scripts/requirements.txt). With the server running, use a Python 3.12 virtual environment and run the checks separately so recording and screenshot work cannot affect frame timing.

```sh
python scripts/controls.py input-check
python scripts/walk.py timing --width 1920
python scripts/walk.py tour --width 1920 --record 18
python scripts/references.py --reserved
python scripts/capture.py proof --width 1280 --bounce
python scripts/review-pairs.py proof
node scripts/gallery.mjs proof
python scripts/check-gallery.py
```

Walk data and recordings go into `private/qa/`. Reference preparation requires the extracted local archive. The gallery command replaces the private comparison viewer with the named capture.

## Model notes

- [Geometry, scale and plan alignment](docs/layout.md)
- [Phone lens and pose calibration](docs/camera-fit.md)
- [Baked and live lighting](docs/lighting.md)
- [Resident models, licenses and original materials](docs/credits.md)
