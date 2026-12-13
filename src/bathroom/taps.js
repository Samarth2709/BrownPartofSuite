import * as T from 'three'
import { box, group, mat, mesh } from '../kit.js'
import { pi, tau, sheet, turn } from '../common/forms.js'

// Estimated from the two silhouettes at 1:53.5, using the .76 m spacing.
const { sin, cos, sqrt } = Math
const bodyR = .0287, spoutR = .0118, spoutY = .104
const polish = mat('chrome')
const satin = mat('chrome', { color: 0xd6d7d7, roughness: .235, metalness: .91 })

// The last column is the surface normal's elevation in degrees. Explicit
// normals keep narrow machined edges from bending reflections on long walls.
function spun(p, material, profile, sides = 36) {
  const part = turn(p, material, 0, 0, 0, profile, sides)
  const normal = part.geometry.attributes.normal
  profile.forEach(([, , angle], j) => {
    const a = angle * pi / 180
    for (let i = 0; i <= sides; i++) {
      const t = tau * i / sides
      normal.setXYZ(j * (sides + 1) + i, sin(t) * cos(a), sin(a), cos(t) * cos(a))
    }
  })
  return part
}

function body(p) {
  spun(p, 'black', [[.0291, 0, 0], [.0291, .001, 0]])
  spun(p, satin, [
    [.029, .0008, -65], [.0298, .0013, -25], [.03, .002, 0],
    [.03, .0038, 0], [.02965, .0046, 44], [.0289, .00495, 80], [.0283, .005, 90]
  ])
  // A shallow annular joint separates the screw cap from the barrel.
  spun(p, polish, [
    [bodyR, .0047, 0], [bodyR, .1315, 0], [.02845, .132, 50],
    [.02785, .13225, 38], [.02785, .13275, -38], [.02845, .133, -50],
    [bodyR, .1335, 0], [bodyR, .1448, 0], [.0284, .1459, 30],
    [.0276, .1467, 60], [.0265, .147, 90]
  ])
  mesh(p, satin, new T.CircleGeometry(.0265, 36), 0, .147, 0).rotateX(-pi / 2)

  // Smoked sensor glass sits just proud of the cylinder beneath the outlet.
  const glass = mat('smoke', { color: 0x121419, roughness: .145, metalness: .06 })
  box(p, satin, 0, .0435, .028, .0126, .0478, .0021, .001, 1)
  box(p, glass, 0, .0435, .0286, .0109, .046, .00155, .00072, 2)
}

// A single perforated face over the dark recess in the outlet.
function screenGeometry() {
  const ring = (n, r, x = 0, y = 0, angle = 0) => Array.from({ length: n }, (_, i) => {
    const t = tau * i / n + angle
    return new T.Vector2(x + r * cos(t), y + r * sin(t))
  })
  const face = new T.Shape(ring(24, .0081))
  for (let row = -2; row <= 2; row++) {
    const half = 2 - Math.abs(row) / 2
    for (let col = -half; col <= half; col++) {
      face.holes.push(new T.Path(ring(6, .00133, col * .0029, row * .00251, pi / 6)))
    }
  }
  return new T.ShapeGeometry(face)
}

function spout(p) {
  const fillet = .0055, bend = .016, pitch = 55 * pi / 180
  const start = .114 - bend * sin(pitch)
  const endY = spoutY - bend * (1 - cos(pitch))
  const normals = []
  // First follow the curved barrel, rolling the saddle into a straight tube.
  // The last sections sweep down around the lip and tuck under the aerator.
  sheet(p, polish, 24, 14, (u, v, i, j) => {
    const x = -sin(tau * u), y = cos(tau * u)
    if (j <= 5) {
      const a = pi / 2 * j / 5
      const r = spoutR + fillet * (1 - sin(a))
      const wall = sqrt(bodyR ** 2 - (r * x) ** 2)
      const nx = x * (sin(a) + r / wall * cos(a)), ny = y * sin(a), nz = cos(a)
      const length = Math.hypot(nx, ny, nz)
      normals.push(nx / length, ny / length, nz / length)
      return [r * x, spoutY + r * y, wall + fillet * (1 - cos(a)) - (j ? 0 : .0002)]
    }
    const a = pitch * Math.min(1, (j - 6) / 5)
    const edge = Math.max(0, j - 11) * pi / 6
    const r = spoutR - .0014 * (1 - cos(edge)), d = .0014 * sin(edge)
    const cy = spoutY - bend * (1 - cos(a)) - d * sin(a)
    const cz = start + bend * sin(a) + d * cos(a)
    normals.push(x * cos(edge), y * cos(a) * cos(edge) - sin(a) * sin(edge),
      y * sin(a) * cos(edge) + cos(a) * sin(edge))
    return [x * r, cy + y * r * cos(a), cz + y * r * sin(a)]
  }, tau * spoutR, .108, true).geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))

  const outlet = group(p, 'Recessed aerator', 0, endY, .114)
  outlet.rotation.x = pi / 2 + pitch
  spun(outlet, satin, [
    [.011, .001, 45], [.0101, .0015, 80], [.00995, .0018, 0],
    [.00995, .0031, 0], [.0096, .00355, 55], [.00855, .0036, 105], [.0081, .0033, 150],
    [.0081, .0025, 180]
  ], 24)
  mesh(outlet, 'black', new T.CircleGeometry(.0081, 24), 0, .0025, 0).rotateX(-pi / 2)
  const screen = mat('chrome', { color: 0x898c8b, roughness: .48, metalness: .68 })
  mesh(outlet, screen, screenGeometry(), 0, .00285, 0).rotateX(-pi / 2)
}

function mixer(p) {
  const knob = group(p, 'Side mixer', 0, .0255, 0)
  spun(knob, satin, [
    [.009, .026, 0], [.009, .03, 0], [.0085, .0305, 65],
    [.007, .0308, 30], [.007, .037, 0], [.0063, .0377, 90]
  ], 16).rotateZ(-pi / 2)
  mesh(knob, satin, new T.CircleGeometry(.0063, 16), .0377).rotateY(pi / 2)
  // Short vertical pin carried by the radial spindle.
  const pin = group(knob, 'Mixing pin', .038)
  spun(pin, polish, [
    [.004, -.005, -90], [.0046, -.00475, -45], [.0048, -.0042, 0],
    [.0048, .0232, 0], [.0046, .02375, 45], [.004, .024, 90]
  ], 16)
  const end = new T.CircleGeometry(.004, 16)
  mesh(pin, polish, end, 0, -.005, 0).rotateX(pi / 2)
  mesh(pin, polish, end, 0, .024, 0).rotateX(-pi / 2)
}

export function buildTaps(parent) {
  const left = group(parent, 'Sensor faucet · west', 7.46, .873, -.199)
  body(left)
  spout(left)
  mixer(left)
  const right = left.clone()
  right.name = 'Sensor faucet · east'
  right.position.x = 8.22
  parent.add(right)
}
