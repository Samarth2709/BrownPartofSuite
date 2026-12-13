import { Shape } from 'three'
import { box, group, mat, pipe, rod } from '../../kit.js'
import { extrude, pi, sheet, slab, turn } from '../../common/forms.js'

// Arc length s is measured from the centre of the glass. The measured chord
// and sagitta fix the curvature independently of the dimensions of the bezel.
const half = .596, sag = .199, height = .363
const radius = (half * half + sag * sag) / (2 * sag)
const edge = radius * Math.asin(half / radius)
const active = edge - .014, bottom = .008, top = bottom + 2 * active * 9 / 32
const steps = 64

function arc(s, y, depth = 0) {
  const theta = s / radius
  return [radius * Math.sin(theta), y, radius * (1 - Math.cos(theta)) - depth]
}

function panel(p, silver) {
  const glass = mat('screen', { color: 0x302339, roughness: .145, metalness: .21 })
  const mask = mat('black', { color: 0x101016, roughness: .225 })
  // The room flips Z. Keep the physical normal facing +Z and reverse U only,
  // so a desktop texture and a ray hit agree on which side is screen left.
  const display = sheet(p, glass, steps, 1, (u, v) =>
    [...arc((2 * u - 1) * active, (top - bottom) * (v - .5)), 1 - u, v])
  display.position.y = (bottom + top) / 2
  display.name = 'B panorama display'
  const normal = display.geometry.attributes.normal
  for (let i = 0; i < normal.count; i++) {
    const theta = (2 * (i % (steps + 1)) / steps - 1) * active / radius
    normal.setXYZ(i, -Math.sin(theta), 0, Math.cos(theta))
  }

  // Use common sample positions along every join, including the narrow
  // return at each end. Nothing covers the active glass when it is powered.
  const cuts = [-edge]
  for (let i = 0; i <= steps; i++) cuts.push((2 * i / steps - 1) * active)
  cuts.push(edge)
  function sweep(m, profile, xs = cuts) {
    const distance = new Float32Array(xs.length)
    return sheet(p, m, xs.length - 1, profile.length - 1, (u, v, i, j) => {
      const s = xs[i], [y, depth, swell = 0] = profile[j]
      const taper = 1 - (s / edge) ** 4
      const d = depth + swell * taper
      if (j) {
        const [py, pd, ps = 0] = profile[j - 1]
        distance[i] += Math.hypot(y - py, d - pd - ps * taper)
      }
      return [...arc(s, y, d), s, distance[i]]
    })
  }
  sweep(mask, [[.003, 0], [bottom, 0]])
  sweep(mask, [[top, 0], [height - .0007, 0]])
  for (const sign of [-1, 1]) {
    sweep(mask, [[bottom, 0], [top, 0]], sign < 0 ? [-edge, -active] : [active, edge])
  }

  // Rolled lower lip, machined top edge and a tapered, satin silver back.
  const skin = mat('plastic', { color: 0xc7c7c6, roughness: .44, metalness: .24 })
  sweep(silver, [[0, .006], [0, .0007], [.00055, 0], [.003, 0]]).name = 'Silver lower bezel'
  sweep(silver, [[height - .0007, 0], [height, .00055], [height, .006]])
  const back = [[height, .006], [height - .001, .007, .002],
    [.357, .007, .006], [.338, .007, .012], [.303, .007, .017],
    [.250, .007, .021], [.176, .007, .023], [.099, .007, .022],
    [.056, .007, .019], [.026, .007, .015], [.006, .007, .008],
    [.001, .007, .002], [0, .006]]
  sweep(skin, back).name = 'Contoured rear housing'
  for (const sign of [-1, 1]) {
    // Side returns close the section between the chamfers.
    const rows = [[0, .0007, .006], [.00055, 0, .00655], [.001, 0, .007],
      [height - .001, 0, .007], [height - .0007, 0, .0067], [height, .00055, .006]]
    sheet(p, silver, 1, rows.length - 1, (u, v, i, j) => {
      const [y, front, rear] = rows[j]
      const d = i === (sign > 0 ? 1 : 0) ? rear : front
      return [...arc(sign * edge, y, d), d, y]
    })
  }
}

// The lower, blue volume is thicker. A thinner charcoal book sits slightly
// askew on it. Wrap the boards around recessed leaves at the front binding.
function book(p, name, x, y, z, yaw, w, h, d, color) {
  const b = group(p, name, x, y, z, yaw)
  const cover = mat('paper', { color, roughness: .51 })
  const paper = mat('paper', { color: 0xeadfc8 })
  const t = .0016
  for (const level of [t / 2, h - t / 2]) {
    slab(b, cover, 0, level, 0, w, t, d, .0035, .00035, 2)
  }
  box(b, cover, 0, h / 2, d / 2 - .0014, w - .0008, h - .0005, .003, .0014, 2)
  box(b, paper, 0, h / 2, 0, w - .005, h - 2 * t, d - .0056, .0007, 1)
  for (const f of [.37, .72]) {
    box(b, mat('paper', { color: 0xcabca8 }), 0, h * f, 0, w - .0046, .00032, d - .0054)
  }
}

function pedestal(p, silver) {
  book(p, 'Navy hardcover', .021, 0, .079, .014, .363, .017, .238, 0x20214c)
  book(p, 'Charcoal notebook', .012, .017, .081, -.023, .367, .011, .238, 0x322f32)
  // The two clipped rear corners expose the dark cover beside the post.
  const foot = new Shape()
  foot.moveTo(-.159, -.196)
  foot.lineTo(.159, -.196)
  foot.quadraticCurveTo(.169, -.196, .169, -.186)
  foot.lineTo(.169, -.001)
  foot.quadraticCurveTo(.169, .007, .161, .010)
  foot.lineTo(.064, .041)
  foot.lineTo(-.064, .041)
  foot.lineTo(-.161, .010)
  foot.quadraticCurveTo(-.169, .007, -.169, -.001)
  foot.lineTo(-.169, -.186)
  foot.quadraticCurveTo(-.169, -.196, -.159, -.196)
  slab(p, 'rubber', 0, .029, .094, .316, .002, .190, .009, .0005, 3)
  extrude(p, silver, foot, 0, .032, 0, .004, .0007, 4).name = 'Brushed metal foot'

  const neck = group(p, 'Raked silver pedestal', 0, .033, -.019)
  neck.rotation.x = -.12
  slab(neck, silver, 0, .204, -.009, .109, .408, .024, .005, .001, 3)
  slab(neck, 'blackMetal', 0, .200, .007, .103, .404, .027, .013, .001, 4)
  box(neck, 'black', 0, .256, -.0214, .083, .266, .002, .0008, 1)
  // Narrow bent band on the back of the post, just above the base.
  box(neck, silver, 0, .069, -.037, .117, .016, .003, .001)
  for (const side of [-1, 1]) {
    box(neck, silver, side * .0555, .069, -.022, .004, .016, .032, .001)
  }
}

function fittings(p, silver) {
  // The shallow annular tilt joint projects from the centre of the shell.
  const pivot = group(p, 'Recessed tilt joint', 0, .181, 0)
  pivot.rotation.x = -pi / 2
  turn(pivot, 'blackMetal', 0, 0, 0, [[.081, .025], [.081, .030],
    [.079, .033], [.070, .037], [.064, .038], [.060, .036]], 40)
  turn(pivot, silver, 0, 0, 0, [[.061, .035], [.061, .037], [.058, .039], [.052, .039]], 36)
  rod(pivot, 'black', 0, .026, 0, 0, .047, 0, .055, .048, 32)
  box(pivot, 'blackMetal', 0, .048, 0, .078, .021, .062, .005)
  for (const side of [-1, 1]) {
    rod(pivot, silver, side * .038, .047, 0, side * .042, .047, 0, .014, .013, 16)
    rod(pivot, 'black', side * .042, .047, 0, side * .0425, .047, 0, .005, .005, 6)
  }
  // Short banks of cooling slots laid tangent to the curved upper return.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const s = side * (.092 + i * .008)
      const [x, y, z] = arc(s, .329, .0206 - .0133 * (s / edge) ** 4)
      const slot = box(p, 'black', x, y, z, .0036, .014, .001)
      slot.rotation.set(.141, -s / radius, 0, 'YXZ')
    }
  }
  // Low-profile control under the right half of the silver edge.
  box(p, 'black', ...arc(-.29, .0012, .008), .027, .002, .006, .0008, 1).rotation.y = .29 / radius
}

function leads(p) {
  const cord = mat('rubber', { color: 0x16161a, roughness: .55 })
  const bay = group(p, 'Rear connections', 0, .253, -.031)
  for (const side of [-1, 1]) {
    const x = side * .111
    box(bay, 'blackMetal', x, .017, .006, .067, .034, .025, .002)
    box(bay, 'black', x, -.001, 0, .023, .003, .012, .001, 1)
    box(bay, cord, x, -.011, 0, .017, .020, .010, .0016)
    rod(bay, cord, x, -.021, 0, x, -.032, 0, .004, .0026, 10)
  }
  // One lead relaxes across the metal foot. The other loops toward the
  // wall with a ferrite sleeve. Both disappear through the rear desk gap.
  pipe(p, cord, [[-.111, .222, -.031], [-.11, .173, -.028], [-.086, .116, .003],
    [-.080, .063, .026], [-.092, .041, .037], [-.102, .0366, .040],
    [-.115, .0362, .041], [-.148, .0361, .037], [-.170, .0362, .027],
    [-.197, .031, -.012], [-.205, .021, -.060],
    [-.204, 0, -.079], [-.193, -.074, -.080]], .002, 46, 7)
  pipe(p, cord, [[.111, .222, -.031], [.112, .203, -.031], [.121, .184, -.034],
    [.142, .156, -.043], [.169, .120, -.055], [.188, .086, -.064],
    [.197, .042, -.073], [.194, 0, -.078], [.171, -.085, -.082]], .00265, 36, 8)
  rod(p, cord, .1435, .154, -.0437, .1675, .122, -.0543, .006, .006, 12)
}

export function ultrawide(p) {
  const monitor = group(p, 'Curved ultrawide monitor on books', 2.436, .780, .101)
  const silver = mat('aluminum', { color: 0xdcdcd9, roughness: .32, metalness: .54 })
  pedestal(monitor, silver)
  const casing = group(monitor, 'Curved display assembly', 0, .214, 0)
  panel(casing, silver)
  fittings(casing, silver)
  leads(monitor)
  return monitor
}
