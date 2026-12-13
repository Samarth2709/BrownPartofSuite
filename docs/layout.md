# H206 shared layout

Import named `L` from `src/layout.js`. All dimensions in metres to visible finished faces, Y up, X east, Z south. Rectangles use {x0,x1,z0,z1,y,h}, y is finished floor, h clear height. L.doors[id] gives center x,z, axis of span, hinge end (-1 low, +1 high) and swing direction (signed transverse axis). Letter IDs A through F. Other IDs H206, sprinkler, PL, WC, linen, storage.

## Placement and camera notes

**Common passage** At 0:48 and 1:42.75 through 1:43.75, switch centers triangulate to (5.557,1.241,1.694) and (6.163,1.258,1.699). The passage wall and vacuum/bin backing now sit at z=1.70. The kitchen casework and bath interior are unchanged. Use z=1.70 for the PL door face at 2:24. At 1:28 the narrower sliding sash and the revised camera in the second common-room capture leave the view clear.

**Upper storage** At 3:15.5 the storage door has its strike on the east jamb. Between 3:15.75 and 3:16.25 the left edge moves across the shelves. The inward swing at 39° matches the edge within 9 pixels at 960 wide and leaves the approach to E clear. Use the hinges recorded in the 3:16 pose for that instant. The north cabinet runs to x 7.27, and the low niche starts at x 8.214, with 1.081 m of clearance over its floor. See [storage](storage.md) for the registration.

**Bedroom D calibration** I fit the corners of the window, ceiling, and projecting column in the 2:39 and 2:40 frames against the orientations in the bedroom reconstruction. I held the end wall at x=14.64, assumed the corner column was .23 wide, and used the floor feature cluster as a height constraint. For the first bedroom model, the world transform is approximately [10.892, 2.782, 3.491] + .0973 × reconstructed point. Suggested 2:40 camera [11.119, 2.871, 3.520] with existing angles. Desk should end before x 14.04. See L.rooms.D.window and L.rooms.D.pier. Allow several centimetres of uncertainty in these estimates. The other five window assemblies repeat this fit, mirrored as indicated below.

## Common

The kitchen back wall is recessed to z=-.23 from x=2.25..6, supported by the UT1 inset and loop fit. The shared shell includes this adjustment.

Room x 0..6, z 0..5.42, y 0..2.47. TV wall x=6 facing west, z 2.72..5.42. Passage x 6..8.36, z 1.70..2.72 with vacuum and bin along z=1.70 near x 6.45..7.05. North wall z=0 to x 2.25, then z=-.23, sink return against x=6 z -.23..1.46, short partition at z 1.46..1.70 x 5.24..6. No doorway or header between kitchen/lounge and passage. Kitchen cabinets by contents owner. Architecture adds overhead beam running x 1.64..5.24 centered on z=1.63, underside y=2.245 for hanging lights, kitchen soffit y=2.22 over cabinets. North service ledge z 0..0.11 x 0..1.62 below y 1.06 for bins, breaker above. Chair rail at y .905. SW column x 0..0.58 z 5.08..5.42.

West opening at x=0 z 1.39..5.08. Glass x=-.218. Wood sill top y=.96, x -.235..+.045, z 1.38..5.09. Head 2.11. Place radiator cover at x>=.01. Lounge light, decorations and all furnishings by contents owner.

## Split levels

Four flights 0.99 wide, **seven rises of .20 and six exposed treads .25**. Stair enclosure z 2.72..4.47. A flat .25 approach before the first rise leaves slopes z 2.97..4.47 east and 4.22..2.72 west. Ascend south (+Z) on east x 7.37..8.36, north (-Z) on west x 6.22..7.21. Smooth walk surfaces. Full-width landings including door halls listed under L.landings.

- Entry y -2.80. Facing south +Z from outside alcove x 5.27..7.04 z -1.74..0. Start e.g. (5.99,-1.27,-1.08) facing +Z. H206 centered 5.99,.06 hinged west, swinging into suite. Entry x 4.98..8.36 z .12..1.60 with east leg x 7.37..8.36 z 1.60..2.72. Rack on west wall x 4.98 facing +X near z 1.02. Ottoman at north wall x ~6.85. Utility door sprinkler opens toward hall, at x 8.42 z .615, closet x 8.48..9.66 z .12..1.46. Stairs at east end.
- A/B y -1.40, C/D +1.40. Both south landings x 6.22..9.66 z 4.47..5.42 with east hall x 8.50..9.66 z 1.60..4.47. C/D red lamp and wall signs by architecture, runner by parent. Top of final pair of flights has a sloping half wall between flights.
- Common y 0, E/F +2.80. E/F landing x 4.98..8.36 z 1.60..2.72. Bags near x 7.65 z 2.36. E/F hallway x 4.98..6 z 2.72..3.82. Short linen closet at south end x 4.98..6 z 3.94..5.42, shelves across south wall. Storage at north x 4.98..6.70 z -.30..1.46, shelves on west wall facing +X, low niche at north end. Parent owns shelving, clutter, basketball.

## Bedrooms

A/C north, B/D south on east side x 9.78..14.64. E north, F south on west x 0..4.86. North rooms z 0..2.64, south rooms z 2.76..5.42. Clear height 2.47. Facing east into D at 2:40 bed and desk to right (+Z), wardrobe north. Into C at 2:55 bed and desk left (-Z), wardrobe south. Other rooms unseen. Doors .87 wide, x 9.72 east or 4.92 west, z 2.125 north or 3.275 south. Hinged next to middle partition and open into room. Keep first .96 m of swing clear.

Each outer window at x 14.64 east or 0 west, z .23..1.36 north or 4.06..5.19 south. Sill top floor +1.01, head +2.11, sill extends .045 into room and .235 toward exterior. Boxed column at window edge in outer corner, x 14.04..14.64 east or 0..0.60 west, z 0 to .23 north or 5.19..5.42 south. Parent owns radiators and contents.

## Bath

One filmed bath with independent WC, separate shower, double vanity. All z -.30..1.46, y 0..2.29. Vanity x 7.06..8.62 with sinks and mirrors on north z=-.30. Main PL door x 7.855 z 1.58 opens out toward passage +Z against east wall. Architecture owns towel rail on inside of PL door and grilles, ceiling lights, tile and partitions. Parent owns mirrors, wall lights over mirrors, sinks, plumbing, dispensers, curtain and accessories. Shower x 6.12..6.96, head on north wall, open pass-through x 6.96..7.06 z .61..1.39 with .065 high curb. WC x 8.72..9.66, toilet against north wall facing south, paper east, WC door x 8.67 z .995 opens into cubicle against south wall. No second washroom evident upstairs.

## Stair verification

At 3:24.75, in the 1280 × 720 extract, the seven consecutive nosing contacts at the east wall read approximately (808,424), (772,471), (735,516), (702,557), (671,600), (641,638), (612,675). The lowest tread touches the pale lower landing. Six exposed treads plus the upper lip give seven risers. At 0:22.75, 0:23, 0:24 and 0:41 I fitted front and rear tread edges with the fixed lens from camera-fit.md and .99 m assumed width. Approximate fits span .199..215 rise and .241..246 going. Rounded .20 × .25 is compatible with the landing pitch and preserves 2.80 m slab spacing. Fuzzy boundaries, lip depths and the unpublished width prevent survey accuracy. Applying the same section to all four flights is an inference.

## Plan registration

L.plans gives the transforms of the four enlarged study crops. For a point (x,z), use u=ox+scale×x, v=oz+scale×z in pixels from the top left, with no rotation. To use an original UT sheet, map back to (cropX + u/enlargement, cropY + v/enlargement). The crops start at x=665 and y=1160,1120,1100,1100 respectively and were enlarged fourfold.

| Sheet | Floor | ox | oz | px/m in crop |
| --- | --- | ---: | ---: | ---: |
| UT1 | Common | 98 | 99 | 68.7 |
| UT2 | A/B | 103 | 145 | 72.3 |
| UT3 | C/D | 92 | 122 | 72.5 |
| UT4 | E/F | 102 | 109 | 70.0 |

Fitted to stair walls and room dividers, with common origin then adjusted to the different scales. Ignore orange highlighter thickness. Official drawings are small and schematic. Do not fill the blank halves as extra floor area. UT4's stair arrows carry over from the other sheets. The 3:02..3:25 climb, two white storage doors and half wall make the upper landing north of the stairs beside the west rooms. UT1's old galley outline is superseded by the video. Entry level is absent from the sheets, inferred from 0:04..0:25.

The bedroom rectangles enclose 12.83 and 12.93 m² before the corner pier. After subtracting .60 × .23 m, their approximate net areas are 136.6 and 137.7 ft². The published 138 ft² is a scale check. No surveyed length was supplied. Wall thicknesses, slab depths, hidden closet limits and ceiling heights are estimates. The outside alcove is bounded to the part needed to approach H206. Lighting over A/B and E/F repeats similar fixtures where the source omits them.

## Geometry verification

Run `node src/architecture/check.mjs` from the project root. This invokes the actual shell builder, collision volumes and Walker. It excludes the furniture layer. The shell run passed with 45 walk surfaces, 129 blockers, 29 emitters, 2,305 meshes and 121,280 triangles. The checks cover the following.

- Finite transforms and geometry, no collapsed triangles. Every edge of each stair slab has exactly two opposite uses.
- Twelve panels clear registered shell blockers in one-degree swing increments. Every open doorway supports a crossing in each direction. Each closed panel blocks its centerline.
- All seven physical sills, heads and glass panes match the opening coordinates.
- A continuous 61-leg walk from the entrance visits six bedrooms, utility, common, shower, WC and both upper closets and returns outside, covering 152.08 m in plan. All door interactions use the Walker focus test.
- From the center of each walk surface, 384 evenly distributed directions check for shell gaps. All 17,280 rays hit a surface with the doors open and physical glass included. This sampling cannot rule out every subpixel gap.

Stair checks cover three lines across each flight in both directions. They sample 181 elevations per line, compare the smooth walk ramp against the landing levels and check every step and upper lip at mid-depth. The lower flights’ nominal minimum is 2.47 − .20 − .0012 = 2.2688 m. That includes the projecting rubber nose.

| Ascent | Minimum from tread, m | Minimum from smooth ramp, m |
| --- | ---: | ---: |
| Entry to A/B | 2.269 | 2.456 |
| A/B to common | 2.269 | 2.456 |
| Common to C/D | 3.869 | 3.870 |
| C/D to E/F | 2.469 | 2.470 |

The completed world requires a fresh lighting bake and another walkthrough with the furnishings and occupants enabled. The 16:32 plan images and first comparison renders predate the bedroom window correction, storage swing, kitchen light and passage calibration.
