# H206 finishes

Use `mat(key, overrides)` via kit. The standard contract names are supported, including hex numbers and color overrides in sRGB. `userData.bakeColor` is the intended mean reflectance as sRGB hex. Texture maps are authored in metres using local geometry UVs. Make floors contiguous in UV space across adjacent floor panels, otherwise the stagger pattern restarts at the seam. `floor` runs along U, `walnut` and `oak` along V, `maple` along U. The grain on `walnut` is reddish like the glazed bedroom doors. The `white` key is satin white melamine and `whiteMetal` is enamel. `diffuser` glows and `glass` is nearly clear. Both set material.userData.noBake. Flag the mesh too, if constructing outside kit.

| Supplemental key | Use |
| --- | --- |
| `mosaic` | Small charcoal squares in shower and niche at 1:58. Use `slate` for larger floor tiles. |
| `quartz` | Light speckled solid surface for counters and kitchen backsplash |
| `rug` | Distressed ivory and gray area rug. Tint for other rugs. |
| `terry` | Looped towels, fleece and plush |
| `wool` | Heathered, dark neutral woven fabric |
| `blackMetal`, `aluminum`, `brass` | Powder coating, bright alloy and satin warm metal |
| `smoke`, `screen` | Dark glazed appliance doors and unlit display glass |
| `foil`, `vinyl`, `paper` | Crumpled packaging, glossy bags, paper |
| `brick` | Rust brick with mortar, horizontal courses |
| `concrete` | Neutral fine aggregate |
| `cork` | Brown cork and pressed board |

The generator reads no media or external assets. Run `private/venv/bin/python src/materials/generate.py` from the project root to regenerate the surface maps. The generator needs NumPy, SciPy and Pillow with WebP. All generated textures are local.

## Texture and color conventions

Twenty sets contain 60 custom WebP maps. Each albedo uses sRGB with a decoded linear mean recorded in `src/materials/surfaces.js`. The browser divides the specified linear tint by this mean before applying the map. This keeps the spatial average close to the exact color used by the Node baker. Each normal is a losslessly encoded, tangent-space gradient calculated from a periodic height field in millimetres. Roughness is a linear multiplier on the material's upper roughness, with smoother stud centers, variable porosity, grain, weave and wear. Shader inputs use anisotropic filtering and mipmaps. The planks have ten staggered courses of 1.2192 × .1524 m boards and the tread studs are on a .04826 m grid. Filament spacing, gloss and color are visual estimates from the supplied scenes. None are instrument measurements. Color is especially uncertain under auto white balance, reflected daylight and phone exposure shifts.

## Verification

The 60 generated WebPs total 10,136,938 bytes. Independent decoding confirmed matching channel dimensions, nonconstant linear roughness in every set, positive Z on every tangent-space normal and a maximum normal length error below .006 after 8-bit quantization. The largest absolute difference between a decoded linear color mean and its registry entry was below .0000005. The surface textures contain no photographs, private scans, labels or personal data.

A Node test exercised both the untextured constructor and the browser material branch with the texture loader stubbed. It checked unique local map paths, meter repeats, color spaces and restored mean albedo. Both scene builds yielded the same common-room geometry hash and bake signature, including a second construction in each process. Actual Chrome rendering and the final bake are part of the whole-suite checks.
