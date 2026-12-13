import * as T from 'three'
import { block, box, group, mat, mesh, mirror } from '../../kit.js'

const width = .410, height = 1.5529915, inset = .021

// Each section runs from the outside of the rail towards the opening.
// Dimensions are mm in from the perimeter and mm forward of the silver.
function surround(profile, mitres = false) {
  const positions = [], uv = [], colors = [], indices = []
  const cuts = mitres ? [[-1, 0], [-1, .00065], [1, .00065], [1, 0]] : [[-1, 0], [1, 0]]
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const span = (dx ? width : height) / 2, radius = (dx ? height : width) / 2
    let v = 0
    for (let j = 1; j < profile.length; j++) {
      const [a, b] = profile[j - 1], [c, d] = profile[j]
      const next = v + Math.hypot(c - a, d - b) * .001
      for (let k = 1; k < cuts.length; k++) {
        const start = positions.length / 3
        for (const [s, z, t] of [[a, b, v], [c, d, next]]) {
          for (const [sign, gap] of [cuts[k - 1], cuts[k]]) {
            const u = sign * (span - s * .001 - gap), r = radius - s * .001
            // A fine V at the diagonal cut catches light on the painted lip.
            const joint = mitres && gap === 0 && z > .5
            const shade = joint ? .64 : 1
            positions.push(dx * u + dy * r, dy * u - dx * r, (z - (joint ? .19 : 0)) * .001)
            uv.push(u, t)
            if (mitres) colors.push(shade, shade, shade)
          }
        }
        indices.push(start, start + 1, start + 2, start + 2, start + 1, start + 3)
      }
      v = next
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  if (mitres) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function standingMirror(p) {
  const base = group(p, 'White full-length floor mirror', 1.6359)
  const frame = group(base, 'Leaning mirror and moulding', 0, .7643, .2144)
  const n = new T.Vector3(.00921, .22060, .97532).normalize()
  frame.rotation.set(-Math.asin(n.y), Math.atan2(n.x, n.z), 0, 'YXZ')

  // With the pane fixed by the reflected landmarks, the two rear chamfers
  // meet the floor and the face of the print (z = .010) respectively.
  const white = mat('white', { color: 0xf2f1ee, roughness: .36, vertexColors: true })
  mesh(frame, white, surround([
    [.7, -32.1305], [0, -31.4305], [0, 6], [.08, 6.39], [.30, 6.71],
    [.62, 6.93], [1, 7], [9.5, 7], [10.1, 6.93], [10.7, 6.7],
    [19.36, 1.68], [19.78, 1.34], [20, .9], [20, .35], [19.84, .19],
    [14, .19], [14, -31.53], [13.4, -32.1305], [.7, -32.1305]
  ], true)).name = 'Mitred satin white rails with sloping inner bevel'

  const backing = mat('cardboard', { color: 0x8a725c, roughness: .92 })
  box(frame, backing, 0, 0, -.006, width - .029, height - .029, .0056, .00045, 2)
    .name = 'Recessed fibreboard back'
  const clip = mat('blackMetal', { color: 0x494644, roughness: .48 })
  for (const side of [-1, 1]) for (const y of [-.66, -.22, .22, .66]) {
    box(frame, clip, side * .187, y, -.00915, .011, .008, .0007, .00023, 1)
      .name = 'Backing retainer'
  }

  const edge = mat('chrome', { color: 0xb2c8c2, roughness: .18, metalness: .72 })
  mesh(frame, mat('rubber', { color: 0x888984 }), surround([
    [19.7, .19], [20.12, .12], [20.29, -.04], [20.35, -.4]
  ])).name = 'Glazing seal'
  mesh(frame, edge, surround([[15, -3.2], [15, -.65], [15.25, -.4], [20.5, -.4], [21, 0]]))
    .name = 'Polished glass edge'
  const pane = mesh(frame, 'chrome', new T.PlaneGeometry(width - 2 * inset, height - 2 * inset))
  pane.name = 'Full-length silvered glass'
  mirror(pane)
  pane.userData.bedroom = 'B'

  // Keep the volume upright and include the space behind the lean.
  block(base, 0, .762, .19725, .414, 1.524, .3945)
  return base
}
