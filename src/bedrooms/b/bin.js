import { BufferGeometry, DoubleSide, Float32BufferAttribute } from 'three'
import { block, group, mat, mesh } from '../../kit.js'
import { sheet, slab, tau } from '../../common/forms.js'

const { sin, cos, PI } = Math
const cornerX = .037, cornerZ = .096
const heel = [.0175, .006], shoulder = [.0295, .275]

function wastebasket(p) {
  const g = group(p, 'Open charcoal wastebasket')
  // Corner radius, elevation, normal angle above horizontal. Trace the
  // recessed foot, flared wall, hollow turned lip and return to the well.
  const section = [
    [.007, .0016, -90], [.008, .0012, -124], [.009, .0002, -120],
    [.0097, 0, -90], [.012, 0, -90], [.0148, .0008, -58],
    [.0168, .003, -28], [...heel, -2.55], [...shoulder, -2.55],
    [.030, .2854, -3], [.03035, .2861, -45], [.031, .28635, -90],
    [.0317, .28605, -137], [.032, .2854, 180], [.032, .281, 180],
    [.0323, .2803, -135], [.033, .280, -90], [.0337, .2803, -45],
    [.034, .281, 0], [.034, .2866, 0], [.03355, .2883, 30],
    [.0323, .28955, 60], [.0306, .290, 90], [.029, .2896, 119],
    [.0278, .2884, 150], [.0274, .2868, 177.45], [.015, .010, 177.45],
    [.0143, .0075, 150], [.0125, .0057, 120], [.010, .005, 90]
  ]
  const positions = [], normals = [], uv = [], indices = []
  const steps = 8, count = 4 * (steps + 1)
  let v = 0
  for (let j = 0; j < section.length; j++) {
    const [r, y, degrees] = section[j], tilt = degrees * PI / 180
    if (j) v += Math.hypot(r - section[j - 1][0], y - section[j - 1][1])
    for (let i = 0; i <= count; i++) {
      const quadrant = Math.floor(i / (steps + 1))
      const a = (quadrant + i % (steps + 1) / steps) * PI / 2
      const x = quadrant % 4 < 2 ? cornerX : -cornerX
      const z = quadrant === 1 || quadrant === 2 ? -cornerZ : cornerZ
      positions.push(x + r * sin(a), y, z + r * cos(a))
      normals.push(cos(tilt) * sin(a), sin(tilt), cos(tilt) * cos(a))
      uv.push(.026 * a + 2 * (Math.ceil(quadrant / 2) * cornerZ +
        Math.floor(quadrant / 2) * cornerX), v)
      if (i < count && j) {
        const k = j * (count + 1) + i, b = k - count - 1
        indices.push(b, b + 1, k, k, b + 1, k + 1)
      }
    }
  }
  // Separate planar UVs on the underside and the interior floor.
  for (const [row, side] of [[0, -1], [section.length - 1, 1]]) {
    const center = positions.length / 3
    for (let i = -1; i < count; i++) {
      const k = 3 * (row * (count + 1) + i)
      const x = i < 0 ? 0 : positions[k], z = i < 0 ? 0 : positions[k + 2]
      positions.push(x, section[row][1], z)
      normals.push(0, side, 0)
      uv.push(x, -side * z)
      if (i >= 0) {
        const a = center + 1 + i, b = center + 1 + (i + 1) % count
        if (side > 0) indices.push(center, a, b)
        else indices.push(center, b, a)
      }
    }
  }
  const body = new BufferGeometry()
  body.setAttribute('position', new Float32BufferAttribute(positions, 3))
  body.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  body.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  body.setIndex(indices)
  mesh(g, mat('plastic', { color: 0x25252a, roughness: .34 }), body)
    .name = 'Tapered moulded shell with rolled lip'
  block(g, 0, .145, 0, .129, .290, .248)
}

function leaningPanel(p) {
  // The two bevels of the pale back meet the floor and the sloped end
  // of the basket. The dark inset faces out towards the room.
  const lean = .36, s = sin(lean), c = cos(lean)
  const half = .034, back = .006, bevel = .001
  const lift = half * c + (back - bevel) * s
  const contact = lift + (half - bevel) * c - back * s
  const wall = cornerZ + heel[0] + (shoulder[0] - heel[0]) *
    (contact - heel[1]) / (shoulder[1] - heel[1])
  const g = group(p, 'Pale panel leaning against wastebasket', -.005,
    lift, wall + (half - bevel) * s + back * c)
  g.rotation.x = PI / 2 - lean
  slab(g, mat('plastic', { color: 0xeceae3, roughness: .32 }),
    0, 0, 0, .308, 2 * back, 2 * half, .006, bevel).name = 'Rounded ivory edge'
  slab(g, mat('plastic', { color: 0x59595b, roughness: .51 }),
    0, .0135, 0, .306, .0154, .066, .005, .0013).name = 'Graphite underside'
  slab(g, mat('rubber', { color: 0x505054 }),
    0, .0215, 0, .299, .001, .059, .004, .0003).name = 'Recessed grip pad'
}

function scrap(p) {
  const g = group(p, 'Scrap of crumpled clear film', -.095, 0, .215, .64)
  const film = mat('vinyl', { color: 0xe3ebef, transparent: true, opacity: .27,
    side: DoubleSide, metalness: 0, roughness: .26, depthWrite: false })
  // Fold the sheet back on itself so overlapping layers catch the light.
  const folds = [[-.019, .003], [-.013, 0], [.005, 0], [.019, .003],
    [.024, .010], [.020, .016], [.021, .022], [.012, .026],
    [.005, .021], [-.004, .029], [-.019, .026], [-.025, .018],
    [-.018, .009], [-.007, .011], [.005, .016], [.010, .011]]
  sheet(g, film, 16, folds.length - 1, (u, v, i, j) => {
    const [z, y] = folds[j], a = tau * u
    const ridge = sin(3 * a + j * .49) + .38 * cos(7 * a - j * .8)
    const x = (u - .5) * (.066 + .003 * sin(j * 2.2)) + .001 * cos(j + a)
    return [x, y * (.76 + .26 * sin(PI * u) + .078 * ridge),
      z * (.82 + .17 * sin(PI * u)) + .0016 * ridge + .004 * cos(a)]
  }, .066, .15).name = 'Creased translucent folds'
}

export function bin(p) {
  const g = group(p, 'Wastebasket and floor items beside mirror · B', 1.307, 0, .174, -.366)
  wastebasket(g)
  leaningPanel(g)
  scrap(g)
  return g
}
