import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, group, mat, mesh, uv } from '../kit.js'
import { disc, extrude, pi, tau, turn } from '../common/forms.js'

const circle = (r, n, offset = 0) => Array.from({ length: n }, (_, i) =>
  new T.Vector2(r * Math.cos(tau*i/n), offset + r * Math.sin(tau*i/n)))

export function floorCap(parent) {
  const g = group(parent, 'WC · nickel floor cap', 9.2884, 0, 1.1061)
  const nickel = mat('steel', { color: 0xdad9d4, roughness: .215, metalness: .9,
    normalScale: new T.Vector2(.33, .33) })
  const worn = mat('steel', { color: 0xaaa9a4, roughness: .36, metalness: .83 })

  // The polished roll stands just proud of the flat, lightly brushed plate.
  turn(g, 'chrome', 0, 0, 0, [
    [.02365, 0], [.024, .0007], [.0239, .00165], [.0234, .00245],
    [.0227, .00282], [.0221, .00275], [.0216, .00235]
  ], 40)
  const plate = new T.Shape(circle(.0216, 40))
  plate.holes.push(new T.Path(circle(.0054, 16, .011)))
  mesh(g, nickel, new T.ShapeGeometry(plate).rotateX(-pi/2), 0, .00235, 0)

  // A countersink and two lands leave the screw slot open to the recess.
  const screw = group(g, 'Slotted fastener', 0, 0, -.011)
  turn(screw, worn, 0, 0, 0, [[.0054, .00235], [.00485, .0016]], 16)
  disc(screw, 'blackMetal', 0, .0002, 0, .00485, .0014, 16)
  const lands = [.46, .46 + pi].map(a =>
    new T.Shape().absarc(0, 0, .00456, a + .145, a + pi - .145, false))
  extrude(screw, worn, lands, 0, .002, 0, .0009, .00014, 5)

  // The darker half faces the tiled wall. Its crown sits 7.5 mm above the
  // slate, leaving 2.5 mm under the WC leaf throughout its swing.
  const half = new T.Shape().absarc(0, 0, .0193, pi + .06, tau - .06, false)
  const insert = new T.ExtrudeGeometry(half, {
    depth: .0025, bevelThickness: .0014, bevelSize: .0014, bevelSegments: 2, curveSegments: 10
  })
  const smooth = toCreasedNormals(insert.scale(1000, 1000, 1000), .85)
  mesh(g, worn, uv(smooth.scale(.001, .001, .001).rotateX(-pi/2)), 0, .0036, 0)
  box(g, 'rubber', 0, .0043, -.00085, .037, .0041, .0025, .0009)
  return g
}
