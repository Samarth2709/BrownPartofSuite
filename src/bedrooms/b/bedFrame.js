import { BufferGeometry, Float32BufferAttribute, Shape } from 'three'
import { block, box, group, mat, mesh, rod } from '../../kit.js'
import { disc, extrude, pi, sheet, turn } from '../../common/forms.js'
import { maple } from './finishes.js'

// Both end assemblies face inward along their own +X. The two heights of
// the routed slot leave solid wood around the foot and the stacking socket.
const sides = [-.450, .450]
const slotBottom = .110, slotTop = .778

function upright(p, z, offset) {
  const pos = [], normals = [], uv = [], indices = []
  function vertex(x, y, z, nx, ny, nz, u, v) {
    pos.push(x, y, z)
    normals.push(nx, ny, nz)
    uv.push(u + offset, v + offset)
    return pos.length / 3 - 1
  }

  // Follow the four rounded edges, starting just past the open face.
  // Keep the same perimeter samples through the two end bevels.
  const n = 16, r = .003, halfX = .025 - r, halfZ = .030 - r
  function ring(y, radius, slope, cap = false, bore = false) {
    const start = pos.length / 3
    for (let i = 0; i < n; i++) {
      const q = Math.floor(i / 4)
      const a = bore ? i * 2 * pi / n : (q + (i % 4) / 3) * pi / 2
      const c = Math.cos(a), s = Math.sin(a)
      const x = radius * c + (bore ? 0 : q === 0 || q === 3 ? halfX : -halfX)
      const z = radius * s + (bore ? 0 : q < 2 ? halfZ : -halfZ)
      const u = r * a + 2 * (Math.ceil(q / 2) * halfX + Math.floor(q / 2) * halfZ)
      vertex(x, y, z, c * Math.cos(slope), Math.sin(slope), s * Math.cos(slope),
        cap ? x : u, cap ? -z : y)
    }
    return start
  }
  function connect(a, b, open = false) {
    for (let i = 0; i < (open ? n - 1 : n); i++) {
      const j = (i + 1) % n
      indices.push(a + i, b + i, a + j, a + j, b + i, b + j)
    }
  }
  const base = ring(.003, .0015, -pi / 2, true)
  const centre = vertex(0, .003, 0, 0, -1, 0, 0, 0)
  for (let i = 0; i < n; i++) indices.push(centre, base + i, base + (i + 1) % n)
  const low = ring(.0045, r, 0), high = ring(.9285, r, 0)
  connect(ring(.003, .0015, -pi / 3), low)
  connect(low, high, true)
  connect(high, ring(.930, .0015, pi / 3))
  connect(ring(.930, .0015, pi / 2, true), ring(.930, .006, pi / 2, true, true))

  // Four shoulders around the channel. Leave the centre physically open
  // so the cross pins and steel hook sit behind the plane of the wood.
  function rim(y0, y1, w) {
    return [[y0, -w], [y1, -w], [y1, w], [y0, w]].map(([y, z]) =>
      vertex(.025, y, z, 1, 0, 0, -z, y))
  }
  const outer = rim(.0045, .9285, halfZ), inner = rim(slotBottom, slotTop, .007)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    indices.push(outer[i], outer[j], inner[i], inner[i], outer[j], inner[j])
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  mesh(p, maple('y', 2), geo, 0, 0, z).name = 'Slotted maple post'
  disc(p, 'rubber', 0, 0, z, .021, .003, 12)
  block(p, 0, .465, z, .050, .930, .060)

  // Metal sleeve with a rolled rim and a shadowed blind end.
  turn(p, 'steel', 0, .930, z,
    [[.006, 0], [.0051, -.0002], [.0045, -.001], [.0045, -.010]], 16)
  disc(p, 'blackMetal', 0, .919, z, .0045, .001, 16)
}

function fittings(p, z) {
  const side = Math.sign(z), h = slotTop - slotBottom, y = slotBottom + h / 2
  const steel = mat('steel', { color: 0x76777a, roughness: .42 })
  box(p, 'blackMetal', .012, y, z, .002, h, .014)
  for (const sign of [-1, 1]) {
    box(p, 'blackMetal', .019, y, z + sign * .0065, .012, h, .001)
    box(p, 'blackMetal', .019, y + sign * (h / 2 - .0005), z, .012, .001, .012)
  }
  for (let i = 0; i < 9; i++) {
    const py = .137 + .076 * i
    rod(p, steel, .019, py, z - .006, .019, py, z + .006, .003, .003, 8)
  }

  // The fork in the corner plate seats on the fifth pin, at 441 mm.
  const plate = new Shape()
  plate.moveTo(.014, .402)
  for (const [x, y] of [[.015, .402], [.015, .441], [.0165, .444], [.019, .4447],
    [.0215, .444], [.023, .441], [.023, .402], [.060, .402], [.086, .433],
    [.166, .445], [.170, .449], [.170, .467], [.014, .467]]) plate.lineTo(x, y)
  plate.closePath()
  extrude(p, 'blackMetal', plate, 0, 0, z, .005, .0007, 1).rotation.x = pi / 2
  for (const x of [.051, .141]) {
    const head = z + side * .0065
    rod(p, steel, x, .457, head, x, .457, head + side * .001, .0062, .0059, 12)
    rod(p, 'blackMetal', x, .457, head + side * .001, x, .457, head + side * .004, .0046, .0041, 6)
  }
}

// Rotate X-long boards after mapping, so the grain runs between the posts.
function crosspiece(p, stock, x, y, length, h, width, radius, cut, detail = 2) {
  const board = box(p, stock, x, y, 0, length, h, width, radius, detail)
  board.rotation.y = -pi / 2
  board.geometry = board.geometry.clone()
  const uv = board.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + cut * .31, uv.getY(i) + cut * .127)
  return board
}

// The second rail has a narrow, forked mineral streak near the wall.
function streak(p) {
  for (const side of [-1, 1]) {
    for (const [centre, length, height, lift, color] of [
      [.276, .132, .009, 0, 0xab774d], [.282, .065, .005, .0007, 0x764526],
      [.341, .023, .003, .003, 0x956441]
    ]) {
      sheet(p, mat('maple', { color }), 10, 1, (u, v) => {
        const z = centre + side * (u - .5) * length
        const y = .779 + lift + .002 * Math.sin(68 * z) + (v - .5) * height * (.03 + Math.sin(pi * u) ** 2)
        return [-side * (.0107 + lift * .28), y, z, z, y]
      })
    }
  }
}

function endBoard(frame, foot) {
  const end = group(frame, foot ? 'Footboard' : 'Headboard', foot ? -1.035 : 1.035, 0, 0, foot ? 0 : pi)
  for (const z of sides) {
    upright(end, z, z * .39 + (foot ? 0 : .64))
    fittings(end, z)
  }
  const wood = maple('z', 2)
  for (let i = 0; i < 5; i++) {
    const y = .888 - .100 * i
    crosspiece(end, wood, 0, y, .840, .062, .021, .0019, i + (foot ? 0 : 5))
    block(end, 0, y, 0, .021, .062, .840)
  }
  if (foot) streak(end)
  crosspiece(end, wood, 0, .143, .840, .128, .024, .0023, foot ? 10 : 11).name = 'Low maple brace'
  block(end, 0, .143, 0, .024, .128, .840)
}

export function bedFrame(p) {
  const frame = group(p, 'Raised maple bed frame', 3.755, 0, 2.153)
  endBoard(frame, true)
  endBoard(frame, false)

  const deck = group(frame, 'Slatted mattress support')
  for (const z of sides) {
    const side = Math.sign(z)
    box(deck, 'blackMetal', 0, .4675, z + side * .0045, 2.020, .045, .004, .0008, 1)
    box(deck, 'blackMetal', 0, .470, z - side * .0175, 2.020, .004, .040, .0008, 1)
    block(deck, 0, .4675, z - side * .0155, 2.020, .045, .044)
  }
  // A wider exposed board carries the carton at the foot. All boards bear
  // on the two steel flanges, leaving the entire middle bay open below.
  const stock = maple('z', 1)
  crosspiece(deck, stock, -.950, .482, .894, .020, .120, .0013, 12).name = 'Wide foot slat'
  for (let i = 0; i < 14; i++) {
    crosspiece(deck, stock, .962 - i * 1.900 / 14, .482, .894, .020, .096, .0012, 13 + i, 1)
  }
  block(deck, 0, .482, 0, 2.020, .020, .894)
  return frame
}
