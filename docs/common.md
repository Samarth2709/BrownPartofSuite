# H206 common area

## Working geometry

The local builder is `buildCommon(parent, settings = commonFit)` in `src/common/index.js`. Dimensions are in metres. The default anchors cover the shell, both counter runs, island, dining group, lounge and window wall. Positions are local to the northwest corner of the common room. Positive X points east toward the hall. Positive Z points toward the long sofa. The whole group is placed at `L.living.y`.

| Walkthrough | Modeled features |
| --- | --- |
| 0:48–0:53 | Island with cabinet reveals, toe recess, end panels and duplex outlets. View past the jacket and laptop toward the window. Blue and green bins, waste sack, wheeled speaker, pet bowls and fountain. |
| 0:53–1:00 | Three seats, corner and two seats with sewn crowns and maple writing arms. Folded throw, orange graphic cushion, compressed fleece floor cushion, distressed rug and drum lamp. Round upholstered TV console, mount, vents, controller grips, remote, wired hub, wire coils, game console, power strip, bags and a circular pet toy. |
| 1:05–1:14 | Brushed top-freezer refrigerator and supplies, electric range, towel, skillet, microwave, open shelves, pins, spices, pots and dishes. Coffee station, blender, cords, recessed sink with drain and fittings, dishes and sponge, wood cutting board, rice cooker, dish towel and small wastebasket. |
| 1:15–1:21 | Filter pitcher, paper roll, can, produce sack, blue tub, phone and foil tray. Table for six, bent chair backs, apron, jacket, laptop, floor bag and hanging lights. |
| 1:21–1:38 | Slotted radiator cover, red and dark garments, storage case, fabric, standing iron, pumpkin, striped card, desktop printer with filament reel, spare reel and evergreen wreath. Sill edges and spaces between objects left open. |
| 1:38–1:43 | Reverse view over the island, green slides, sectional back, artwork, exposed side of the TV, supply cords and pet track. |

The harbour print, packaging and laptop display are original abstractions. The printed cushion keeps the dark ground and orange motif without a face. Contents behind closed cabinetry are unspecified. The renderer supplies reflections via the tagged TV plane, four low-intensity fairy light samples and a separate lamp source. Residents, exterior, architectural fixtures and window construction belong to the other modules.

## Evidence and uncertainty

I reviewed all chronological walkthrough and demo sheets, the two creator notes, original stills and local detail sequences. Manual ray intersections and multi-view triangulation used the local camera fits from `scripts/calibrate.py` and `scripts/align.py`. The common-room loop was checked against views at 0:48, 0:49.5, 0:52.75–1:00, 1:05.5–1:21 and 1:30.5–1:43.5, using a focal length near 593 px at 1280 × 720. The window opening and assumed 30-inch range width and 36-inch counter height constrain the scale. The fitted north kitchen recess agrees with the shell at z = −.23. Corners and window edges disagree by several centimetres across solutions. Furniture proportions, precise finishes and small items in occluded areas remain estimates.

The first matched captures showed a dark couch, pronounced rug crosshatching, an overly round beanbag and a packet entering the next cupboard. The revised version lightens the navy weave, softens wood and fabric contrast, uses irregular worn dye on the rug, reshapes the folds, rotates and compresses the floor cushion, corrects inverted normals on the sofa cushions and keeps the red packet 15 mm clear of the divider. The controller shells are white with a separate dark center.

## Placement guide

- Occupied **north end chair** seat center (1.35, .458, 2.50), facing +Z, yaw −.008 radians. The curved back sits south-facing around z 2.26, top .843. Put hips slightly toward z 2.46. Knee clearance under apron is .638.
- Table center (1.37, .76, 3.611), width .90 along X, length 1.93 along Z, yaw .05. Long edge nearest person at z 2.65. Laptop centered (1.426, .761, 2.905), hinge near z 3.01, keyboard at y .774, display front toward −Z at yaw π+.11. Water bottle at x 1.23 z 3.12. Wheeled speaker at (.65,0,2.205). Chair to person's left on east side carries a navy jacket.
- Cat track with ball center (5.61, .045, 3.044), radius .2. Scratch mat top y .045. Pet bowls (.277,0,1.655), (.563,0,4.632), fountain (.295,0,1.148). Little bag on floor at (2.186,0,2.513).

The green slides are on the camera operator's feet at 0:51 and beside the island in reverse. The parent integration uses `setSlides(scene, visible)` from `src/common/index.js`. Keep the group visible through lighting setup so its materials receive probe lighting. Hiding the pair on entry and revealing it on the return preserves the two filmed states. The group is excluded from the bake.

## Verification

The revised common group contains 1,823 meshes and 127,160 triangles before batching. There are 26 collision volumes, five light samples and one reflection plane. All vertex attributes are finite, every mesh has UVs and normals, and all indices reference valid vertices. Repeated Node builds and the material loader test gave identical geometry. Rebuild the suite lighting after geometry changes.

A 25 mm grid search on the shared shell with common furniture found routes from the passage to the lounge, window, dining aisle and kitchen. The actual Walker moved out and back on each of 14 routes. Ten camera locations from 0:48 to 1:43 were within 15 mm of a walkable sample. Four phone positions lean over objects. The closest sample offsets were 30 mm near the kitchen bin at 1:13.5, 303 mm at the sill at 1:28, 657 mm over the table and chair at 1:33, and 105 mm at the island at 1:43. Keep the free comparison camera for those positions. These tests cover the common room and shell only. Whole-suite production captures and the complete route are separate integration checks.

The second comparison showed the revised couch without diagonal shading marks, clearer foliage and white controllers, the red packet inside its own shelf and the two states of the green slides. One glass appeared suspended over the worktop. Its corrected position projects next to the pitcher in both the entry and reverse views. A separate broad check of connected bounding boxes identified small clearances under chair feet, bins and other loose objects. After correcting those and adding clips for the light string, every furniture mesh belongs to a group connected to the shell within 1.2 mm in this check. Bounding boxes can overlap where the detailed surfaces remain separate.

**16:45 ET handoff** Common furnishings and materials are ready for the next suite bake. The isolated common-room signature is `c2fff7c5` with the current lighting code. The seating positions above are unchanged. All changes are local.
