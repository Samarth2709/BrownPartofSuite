import { BufferGeometry, Float32BufferAttribute } from 'three'
import { ball, group, mat, mesh, pipe, rod, uv } from '../kit.js'
import { tau, turn } from '../common/forms.js'

// Closed rings with a single vertex at each pole. The moulded surfaces
// share normals all the way around, including across the webbed toes.
function mould(p, m, sides, rings, point) {
  const positions = [], indices = []
  const last = 1 + sides * (rings.length - 2)
  positions.push(...point(rings[0], 0))
  for (let j = 1; j < rings.length - 1; j++) {
    for (let i = 0; i < sides; i++) {
      positions.push(...point(rings[j], i))
      const a = 1 + (j - 1) * sides + i
      const b = i + 1 === sides ? a + 1 - sides : a + 1
      if (j === 1) indices.push(0, b, a)
      if (j === rings.length - 2) indices.push(a, b, last)
      else indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  }
  positions.push(...point(rings.at(-1), 0))
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  return mesh(p, m, uv(g))
}

// Nose to rump. Each section sets depth, half-width, underside, crown and
// the extra lift of the narrow crest or tail. The belly settles flat.
const body = [
  [-.080, 0, .034, .034],
  [-.079, .0075, .024, .044],
  [-.076, .015, .014, .054],
  [-.071, .0215, .006, .062],
  [-.065, .0265, .002, .067, .001],
  [-.059, .029, 0, .069, .005],
  [-.055, .0298, 0, .069, .0075],
  [-.051, .030, 0, .068, .0055],
  [-.046, .0305, 0, .067, .0015],
  [-.041, .032, 0, .068],
  [-.035, .036, 0, .073],
  [-.027, .0425, 0, .081],
  [-.018, .0485, 0, .088],
  [-.008, .053, 0, .094],
  [.002, .055, 0, .097],
  [.011, .0555, 0, .098],
  [.019, .0545, 0, .097, .002],
  [.026, .0525, 0, .094, .008],
  [.032, .0495, 0, .090, .017],
  [.037, .046, .0004, .086, .029],
  [.041, .0425, .0016, .082, .039],
  [.044, .039, .003, .079, .045],
  [.047, .0355, .0055, .075, .047],
  [.050, .031, .009, .071, .044],
  [.053, .0255, .014, .066, .033],
  [.0555, .020, .020, .061, .017],
  [.057, .015, .025, .056, .005],
  [.058, .010, .030, .051],
  [.0588, .005, .0355, .0465],
  [.059, 0, .041, .041]
]

function shell(p, milk) {
  const sides = 36
  mould(p, milk, sides, body, ([z, r, base, top, tuft = 0], i) => {
    const a = tau * i / sides
    const x = r * Math.sin(a), h = -Math.cos(a)
    const mid = base + .414 * (top - base)
    const y = h < 0
      ? base + (mid - base) * Math.max(0, 1 + h / .88) ** 2
      : mid + (top - mid) * h + tuft * h ** 7
    return [x, y, z]
  }).name = 'Frosted silicone · folded tail'
}

function face(p, yellow) {
  // Head turned slightly toward the mug. The near eye follows the cheek.
  const black = mat(0x201e1a, { roughness: .22 })
  for (const [x,z] of [[.003,-.0794], [.0275,-.0605]]) {
    ball(p, black, x, .038, z, .0022, .0023, .0022, 10).name = 'Bead eye'
  }
  const bill = group(p, 'Bill', .0185, .026, -.071, -.694)
  bill.rotation.order = 'YXZ'
  bill.rotation.x = -.13
  ball(bill, yellow, 0, .0008, -.004, .0125, .0047, .010, 14)
  ball(bill, mat(0xf1ad1a, { roughness: .49 }), 0, -.0029, -.003,
    .0115, .0034, .0095, 12)
  // Small printed cross just below the lifted tail, facing the aisle.
  for (const s of [-1, 1]) {
    rod(p, 0x514c49, -.0026*s, .050, .0581, .0026*s, .0555, .0575, .00055, .00055, 6)
  }
}

// Centre toe, shallow notch, outer toe and the narrowing heel, mirrored
// around the ankle. The little valleys continue across the tops of the feet.
const outline = [
  [0,.0185], [.003,.018], [.006,.0159], [.0077,.0152], [.010,.0154],
  [.013,.0161], [.0155,.0156], [.017,.0135], [.0171,.010], [.015,.005],
  [.009,-.0055], [.0065,-.011], [.005,-.014], [.0028,-.0159], [0,-.0165]
]

function foot(p, yellow, side, lift) {
  const pad = group(p, 'Webbed foot', side * .027, -.031 + lift, .080, side * .13)
  pad.rotation.order = 'YXZ'
  pad.rotation.x = .86 + side * .065
  pad.rotation.z = side * .09
  const sole = [[0,-.004], [.65,-.0039], [.90,-.0034], [.98,-.0024],
    [1,-.0005], [.98,.0014], [.91,.0026], [.67,.0038], [.32,.0048], [0,.005]]
  const sides = 2 * (outline.length - 1)
  mould(pad, yellow, sides, sole, ([r,y], i) => {
    const j = Math.min(i, sides-i), [x,z] = outline[j]
    const groove = y > 0 ? .0009 * Math.max(0, 1 - Math.abs(j-3)/2) * r : 0
    return [(i === j ? x : -x) * r, y - groove, z * r]
  }).name = 'Scalloped paddle'
}

function leg(p, milk, yellow, s) {
  // Each socket follows the local normal where the legs bend over the lip.
  const lift = s > 0 ? .006 : 0
  const x = s * .024, y = .016 + lift, z = s > 0 ? .0526 : .0514
  const socket = group(p, 'Leg socket', x, y, z, s * .40)
  socket.rotation.order = 'YXZ'
  socket.rotation.x = s > 0 ? 1.71 : 1.84
  turn(socket, milk, 0, 0, 0, [
    [.0067,-.004], [.0067,0], [.006,.0012], [.0048,.0016], [.0039,.0013], [.0036,0]
  ], 12)
  ball(socket, yellow, 0, .0015, 0, .00435, .0048, .00435, 10)
  pipe(p, yellow, [
    [x, y, z], [s*.026, y-.0015, z+.005], [s*.0267, y-.006, .063],
    [s*.0268, y-.011, .067], [s*.0264, y-.020, .0705],
    [s*.026, y-.026, .072], [s*.026, y-.039, .074]
  ], .00315, 14, 8).name = 'Flexible leg'
  ball(p, yellow, s*.026, -.022 + lift, .073, .005, .0055, .005, 10)
  foot(p, yellow, s, lift)
}

export function duck(parent, id) {
  if (id !== 'D') return
  const p = group(parent, 'Sleeping duck nightlight · D', .301, .655, 1.400, .11)
  const milk = mat('plastic', { color: 0xf5f5ef, roughness: .61 })
  const yellow = mat('plastic', { color: 0xffcf0f, roughness: .46 })
  shell(p, milk)
  face(p, yellow)
  for (const s of [-1, 1]) leg(p, milk, yellow, s)
  return p
}
