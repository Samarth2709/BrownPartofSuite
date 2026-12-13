import { ExtrudeGeometry, Shape } from 'three'
import { block, box, group, mat, mesh, rod, uv } from '../../kit.js'
import { sheet, turn } from '../../common/forms.js'
import { maple } from './finishes.js'

// Origin on the centre seam at floor level. The fronts overlay the end
// panels and the top, leaving only the hinged edges visible from the aisle.
const height = 2.010, depth = .545, width = .910
// The folded section spans +1.8 to -27 mm about the top of the board.
const drawerTop = .380 + (.027 - .0018) / 2, leafBottom = .402
const hingeLevels = [.545, 1.202, 1.856]

// One bent section for all three edge pulls. X is outward, -Y runs down
// the drawer face. On the doors the return lips face one another.
function edgePull() {
  const s = new Shape()
  s.moveTo(-.022, -.018)
  s.lineTo(-.022, -.001)
  s.quadraticCurveTo(-.022, .0018, -.0192, .0018)
  s.lineTo(-.001, .0018)
  s.quadraticCurveTo(.0018, .0018, .0018, -.001)
  s.lineTo(.0018, -.024)
  s.quadraticCurveTo(.0018, -.0255, .0033, -.0255)
  s.lineTo(.0125, -.0255)
  s.quadraticCurveTo(.0145, -.0255, .0145, -.0235)
  s.lineTo(.0145, -.020)
  s.lineTo(.016, -.020)
  s.lineTo(.016, -.024)
  s.quadraticCurveTo(.016, -.027, .013, -.027)
  s.lineTo(.003, -.027)
  s.quadraticCurveTo(.0003, -.027, .0003, -.0243)
  s.lineTo(.0003, .0003)
  s.lineTo(-.0203, .0003)
  s.lineTo(-.0203, -.018)
  s.closePath()
  const g = new ExtrudeGeometry(s, {
    depth: .1014, curveSegments: 3, bevelSegments: 1,
    bevelSize: .0003, bevelThickness: .0003
  })
  return uv(g.translate(0, 0, -.0507))
}

// The exposed knuckles wrap around both outside corners. The fasteners
// visible on the face and on the end panel pass through to the hidden plates.
function hinge(p, sign, y) {
  const h = group(p, 'Three-knuckle wardrobe hinge', 0, y, 0)
  const z = sign * .449
  turn(h, 'steel', .0067, 0, z, [
    [0, -.039], [.005, -.039], [.0066, -.0378],
    [.0066, -.015], [.0057, -.0145], [.0057, -.0138], [.0066, -.0133],
    [.0066, .0133], [.0057, .0138], [.0057, .0145], [.0066, .015],
    [.0066, .0378], [.005, .039], [0, .039]
  ], 12).name = 'Rolled steel hinge barrel'
  box(h, 'steel', -.009, 0, sign * .4538, .030, .074, .0014, .0004, 1)
  for (const dy of [-.027, .027]) {
    const inset = sign * .422
    rod(h, 'steel', 0, dy, inset, .0016, dy, inset, .0052, .0039, 10)
    rod(h, 'steel', -.054, dy, sign * .455, -.054, dy, sign * .4563, .0046, .0036, 10)
    const slot = box(h, 'blackMetal', .0017, dy, inset, .0002, .001, .005)
    slot.rotation.x = sign * (.36 + dy * 21)
  }
}

function leaf(p, sign, pull, satin) {
  const side = sign > 0 ? 'Right' : 'Left'
  const door = group(p, side + ' maple wardrobe door')
  const top = height - .001, z = sign * .2285
  const panel = box(door, maple('y'), -.010, (leafBottom + top) / 2, z,
    .020, top - leafBottom, .449, .0018, 3)
  panel.name = 'Vertical maple veneer'
  // Adjacent cuts of veneer, without changing the cached kit mesh.
  panel.geometry = panel.geometry.clone()
  const tex = panel.geometry.attributes.uv
  for (let i = 0; i < tex.count; i++) tex.setX(i, tex.getX(i) - z)
  const grip = mesh(door, satin, pull, 0, 1.207, sign * .004)
  grip.name = 'Folded aluminium door pull'
  grip.rotation.x = -sign * Math.PI / 2
  for (const y of hingeLevels) hinge(door, sign, y)
}

function drawer(p, pull, satin) {
  const d = group(p, 'Closed wardrobe drawer', 0, drawerTop, 0)
  const h = drawerTop - .042
  box(d, maple('x'), -.010, -h / 2, 0, .020, h, .906, .002, 3).name = 'Drawer front'
  mesh(d, satin, pull).name = 'Folded aluminium drawer pull'
  const inside = maple('x', 1)
  box(d, inside, -.260, -.327, 0, .480, .012, .838)
  box(d, inside, -.493, -.198, 0, .014, .246, .810)
  for (const sign of [-1, 1]) {
    box(d, inside, -.260, -.198, sign * .412, .480, .246, .014)
    box(p, 'steel', -.260, .124, sign * .427, .470, .030, .016)
  }
}

export function closet(p) {
  const cabinet = group(p, 'Two-door maple wardrobe · B', .830, 0, .505)
  const upright = maple('y'), plank = maple('x'), base = maple('x', 3)
  const satin = mat('aluminum', { color: 0xe1e0db, roughness: .245 })
  const pull = edgePull()
  // Recessed plinth, full-height ends, back, cap and drawer partition.
  box(cabinet, base, -.278, .019, 0, .534, .038, width, .0012, 2).name = 'Maple plinth'
  for (const sign of [-1, 1])
    box(cabinet, upright, -.2845, 1.014, sign * .445, .521, 1.952, .020, .0015, 2)
  box(cabinet, upright, -.539, 1.014, 0, .012, 1.952, .870)
  const cap = box(cabinet, plank, -.2845, 2, 0, width, .020, .521, .0016, 2)
  cap.name = 'Wardrobe top'
  cap.rotation.y = Math.PI / 2
  box(cabinet, plank, -.2785, .398, 0, .509, .018, .870, .001, 1)
  leaf(cabinet, -1, pull, satin)
  leaf(cabinet, 1, pull, satin)
  drawer(cabinet, pull, satin)

  // Short tapered mineral streaks near the lower hinge on the wall side.
  const grain = mat('maple', { color: 0xb17e50, roughness: .48 })
  for (const [z, y, length, w] of [[-.429, .921, .073, .005], [-.422, .941, .031, .002]]) {
    sheet(cabinet, grain, 6, 1, (u, v) => [
      .00015, y + (u - .5) * length,
      z + w * ((v - .5) * Math.sin(.1 + 2.94 * u) + .2 * Math.sin(7 * u))
    ], length, w).name = 'Maple grain fleck'
  }
  block(cabinet, -depth / 2, height / 2, 0, depth, height, width)
  return cabinet
}
