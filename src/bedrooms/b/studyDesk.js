import { Float32BufferAttribute, Path, ShapeGeometry } from 'three'
import { block, box, group, mat, mesh, rod } from '../../kit.js'
import { disc, extrude, roundPlan, sheet, tau, turn } from '../../common/forms.js'
import { maple } from './finishes.js'

const top = .780, underside = .753, rug = .012
const lower = .090, middle = .420, thickness = .018

// The top has darker streaks running in from both ends. Fit tinted portions
// into the laminate itself so nothing sits above the laptop support plane.
function laminate(p, outline, halfWidth) {
  const surface = maple('x', 1), figured = surface.clone()
  figured.vertexColors = true
  for (const [end, z, length, width] of [[-1, .134, .233, .090], [1, -.157, .302, .066]]) {
    const edge = halfWidth - .0005
    const x0 = end < 0 ? -edge : edge - length, z0 = z - width / 2
    const cut = new Path()
    cut.moveTo(x0, -z0)
    cut.lineTo(x0 + length, -z0)
    cut.lineTo(x0 + length, -z0 - width)
    cut.lineTo(x0, -z0 - width)
    cut.closePath()
    outline.holes.push(cut)
    const colors = []
    const patch = sheet(p, figured, 8, 32, (u, v, i, j) => {
      const t = end < 0 ? u : 1 - u
      const bend = .0013 * Math.sin(8 * u + end) * Math.sin(Math.PI * v)
      const x = x0 + u * length, depth = z0 + (1 - v) * width + bend
      const vein = .54 + .19 * Math.sin(j * 4.3) + .27 * Math.sin(j * 1.78 + end)
      const fade = Math.max(0, 1 - t * (1.55 - .48 * vein))
      const tint = Math.sin(Math.PI * v) ** 2 * fade * vein * .56
      colors.push(1 - .52 * tint, 1 - .84 * tint, 1 - tint)
      return [x, top, depth, x, -depth]
    })
    patch.geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    patch.name = 'Mineral streaks in maple'
  }
  const face = new ShapeGeometry(outline, 6).rotateX(-Math.PI / 2)
  mesh(p, surface, face, 0, top).name = 'Maple laminate'
}

function worktop(p) {
  const bevel = .0032, x = .463, z = -.233, n = 40
  const outline = roundPlan(1.100 - 2 * bevel, .616 - 2 * bevel, .009 - bevel)
  const bore = new Path(), radius = .034 + bevel / Math.cos(Math.PI / n)
  for (let i = 0; i < n; i++) {
    const u = x + radius * Math.sin(i * tau / n), v = -z - radius * Math.cos(i * tau / n)
    if (i) bore.lineTo(u, v)
    else bore.moveTo(u, v)
  }
  bore.closePath()
  outline.holes.push(bore)
  const core = extrude(p, maple('x'), outline, 0, (top + underside) / 2, 0,
    top - underside, bevel, 6)
  core.name = 'Rounded maple worktop and edge band'
  // Keep the underside, rolled rim and bore. Replace only the upper face.
  const g = core.geometry, normal = g.attributes.normal, index = []
  for (let i = 0; i < normal.count; i += 3)
    if (normal.getY(i) < .999) index.push(i, i + 1, i + 2)
  g.clearGroups()
  g.setIndex(index)
  laminate(p, outline.clone(), .550 - bevel)
  block(p, 0, (top + underside) / 2, 0, 1.100, top - underside, .616)

  // A low, domed lip and an open 62 mm throat down to the underside.
  const black = mat('plastic', { color: 0x29292b, roughness: .42 })
  const throat = .031 / Math.cos(Math.PI / n)
  turn(p, black, x, top, z, [
    [.0337, -.027], [.0337, -.001], [.0351, 0], [.0405, 0],
    [.0408, .0008], [.0403, .0018], [.0380, .0040], [.0351, .0056],
    [.0326, .0062], [.0315, .0059], [throat, .0052], [throat, -.0266],
    [.0316, -.027], [.0337, -.027]
  ], n).name = 'Black cable grommet'
}

function panel(p, name, material, x, y, z, w, h, d, bevel) {
  box(p, material, x, y, z, w, h, d, bevel).name = name
  block(p, x, y, z, w, h, d)
}

function pedestal(p) {
  const cabinet = group(p, 'Open window-end pedestal', .395)
  const side = maple('y'), edge = maple('x', 3)
  for (const sign of [-1, 1]) {
    const x = sign * .139
    panel(cabinet, sign > 0 ? 'Outer mounting panel' : 'Knee space divider',
      side, x, .388, 0, thickness, .730, .572, .0015)
    for (const z of [-.249, .247]) {
      disc(cabinet, 'rubber', x, rug, z, .008, .007, 12, .0085).name = 'Pedestal glide'
      disc(cabinet, 'steel', x, rug + .007, z, .005, .004, 10).name = 'Glide stem'
      const at = sign * .130, y = middle - thickness - .003
      rod(cabinet, 'steel', at, y, z, at - sign * .010, y, z, .003, .003, 12)
        .name = 'Adjustable shelf pin'
    }
  }
  // A service gap above the back lets leads exit behind the pedestal.
  panel(cabinet, 'Inset back', side, 0, .361, -.267, .260, .676, .016, .0008)
  panel(cabinet, 'Recessed toe rail', edge, 0, .0475, .261, .260, .049, .018, .001)
  panel(cabinet, 'Upper rail', maple('x'), 0, .740, .264, .260, .026, .018, .001)
  for (const level of [lower, middle]) {
    const width = level === lower ? .260 : .259
    panel(cabinet, level === lower ? 'Fixed lower shelf' : 'Adjustable middle shelf',
      maple('x', 1), 0, level - thickness / 2, .0125, width, thickness, .543, .0013)
  }
}

function leg(p) {
  const frame = group(p, 'Silver door-end frame', -.5075)
  const silver = mat('aluminum', { color: 0xc5c6c6, roughness: .36, metalness: .58 })
  panel(frame, 'Top crossbar', silver, 0, .738, 0, .049, .030, .540, .002)
  for (const z of [-.2455, .2455]) {
    box(frame, silver, 0, .365, z, .049, .716, .049, .0025).name = 'Square tubular leg'
    box(frame, 'rubber', 0, .0035, z, .047, .007, .047, .0016).name = 'Floor glide'
    block(frame, 0, .3615, z, .049, .723, .049)
  }
}

export function studyDesk(p) {
  const desk = group(p, 'Maple study desk · B', 2.450, 0, .346)
  worktop(desk)
  pedestal(desk)
  leg(desk)
  return desk
}
