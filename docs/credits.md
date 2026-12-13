# Asset notes

## What came from the suite

The private recording, stills and four plan sheets guided the layout, camera calibration, material choices and placement. The private comparison viewer contains locally extracted stills. The browser walkthrough builds its geometry and renders the views in real time. The Afterlight example guided the lighting and reflection work. All reconstruction material stays local.

## Original scene work

The shell, millwork, kitchen equipment, furnishings, textiles, courtyard and household objects were built in metres for this scene. Surface tiles come from deterministic generators in `src/materials/generate.py`, `scripts/area-rug.py` and `scripts/glazing.py`. Many objects also generate small textures, surface normals and vertex colors at construction time. Artwork, packaging, cards and screens use original designs or abstract marks to preserve the visual arrangement while removing personal details.

## People and animals

The four base meshes below were released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). A seated figure at the dining table and a black-and-white cat on the circular scratcher appear in the walkthrough. Their appearance and motion here are original interpretations. The resting figure in A and the ginger tabby in F are imagined occupants of rooms outside the filmed interiors. Both people have concealed faces. Press **L** to hide or restore all four.

| Source | Local adaptation |
| --- | --- |
| [Innerscene · Seated reading](https://www.innerscene.com/tools/library/3d-parts/seated-reading-3d-person-seated-a5ebe9b3), adapted by Innerscene from MakeHuman | Retained clothing, footwear, parts of the collar and hands. Omitted the original head and skin maps. Fitted the body to the chair and desk. Built a covered head, tinted glasses, cap, headphones, knit collar, curved notebook and grip. |
| [Mint · Woman sitting hugging knees](https://mint.gg/free-3d-models/woman-sitting-hugging-knees) | Set the figure on the bed in A. Shaped hair, cuffs, hands, pants, socks and seams around the resting pose, with the head tucked down. |
| [Mint · Tuxedo cat](https://mint.gg/free-3d-models/tuxedo-cat) | Added a skeleton, articulated paws, short fur, eyes and whiskers. The route, glances and sidesteps respond to a nearby visitor. |
| [Mint · Sleeping curled cat](https://mint.gg/free-3d-models/sleeping-curled-cat) | Added markings, fur, closed eyelids, whiskers, a curled resting pose and breathing movement in F. |

The compact mesh and texture files are already in `public/life`. The browser and lighting rebuild need no model downloads. The optional import script `scripts/occupants/prepare.py` reads the four original GLBs in `private/assets`, checks their SHA-256 digests and repacks the needed data. If an original is absent, the script tries its public download URL. Runtime rigging and animation live in `src/life`.

## Software

The browser renderer uses [Three.js](https://threejs.org/), distributed under the [MIT license](../public/three-license.txt). Vite builds the local browser bundle. Node.js and a C++20 compiler run the offline light transport code. Chrome testing and the private comparison pipeline use Playwright, FFmpeg and Python.
