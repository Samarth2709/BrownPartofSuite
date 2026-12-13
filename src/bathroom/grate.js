import * as T from 'three'
import { group, mat, mesh, rod, uv } from '../kit.js'
import { disc, extrude, pi, tau, turn } from '../common/forms.js'

const screwX = .0475
const circle = (x, radius, count) => Array.from({length:count}, (_, i) =>
  new T.Vector2(x + radius * Math.cos(tau*i/count), radius * Math.sin(tau*i/count)))

function strainer() {
  const face = new T.Shape(circle(0, .0558, 64))
  // Six openings measured across the floor plane at 1:58. The ends step
  // back in pairs, leaving a wide solid border around the outside slots.
  for (const side of [-1, 1]) {
    for (const [i, halfLength] of [.040, .0345, .0195].entries()) {
      const x = side * (i + .5) * .0144
      const slot = new T.Path(), r = .00355, y = halfLength - r
      slot.absarc(x, y, r, pi, 0, true)
      slot.absarc(x, -y, r, 0, -pi, true)
      slot.closePath()
      face.holes.push(slot)
    }
    face.holes.push(new T.Path(circle(side * screwX, .00392, 16)))
  }
  const plate = new T.ExtrudeGeometry(face, {
    depth:.00185, bevelThickness:.00035, bevelSize:.00038, bevelSegments:2, curveSegments:4
  })
  return uv(plate.rotateX(-pi/2))
}

function fastener(parent, side, polish) {
  const screw = group(parent, 'Slotted screw', side * screwX, 0, 0, side < 0 ? .73 : -1.12)
  // Two rounded lands leave a real screwdriver recess above the darker shank.
  disc(screw, 'blackMetal', 0, .0003, 0, .0022, .00312, 16, .00336)
  const caps = [0, pi].map(angle => {
    const half = new T.Shape()
    half.absarc(0, 0, .0032, angle + .15, angle + pi - .15, false)
    half.closePath()
    return half
  })
  extrude(screw, polish, caps, 0, .00377, 0, .00074, .00009, 4)
}

export function showerGrate(parent) {
  const g = group(parent, 'Circular floor grate', 6.533, 0, -.0885, -.288)
  const cover = mat('steel', {color:0xcdcdca, roughness:.32, metalness:.67})
  const polish = mat('chrome', {color:0xdadbd9, roughness:.215, metalness:.86})
  // The mosaic is continuous. Keep a dark recess above it, below the lip
  // that carries the removable plate.
  mesh(g, 'black', uv(new T.CircleGeometry(.057, 64)), 0, .00032, 0).rotateX(-pi/2)
  turn(g, polish, 0, 0, 0, [
    [.0618, 0], [.0617, .0011], [.0612, .00225], [.0603, .00318],
    [.0592, .00365], [.0574, .00377], [.0568, .00348],
    [.0567, .00158], [.055, .00158]
  ], 64)
  mesh(g, cover, strainer(), 0, .00185, 0)
  for (const side of [-1, 1]) fastener(g, side, polish)

  // Silicone at the wall-to-tile seam stops at the shower opening.
  const seal = mat('porcelain', {color:0xbfb6a6, roughness:.65})
  for (const x of [6.122, 6.96]) rod(parent, seal, x, .001, -.30, x, .001, x === 6.96 ? .612 : 1.458, .006, .0056, 7)
  for (const z of [-.30, 1.458]) rod(parent, seal, 6.12, .001, z, 6.96, .001, z, .0056, .0056, 8)
}
