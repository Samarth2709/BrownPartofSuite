import { Shape } from 'three'
import { box, group, mat, rod, uv } from '../kit.js'
import { disc, extrude } from '../common/forms.js'

// Section of the folded cover, drawn in (height, -depth). The lower
// shoulder rolls back farther than the upper one, exposing the spindle cap.
function housing(p, steel, cast, inset) {
  const section = new Shape()
  section.moveTo(-.0327, -.004)
  section.lineTo(.0327, -.004)
  section.lineTo(.0327, -.0387)
  section.quadraticCurveTo(.0327, -.0457, .0257, -.0457)
  section.lineTo(-.022, -.0457)
  section.quadraticCurveTo(-.026, -.0457, -.028, -.042)
  section.lineTo(-.0317, -.0355)
  section.quadraticCurveTo(-.0327, -.0335, -.0327, -.031)
  section.closePath()

  function shell(name, m, x, width, scale) {
    const part = extrude(p, m, section, x, 0, 0, width, .0008, 3)
    // Orient the brushing along the length of the cover.
    uv(part.geometry.rotateZ(Math.PI / 2).scale(1, scale, scale))
    part.name = name
  }
  box(p, inset, 0, 0, .002, .224, .060, .004, .0008, 1).name = 'Mounting plate'
  shell('Backing at cap seams', inset, 0, .227, .94)
  shell('Brushed cover', steel, 0, .222, 1)
  for (const side of [-1, 1]) shell('End cap', cast, side * .11475, .0055, .976)

  // Two flush adjustment plugs on the latch end.
  for (const y of [-.010, .010]) {
    rod(p, inset, -.117, y, .023, -.118, y, .023, .005, .0046, 10)
    rod(p, steel, -.1178, y, .023, -.1186, y, .023, .0038, .0034, 10)
    box(p, inset, -.11865, y, .023, .0004, .001, .0056).rotation.x = y * 43
  }
}

// Tapered strap with rounded eyes. Both eyes are centred on their pins.
function strap(p, m, x, z, x2, z2, y, thickness, a, b) {
  const length = Math.hypot(x2 - x, z2 - z)
  const outline = new Shape()
  outline.absarc(0, 0, a, Math.PI / 2, 1.5 * Math.PI)
  outline.absarc(length, 0, b, -Math.PI / 2, Math.PI / 2)
  outline.closePath()
  const link = extrude(p, m, outline, x, y, z, thickness, .0007, 3)
  link.rotation.y = Math.atan2(z - z2, x2 - x)
  return link
}

// Local +X is the hinge end, +Z faces into the room. The reverse views
// don't resolve a rail. Keep the folded links entirely below the head
// and on the moving leaf, including the small return at the back.
export function closer(a, h, s, kick, id) {
  const p = group(a, 'Door closer · ' + id, .25 * s, h - .064)
  p.scale.x = s
  const cast = mat('steel', {color:0x929699, metalness:.55, roughness:.43})
  const inset = mat('steel', {color:0x414549, metalness:.46, roughness:.48})
  housing(p, kick, cast, inset)

  const x = .037, z = .024, ex = -.070, ez = .048
  disc(p, inset, x, -.035, z, .013, .002, 16)
  disc(p, kick, x, -.038, z, .009, .0033, 16, .011).name = 'Spindle cap'
  disc(p, inset, x, -.0384, z, .0034, .0007, 6)
  disc(p, cast, x, .033, z, .013, .003, 16, .011)
  disc(p, inset, x, .0358, z, .008, .002, 12)
  strap(p, kick, x, z, ex, ez, .0405, .007, .011, .008).name = 'Crank'
  disc(p, cast, x, .0438, z, .0075, .0016)
  disc(p, kick, x, .0452, z, .006, .004, 6, .0055)

  disc(p, inset, ex, .036, ez, .006, .016, 12).name = 'Elbow pin'
  strap(p, cast, ex, ez, -.010, .012, .0485, .006, .008, .006).name = 'Folded return'
  disc(p, kick, ex, .0518, ez, .0058, .002, 12, .0046)
  box(p, cast, -.010, .047, .004, .023, .017, .008, .0015, 1).name = 'Return shoe'
  disc(p, kick, -.010, .044, .012, .0045, .009, 10)
}
