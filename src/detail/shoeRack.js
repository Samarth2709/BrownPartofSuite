import { Float32BufferAttribute } from 'three'
import { block, box, group, mat, rod } from '../kit.js'
import { sheet, turn, tau, seeded } from '../common/forms.js'
import { L } from '../layout.js'

// Looking west, the left end is south (+Z). Dimensions between tube centers.
const depth = .288, width = .804, front = depth / 2, left = width / 2
const bottom = .056, pitch = .172, top = bottom + 9 * pitch
const handle = top + .160, tube = .0066

// Each end is a single length of bent tubing. The cut ends sit inside the feet.
function endFrame(p, z, enamel) {
  const radius = .012
  const rings = [[-front, .006, 0]]
  for (const end of [-1, 1]) {
    for (let i = 0; i <= 3; i++) {
      const a = (end < 0 ? i : i + 3) * tau / 12
      rings.push([end * (front - radius) - radius * Math.cos(a),
        handle - radius + radius * Math.sin(a), a])
    }
  }
  rings.push([front, .006, Math.PI])
  let length = 0
  const path = rings.map(([x, y], i) => {
    if (i) length += Math.hypot(x - rings[i - 1][0], y - rings[i - 1][1])
    return length
  })
  sheet(p, enamel, 10, rings.length - 1, (u, v, i, j) => {
    const [x, y, a] = rings[j], r = tube * Math.sin(tau * u)
    return [x + r * Math.cos(a), y - r * Math.sin(a), z + tube * Math.cos(tau * u),
      u * tau * tube, path[j]]
  }, 1, 1, true)
  for (const x of [-front, front]) {
    rod(p, 'rubber', x, 0, z, x, .012, z, .0091, .0082, 8)
  }
}

// Uncapped rails terminate inside the molded sockets. The exposed front tube
// has a rubbed upper edge, with more of the dark finish remaining at the ends.
function rail(p, finish, x, y, z, length, r, across, random) {
  const n = random ? 10 : 7, spans = random ? 4 : 1
  const bar = sheet(p, finish, n, spans, (u, v) => [
    r * Math.cos(tau * u), r * Math.sin(tau * u), length * v
  ], tau * r, length, true)
  bar.position.set(x, y, z)
  if (across) bar.rotation.y = Math.PI / 2
  if (!random) return

  const tint = []
  for (let j = 0; j <= spans; j++) {
    const wear = j === 0 || j === spans ? .08 : .24 + random() * .55
    for (let i = 0; i <= n; i++) {
      const v = .76 + wear * (i === 1 ? 1 : i === 2 ? .56 : i % n === 0 ? .27 : 0)
      tint.push(v, v, v * .99)
    }
  }
  bar.geometry.setAttribute('color', new Float32BufferAttribute(tint, 3))
}

// Shallow wire pocket visible just under the left end of the highest tray.
function pocket(parent, enamel) {
  const p = group(parent, 'Hanging wire pocket', 0, top, left - .048)
  const edge = .120, outer = .030, inner = -.030
  const wire = (x, y, z, x1, y1, z1, r = .00125) =>
    rod(p, enamel, x, y, z, x1, y1, z1, r, r, 5)
  for (const z of [outer, inner]) {
    for (const y of [-.040, -.017]) wire(-edge, y, z, edge, y, z, .00155)
  }
  for (let i = 0; i <= 5; i++) {
    const x = edge * (2 * i / 5 - 1)
    wire(x, -.040, outer, x, -.040, inner)
    const hook = i === 0 || i === 5
    for (const z of [outer, inner]) wire(x, -.040, z, x, hook ? -.001 : -.017, z)
  }
}

export function buildShoeRack(parent) {
  const rack = group(parent, 'H206 · ten-tier shoe rack',
    L.entry.x0 + .040 + front, L.entry.y, L.entry.z1 - .042 - left)
  const enamel = mat('blackMetal', { color: 0x303033, roughness: .38 })
  const nylon = mat('plastic', { color: 0x313134, roughness: .56 })
  const pewter = mat('steel', { color: 0x777679, metalness: .43, roughness: .41, vertexColors: true })
  const random = seeded(206)
  const ends = [-left, left]
  const socket = [[.0061, -.035], [.0108, -.032], [.0104, -.002], [.0061, .001]]
  for (const z of ends) endFrame(rack, z, enamel)

  for (let i = 0; i < 10; i++) {
    const p = group(rack, 'Tray ' + (10 - i), 0, bottom + i * pitch, 0)
    const canvas = mat('cotton', {
      color: [0x525153, 0x505051, 0x555454][i % 3], roughness: .84
    })
    // A shortened tray over the tan boots. Its free corner hangs from the
    // next rail, with an uninterrupted full-width rear crossbar.
    const short = i === 3, start = short ? -.170 : -left
    const span = left - start
    box(p, canvas, 0, -.0013, (left + start) / 2, depth, .0026, span - .006, .00085, 1)
    rail(p, pewter, front, -.0074, start, span, .0072, false, random)
    rail(p, enamel, -front, -.0074, -left, width, .0072, false)
    for (const z of ends) {
      rail(p, enamel, -front, -.0068, z, depth, .0066, true)
      turn(p, nylon, front, 0, z, socket, 8)
      turn(p, nylon, -front, 0, z, socket, 6)
      rod(p, enamel, front + .010, -.019, z, front + .0116, -.019, z, .0037, .0027, 6)
    }
    if (short) {
      rail(p, enamel, -front, -.0074, start, depth, .0072, true)
      for (const x of [-front, front]) {
        rod(p, nylon, x, -.016, start, x, -.0003, start, .009, .0087, 8)
      }
      rod(p, enamel, front, -.0074, start, front, pitch - .0074, start, .0032, .0032, 7)
    }
  }
  pocket(rack, enamel)
  block(rack, 0, (handle + tube) / 2, 0, depth + .024, handle + tube, width + .022)
  return rack
}
