import { ExtrudeGeometry, Shape } from 'three'
import { block, box, group, mat, mesh, rod, uv } from '../../kit.js'
import { sheet, slab } from '../../common/forms.js'
import { maple } from './finishes.js'

// Local Z = 0 is the seated drawer face. The cap overhangs the ends and
// the drawer fronts travel toward -Z from origins on their top edges.
const depth = .449, overhang = .027, height = .655
const panel = .020, pullReach = .014

// Section through a folded edge pull, drawn outward and up. The short rear
// flange screws to the inside of the panel. The lower fold catches the light.
function pullGeometry() {
  const s = new Shape()
  s.moveTo(-.022, -.019)
  s.lineTo(-.022, -.0008)
  s.quadraticCurveTo(-.022, .0018, -.0194, .0018)
  s.lineTo(-.0008, .0018)
  s.quadraticCurveTo(.0018, .0018, .0018, -.0008)
  s.lineTo(.0018, -.020)
  s.quadraticCurveTo(.0018, -.021, .0028, -.021)
  s.lineTo(.011, -.021)
  s.quadraticCurveTo(.0137, -.021, .0137, -.0237)
  s.lineTo(.0137, -.027)
  s.lineTo(.0119, -.027)
  s.lineTo(.0119, -.0237)
  s.quadraticCurveTo(.0119, -.0228, .011, -.0228)
  s.lineTo(.0026, -.0228)
  // Allow for the bevel expanding the inner faces against the board.
  s.quadraticCurveTo(.0003, -.0228, .0003, -.0202)
  s.lineTo(.0003, .0003)
  s.lineTo(-panel - .0003, .0003)
  s.lineTo(-panel - .0003, -.019)
  s.closePath()
  const g = new ExtrudeGeometry(s, {
    depth: .1014, curveSegments: 3, bevelSegments: 1,
    bevelSize: .0003, bevelThickness: .0003
  })
  return uv(g.translate(0, 0, -.0507).rotateY(Math.PI / 2))
}

// Tapered mineral streaks in the vertical end grain and upper drawer veneer.
function streak(p, x, y, z, length, width, end = false) {
  const wood = mat('maple', { color: 0xad7a4d, roughness: .48 })
  sheet(p, wood, 6, 1, (u, v) => {
    const a = (u - .5) * length
    const b = width * ((v - .5) * Math.sin(.08 + u * 3) + .16 * Math.sin(u * 7))
    return end ? [x, y + a, z - b] : [x + a, y - b, z]
  }, length, width).name = 'Maple grain fleck'
}

function drawer(p, name, top, h, opening, pull) {
  const d = group(p, name, 0, top, -opening)
  const face = box(d, maple('x'), 0, -h / 2, panel / 2, .903, h, panel, .002, 3)
  face.name = 'Maple drawer front'
  // Vary the cut of the veneer without changing the shared kit geometry.
  face.geometry = face.geometry.clone()
  const tex = face.geometry.attributes.uv
  for (let i = 0; i < tex.count; ++i) tex.setY(i, tex.getY(i) + top - h / 2)

  const satin = mat('aluminum', { color: 0xe1e0db, roughness: .245 })
  mesh(d, satin, pull).name = 'Folded aluminium finger pull'

  const inside = maple('x', 1), floor = .018 - h
  const wall = -floor - .023
  box(d, inside, 0, floor - .004, .221, .880, .008, .402, .0007, 1).name = 'Drawer bottom'
  box(d, inside, 0, floor + wall / 2, .4155, .854, wall, .013, .001, 1)
  for (const sign of [-1, 1]) {
    rod(d, 'steel', sign * .035, -.010, .0223, sign * .035, -.010, .0235, .0036, .0028, 10)
    // Run the long fibres along the depth of the tray.
    const side = box(d, inside, sign * .4335, floor + wall / 2, .221,
      .402, wall, .013, .001, 2)
    side.rotation.y = Math.PI / 2

    // Fixed C-channel surrounds the narrower moving rail on three sides.
    const rail = floor + .030
    box(p, 'steel', sign * .451, top + rail, .221, .006, .034, .390, .0006, 1)
    for (const dir of [-1, 1])
      box(p, 'steel', sign * .445, top + rail + dir * .014, .221, .006, .006, .390, .0005, 1)
    box(d, satin, sign * .4435, rail, .221, .007, .021, .390, .0009, 1)
    box(d, 'steel', sign * .4475, rail, .221, .001, .007, .365)
  }
  return d
}

export function chest(p) {
  const cabinet = group(p, 'Three-drawer maple dresser · B', 1.980, 0, 2.160)
  const upright = maple('y'), plinth = maple('x', 3)
  slab(cabinet, maple('x', 1), 0, .6455, (depth - overhang) / 2,
    .956, .019, depth + overhang, .012, .002, 5).name = 'Rounded maple dresser top'
  for (const sign of [-1, 1])
    box(cabinet, upright, sign * .464, .318, .2145, .020, .636, .463, .0018, 2)
  box(cabinet, upright, 0, .327, .440, .908, .618, .012)
  box(cabinet, plinth, 0, .026, .222, .908, .018, .424, .0012, 1)
  box(cabinet, plinth, 0, .0085, .052, .908, .017, .018, .0008, 1)
  streak(cabinet, -.4742, .534, .269, .079, .0034, true)
  streak(cabinet, -.4742, .502, .266, .022, .0013, true)
  streak(cabinet, -.4742, .242, .307, .026, .0024, true)

  // At 0:26 and on the return, the lowest front exposes its entire top
  // edge and a narrow opening. The middle pull sits in the upper shadow.
  const pull = pullGeometry(), gap = .031
  const upper = drawer(cabinet, 'Top dresser drawer', .630, .135, .016, pull)
  drawer(cabinet, 'Middle dresser drawer', .488, .220, 0, pull)
  drawer(cabinet, 'Bottom dresser drawer', .261, .220, gap, pull)
  streak(upper, .382, -.109, -.0002, .018, .0026)
  streak(upper, .365, -.108, -.0002, .009, .0012)
  streak(upper, -.308, -.084, -.0002, .026, .0013)

  const projection = gap + pullReach
  block(cabinet, 0, height / 2, (depth - projection) / 2, .956, height, depth + projection)
  return cabinet
}
