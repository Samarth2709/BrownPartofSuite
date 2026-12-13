import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three'
import { box, group, mat, mesh, rod, uv } from '../../kit.js'
import { slab } from '../../common/forms.js'
import { cloth } from './finishes.js'

const { sin, cos, PI } = Math
const floor = .0032

// Follow the moulding from the underside, over the rolled lip and down
// the inside wall. Keeping the two floors separate gives the tray its depth.
function tray(p) {
  const g = group(p, 'Frosted clear dresser tray', 0, 0, 0, .011)
  // Corner radius, height, normal inclination measured from horizontal.
  const section = [
    [.014, 0, -90], [.017, .0008, -60], [.0192, .003, -30],
    [.020, .006, -6], [.024, .043, -5], [.0237, .0439, 37],
    [.0228, .0443, 90], [.0219, .0439, 143], [.0216, .043, 174],
    [.0174, .0063, 174], [.0164, .0041, 133], [.014, floor, 90]
  ]
  const pos = [], normals = [], indices = [], n = 24
  for (const [radius, height, angle] of section) {
    const tilt = angle * PI / 180
    for (let i = 0; i < n; i++) {
      const corner = Math.floor(i / 6)
      const a = (corner + i % 6 / 5) * PI / 2
      const x = corner < 2 ? .107 : -.107
      const z = corner === 0 || corner === 3 ? .043 : -.043
      const k = pos.length / 3, next = k + (i === n - 1 ? 1 - n : 1)
      pos.push(x + radius * sin(a), height, z + radius * cos(a))
      normals.push(sin(a) * cos(tilt), sin(tilt), cos(a) * cos(tilt))
      if (k >= n) indices.push(k - n, next - n, k, k, next - n, next)
    }
  }
  const end = pos.length / 3, inner = end - n
  pos.push(0, 0, 0, 0, floor, 0)
  normals.push(0, -1, 0, 0, 1, 0)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    indices.push(end, j, i, end + 1, inner + i, inner + j)
  }
  const shell = new BufferGeometry()
  shell.setAttribute('position', new Float32BufferAttribute(pos, 3))
  shell.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  shell.setIndex(indices)
  const frost = mat('glass', { color: 0xd3d8e3, opacity: .30, roughness: .37, metalness: 0 })
  mesh(g, frost, uv(shell)).name = 'Translucent moulded walls and rounded rim'
  return g
}

function watch(p) {
  const g = group(p, 'Silver watch with dark face', -.045, floor, .027, .16)
  const steel = mat('steel', { color: 0xcac6bf, roughness: .25, metalness: .78 })
  // The bracelet doubles back underneath the case. Each pivot follows
  // the fold at the front, where the second row of links is visible.
  const fold = [[.018, .006], [.020, .0037], [.017, .0014]]
  for (let i = 1; i <= 10; ++i) fold.push([.017 - i * .005, .0014])
  fold.push([-.036, .003], [-.0364, .006], [-.034, .0082],
    [-.029, .0087], [-.024, .0084], [-.019, .0076], [-.015, .006])
  for (let i = 1; i < fold.length; i++) {
    const [z0, y0] = fold[i - 1], [z1, y1] = fold[i]
    const link = box(g, steel, 0, (y0 + y1) / 2, (z0 + z1) / 2,
      .0175, .0028, Math.hypot(y1 - y0, z1 - z0) - .00012, .00053, 1)
    link.rotation.x = -Math.atan2(y1 - y0, z1 - z0)
    if (i > 14) {
      const inset = box(g, 'chrome', 0, (y0 + y1) / 2, (z0 + z1) / 2,
        .0075, .0031, .0027, .0004, 1)
      inset.rotation.x = link.rotation.x
    }
  }
  box(g, 'steel', 0, .0014, -.008, .0125, .001, .047, .00045, 1).name = 'Folding clasp'
  for (const i of [1, 2, 12, 13, 14, 15, 16, 17, 18]) {
    const [z, y] = fold[i]
    rod(g, 'chrome', -.0089, y, z, .0089, y, z, .00074, .00074, 8)
  }
  for (const sign of [-1, 1]) {
    rod(g, steel, -.011, .006, sign * .015, .011, .006, sign * .015, .0017, .0017, 8)
  }
  slab(g, steel, 0, .0071, 0, .037, .0086, .031, .006, .0014, 3).name = 'Brushed watch case'
  slab(g, 'black', 0, .012, 0, .0355, .0018, .0295, .0052, .0005, 3)
  slab(g, 'screen', 0, .01325, 0, .033, .001, .027, .0047, .00035, 3).name = 'Blank watch crystal'
  rod(g, 'chrome', .018, .0072, .004, .020, .0072, .004, .0024, .0024, 10)
  rod(g, 'blackMetal', .02, .0072, .004, .0204, .0072, .004, .0019, .0018, 10)
}

// Alternating tilted oval links in a loose S fold. Build all the rings in
// one mesh so that the openings between them cost a single draw call.
function chain(p) {
  const g = group(p, 'Loose silver chain bracelet', .028, floor, .023)
  const path = new CatmullRomCurve3([
    [-.041, .009], [-.032, .019], [-.009, .027], [.013, .025],
    [.030, .020], [.040, .012], [.043, .004], [.040, -.004], [.032, -.011], [.013, -.017],
    [-.009, -.019], [-.027, -.01], [-.037, -.003]
  ].map(([x, z]) => new Vector3(x, 0, z)))
  const pos = [], normal = [], indices = []
  const count = 30, long = .00465, short = .00265, wire = .00075
  const across = new Vector3(), axis = new Vector3(), radial = new Vector3()
  for (let i = 0; i < count; ++i) {
    const u = i / (count - 1), center = path.getPointAt(u), along = path.getTangentAt(u)
    const tilt = (i % 2 ? 1 : -1) * PI / 4
    across.set(-along.z * cos(tilt), sin(tilt), along.x * cos(tilt))
    axis.crossVectors(along, across)
    center.y = (short + wire) * Math.SQRT1_2
    const start = pos.length / 3
    for (let j = 0; j < 8; ++j) {
      const a = j * PI / 4
      const point = center.clone().addScaledVector(along, long * cos(a)).addScaledVector(across, short * sin(a))
      radial.copy(along).multiplyScalar(short * cos(a)).addScaledVector(across, long * sin(a)).normalize()
      for (let k = 0; k < 4; ++k) {
        const b = k * PI / 2
        const n = radial.clone().multiplyScalar(cos(b)).addScaledVector(axis, sin(b))
        pos.push(point.x + wire * n.x, point.y + wire * n.y, point.z + wire * n.z)
        normal.push(n.x, n.y, n.z)
        const left = start + 4 * j, right = start + 4 * ((j + 1) % 8), next = (k + 1) % 4
        indices.push(left + k, right + k, left + next, left + next, right + k, right + next)
      }
    }
  }
  const links = new BufferGeometry()
  links.setAttribute('position', new Float32BufferAttribute(pos, 3))
  links.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  links.setIndex(indices)
  mesh(g, mat('chrome', { roughness: .24, metalness: .77 }), uv(links)).name = 'Polished oval links'
  rod(g, 'aluminum', -.041, .0024, .009, -.037, .0024, -.003, .0024, .0021, 10)
  box(g, 'chrome', -.0367, .003, .004, .002, .002, .005, .0007, 1).rotation.y = -.32
}

function sachet(p) {
  const g = group(p, 'Cream paper sachet', .058, floor, -.030, -.52)
  // Flatten the filling inside both heat seals and lift the loose corners.
  const pos = [], index = [], n = 10, m = 7, stride = n + 1, layer = stride * (m + 1)
  for (const side of [0, 1]) for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const u = 2 * i / n - 1, v = 2 * j / m - 1
    const lift = .0019 * (u * v) ** 2 + .0006 * Math.max(0, u - v)
    const bulge = Math.max(0, 1 - (u / .83) ** 4) * (1 - v ** 4)
    const y = lift + side * (.00058 + bulge * (.0048 + .00045 * sin(9 * u + v * 4)))
    const k = pos.length / 3
    pos.push(.025 * u, y, -.017 * v + .00048 * (i % 2) * v ** 5)
    if (i < n && j < m) {
      const a = k + stride
      if (side) index.push(k, k + 1, a, a, k + 1, a + 1)
      else index.push(k, a, k + 1, a, a + 1, k + 1)
    }
  }
  function seal(a, b) {
    index.push(a, b, a + layer, a + layer, b, b + layer)
  }
  for (let i = 0; i < n; i++) {
    seal(i, i + 1)
    seal(m * stride + i + 1, m * stride + i)
  }
  for (let j = 0; j < m * stride; j += stride) {
    seal(j + stride, j)
    seal(j + n, j + stride + n)
  }
  const packet = new BufferGeometry()
  packet.setAttribute('position', new Float32BufferAttribute(pos, 3))
  packet.setIndex(index)
  mesh(g, mat('paper', { color: 0xf6f3e9 }), uv(packet)).name = 'Crimped wrapper'
}

function smallCases(p) {
  const g = group(p, 'Small black case with clip', -.094, floor, .014, .055)
  const shell = mat('plastic', { color: 0x29292d, roughness: .45 })
  box(g, shell, 0, .0085, 0, .026, .017, .073, .0068, 3)
  box(g, 'aluminum', 0, .0085, -.035, .0258, .0169, .005, .0024, 2)
  box(g, 'white', 0, .0085, -.03765, .021, .012, .001, .00045, 1)
  box(g, 'blackMetal', -.015, .0085, .017, .006, .006, .012, .001, 1)
  box(g, 'blackMetal', -.019, .009, .002, .005, .013, .045, .0023, 2)
  box(g, 0x992935, -.007, .009, .036, .007, .008, .006, .0015, 1)

  const sleeve = group(p, 'Slim burgundy sleeve', -.052, floor, -.043, .073)
  const wine = mat('vinyl', { color: 0x75273c, roughness: .5 })
  slab(sleeve, 'blackMetal', 0, .003, 0, .118, .006, .018, .006, .001, 3)
  slab(sleeve, wine, -.003, .007, 0, .112, .003, .0184, .006, .001, 3)
  rod(sleeve, 'steel', .051, .004, 0, .061, .004, 0, .0034, .0027, 10)
}

function amberBox(p) {
  const g = group(p, 'Amber wood box with inclined pad', .234, 0, .021, -.031)
  const wood = mat('maple', { color: 0xac5d1c, roughness: .35 })
  const edge = mat('maple', { color: 0x87431b, roughness: .4 })
  slab(g, edge, 0, .002, 0, .100, .004, .077, .006, .001, 3)
  slab(g, wood, 0, .011, 0, .104, .015, .081, .006, .0018, 4).name = 'Lacquered amber base'

  // The side view reveals the gap beneath the cantilevered charcoal pad.
  const angle = .49, pivot = .064
  const upright = box(g, mat('oak', { color: 0x9d511b }), -.025, .041, .003,
    .021, .048, .024, .0017, 2)
  upright.geometry = upright.geometry.clone()
  const { position, normal } = upright.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) < 0) continue
    position.setY(i, position.getY(i) + (.003 + position.getZ(i)) * Math.tan(angle) - .001)
    const n = new Vector3().fromBufferAttribute(normal, i)
    n.z -= n.y * Math.tan(angle)
    n.normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  const head = group(g, 'Angled wooden cradle', .004, pivot, 0)
  head.rotation.x = -angle
  slab(head, wood, 0, .006, 0, .081, .012, .060, .005, .002, 3)
  slab(head, edge, .006, .013, 0, .062, .0028, .059, .004, .001, 3)
  box(head, cloth(0x494450, 'canvas'), .006, .018, 0, .061, .009, .061, .0044, 3).name = 'Soft charcoal pad'
}

export function valuables(p) {
  const g = group(p, 'Dresser tray and valuables · B', 2.149, .655, 2.5335)
  const bin = tray(g)
  watch(bin)
  chain(bin)
  smallCases(bin)
  sachet(bin)
  amberBox(g)
  return g
}
