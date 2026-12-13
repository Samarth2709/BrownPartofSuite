import { BufferGeometry, Float32BufferAttribute } from 'three'
import { block, box, group, mat, mesh, pipe, rod } from '../../kit.js'
import { disc, pi, sheet, tau, turn } from '../../common/forms.js'
import { cloth } from './finishes.js'

const { sin, cos } = Math

// The back arches above the cushion. Each section gives the centre height,
// half span, rearward sweep, wrap at the sides and drop at the ends.
const sections = [
  [.543, .196, .192, .039, .055],
  [.554, .205, .190, .041, .049],
  [.581, .205, .186, .044, .024],
  [.612, .200, .186, .045, .009],
  [.643, .193, .188, .045, .001],
  [.651, .192, .189, .045, 0],
  [.682, .190, .195, .046, 0],
  [.713, .190, .203, .046, 0],
  [.744, .191, .213, .046, 0],
  [.775, .193, .225, .046, 0],
  [.806, .195, .239, .045, 0],
  [.837, .197, .254, .044, 0],
  [.868, .199, .271, .043, 0],
  [.884, .200, .281, .043, 0],
  [.894, .196, .287, .042, 0],
  [.898, .187, .290, .039, 0]
]

function back(p, nylon) {
  const xyz = [], uv = [], index = []
  const last = sections.length - 1
  function vertex(x, y, z, u = x, v = y) {
    xyz.push(x, y, z)
    uv.push(u, v)
    return xyz.length / 3 - 1
  }
  function point(i, j, side) {
    const [y, w, z, wrap, drop] = sections[j]
    const u = i / 13
    const lip = side === 0 ? .0025 : 0
    return vertex((w + lip) * u, y - drop * u * u + (j === 0 ? -lip : j === last ? lip : 0),
      z - wrap * u * u + side * .0036)
  }
  const grid = side => sections.map((_, j) =>
    Array.from({length: 27}, (_, i) => point(i - 13, j, side)))
  const rear = grid(1), front = grid(-1)
  const quad = (a, b, c, d) => index.push(a, b, d, b, c, d)

  // A staggered punch spans two half-pitch cells. The cylindrical wall has
  // its own vertices to keep the rim sharp and the surrounding face smooth.
  function punch(i, j, face, side) {
    const a = face[j], b = face[j + 1]
    const ring = [], bore = []
    for (let k = 0; k < 8; k++) {
      const angle = (k - 3) * pi / 4
      const u = .5 + .17 * cos(angle), v = .5 + .16 * sin(angle)
      const blend = (row, axis) => (1 - u) * xyz[3 * row[i] + axis] + u * xyz[3 * row[i + 2] + axis]
      const pos = [0, 1, 2].map(axis => (1 - v) * blend(a, axis) + v * blend(b, axis))
      ring.push(vertex(...pos))
      bore.push(vertex(...pos, k * .0039, side * .0036))
    }
    const tri = (l, m, n) => side === 1 ? index.push(l, m, n) : index.push(l, n, m)
    const corners = [a[i], a[i + 2], b[i + 2], b[i]]
    for (let k = 0; k < 4; k++) {
      const l = corners[k], r = corners[(k + 1) % 4]
      const m = ring[k * 2 + 1]
      if (k % 2) tri(l, r, m)
      else {
        const mid = k ? b[i + 1] : a[i + 1]
        tri(l, mid, m)
        tri(mid, r, m)
      }
      tri(l, m, ring[k * 2])
      tri(m, r, ring[(k * 2 + 2) % 8])
    }
    return bore
  }
  for (let j = 0; j < last; j++) {
    for (let i = 0; i < 26; i++) {
      const column = i - 12
      const vent = j >= 5 && j < 12 && Math.abs(column) <= 11 &&
        (column + j) % 2 !== 0 && column !== 0
      if (vent) {
        const a = punch(i, j, rear, 1), b = punch(i, j, front, -1)
        for (let k = 0; k < 8; k++) {
          const next = (k + 1) % 8
          quad(a[k], a[next], b[next], b[k])
        }
        i++
      } else {
        quad(rear[j][i], rear[j][i + 1], rear[j + 1][i + 1], rear[j + 1][i])
        quad(front[j][i + 1], front[j][i], front[j + 1][i], front[j + 1][i + 1])
      }
    }
  }
  const edge = []
  for (let i = 0; i < 26; i++) edge.push([i, 0])
  for (let j = 0; j < last; j++) edge.push([26, j])
  for (let i = 26; i > 0; i--) edge.push([i, last])
  for (let j = last; j > 0; j--) edge.push([0, j])
  const rim = edge.map(([i, j]) => point(i - 13, j, 0))
  edge.forEach(([i, j], k) => {
    const n = (k + 1) % edge.length, [x, y] = edge[n]
    quad(front[j][i], front[y][x], rim[n], rim[k])
    quad(rim[k], rim[n], rear[y][x], rear[j][i])
  })
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  mesh(p, nylon, geo).name = 'Bowed perforated back'
}

function supports(p, nylon) {
  const silver = mat('aluminum', { color: 0xc5c6c6, roughness: .36, metalness: .58 })
  for (const side of [-1, 1]) {
    const arm = group(p, 'Tubular back support')
    const path = [[.056, .355, .052], [.108, .358, .104], [.167, .381, .178],
      [.187, .391, .193], [.201, .404, .196], [.208, .422, .192],
      [.209, .447, .179], [.207, .494, .152], [.207, .536, .142]]
    pipe(arm, silver, path.map(([x, y, z]) => [x * side, y, z]), .0105, 24, 10)
    const x = .206 * side
    const socket = turn(arm, nylon, x, 0, .148, [
      [.009, .484], [.017, .484], [.020, .488], [.022, .502],
      [.021, .628], [.019, .642], [.015, .647], [.001, .647]
    ], 16)
    socket.scale.z = 1.26
    disc(arm, 'blackMetal', x, .647, .148, .013, .002, 14, .011)
    disc(arm, 'steel', x, .649, .148, .006, .001, 12)
    disc(arm, 'black', x, .650, .148, .0032, .0004, 6)
  }
}

function cushion(p, nylon) {
  // Fitted pan, tucked seam, rolled front edge and slightly raised bolsters.
  function wrap(m, profile, n) {
    const skin = sheet(p, m, n, profile.length - 1, (u, v, i, j) => {
      const [r, y, tuck = 0] = profile[j]
      const a = sin(tau * u), b = cos(tau * u)
      const k = r * (a ** 4 + b ** 4) ** -.25
      const s = k * a, t = k * b
      const x = .228 * s * (1 - .045 * t), z = .211 * t - .027
      const lift = .011 * s * s + .003 * t * t - .010 * Math.max(0, -t) ** 4
      return [x, y + lift, z, x + a * tuck, -z - b * tuck]
    }, 1, 1, true)
    const g = skin.geometry, ids = [...g.index.array]
    const top = m !== nylon, start = top ? g.attributes.position.count - n - 1 : 0
    for (let i = 1; i < n - 1; i++) {
      if (top) ids.push(start, start + i, start + i + 1)
      else ids.push(start, start + i + 1, start + i)
    }
    g.setIndex(ids)
    return skin
  }
  wrap(nylon, [[.08, .366], [.61, .366], [.89, .375], [.966, .392],
    [.978, .400], [.975, .406], [.93, .410]], 32).name = 'Contoured seat pan'
  const fabric = cloth(0x30343a, 'knit')
  wrap(fabric, [[.85, .394, .090], [.971, .403, .073], [.994, .410, .060],
    [.998, .415, .055], [.994, .417, .053], [1, .420, .050], [1, .431, .039],
    [.987, .443, .025], [.96, .453, .016], [.90, .461, .006],
    [.77, .465], [.56, .466], [.30, .466], [.06, .466]], 48).name = 'Charcoal seat cushion'

  // Small pale rub in the weave on the corner tucked under the desk.
  for (let j = -1; j <= 1; j++) {
    sheet(p, cloth(j ? 0x484c50 : 0x777779, 'knit'), 8, 1, (u, v) => {
      const t = (u - .5) * (j ? .014 : .019)
      const x = -.13 + t, z = -.143 - .29 * t + .00165 * j - (v - .5) * .0014 * sin(.2 + 2.8 * u)
      return [x, .4694 - .062 * t, z, x, -z]
    })
  }
}

function base(p, nylon) {
  const g = group(p, 'Five-spoke swivel base')
  turn(g, nylon, 0, 0, 0, [
    [.001, .043], [.043, .043], [.050, .051], [.048, .109], [.044, .117],
    [.036, .118], [.034, .123], [.034, .231], [.031, .236], [.027, .237],
    [.027, .282], [.023, .286], [.014, .286]
  ], 20)
  disc(g, 'steel', 0, .284, 0, .017, .057)
  box(g, 'blackMetal', 0, .348, .011, .157, .047, .209, .013)
  rod(g, 'blackMetal', .072, .34, -.030, .145, .322, -.055, .0055, .0055, 8)
  box(g, nylon, .162, .319, -.062, .052, .015, .032, .006, 1).rotation.z = -.16

  const profile = [[.002, -.020], [.018, -.020], [.023, -.019], [.026, -.016],
    [.026, -.006], [.024, -.004], [.008, -.004]]
  const wheels = [...profile, ...profile.slice().reverse().map(([r, x]) => [r, -x])]
  let stem, tires
  for (let i = 0; i < 5; i++) {
    const spoke = group(g, 'Tapered spoke', 0, 0, 0, pi - i * tau / 5)
    if (stem) spoke.add(stem.clone())
    else {
      stem = box(spoke, nylon, 0, .084, .161, .049, .042, .270, .013, 3)
      stem.geometry = stem.geometry.clone()
      const attr = stem.geometry.attributes.position
      for (let k = 0; k < attr.count; k++) {
        const t = attr.getZ(k) / .270
        attr.setX(k, attr.getX(k) * (1 - .27 * t))
        attr.setY(k, attr.getY(k) * (1 - .24 * t) - .019 * t)
      }
      stem.geometry.computeVertexNormals()
    }
    disc(spoke, nylon, 0, .053, .280, .018, .031, 12)
    // One trailing fork is past the bound edge of the rug on the bare floor.
    const drop = i === 3 ? -.012 : 0
    const fork = group(spoke, 'Twin caster', 0, drop, .280, [.24, -.18, .58, -.24, .12][i])
    disc(fork, 'blackMetal', 0, .039, 0, .009, .021 - drop, 10)
    box(fork, nylon, 0, .037, .012, .007, .034, .040, .002, 1)
    if (tires) fork.add(tires.clone())
    else {
      tires = turn(fork, 'rubber', 0, .026, .027, wheels, 16)
      tires.rotation.z = -pi / 2
    }
    rod(fork, nylon, -.021, .026, .027, .021, .026, .027, .007, .007, 10)
  }
}

export function seat(p) {
  // Local -Z faces the window. The top corners and four visible casters
  // locate the swivel axis in the desk, mirror and reverse views.
  const chair = group(p, 'Desk chair B', 2.250, .012, .808, -1.25)
  const nylon = mat('plastic', { color: 0x25252a, roughness: .48 })
  base(chair, nylon)
  cushion(chair, nylon)
  supports(chair, nylon)
  back(chair, nylon)
  block(chair, 0, .453, .027, .464, .900, .540)
  return chair
}
