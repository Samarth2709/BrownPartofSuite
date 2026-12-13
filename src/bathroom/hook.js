import * as T from 'three'
import { box, group, mat, mesh } from '../kit.js'
import { pi } from '../common/forms.js'

const { sin, cos, hypot } = Math

// The side view in the mirror shows one strip with two vertically stacked
// hooks. Follow it from the short curled lip up to the long, tilted arm.
function strap() {
  const path = []
  function station(y, z, angle) {
    const last = path.at(-1)
    const length = last ? last.length + hypot(y - last.y, z - last.z) : 0
    path.push({ y, z, length, c: cos(angle), s: sin(angle) })
  }
  function bend(y, radius, from, to, steps) {
    for (let i = 0; i <= steps; i++) {
      const a = from + (to - from) * i / steps
      station(y + radius * sin(a), .03 + radius * (1 - cos(a)), a)
    }
  }
  bend(-.0205, .028, -2.08, 0, 18)
  bend(.020, .022, 0, .55, 6)
  const neck = path.at(-1)
  station(neck.y + .075 * neck.c, neck.z + .075 * neck.s, .55)

  // Roll both edges of the 19 mm wide strip. The same section follows
  // the round ends, so the highlight continues around each tip.
  const pos = [], normals = [], uv = [], indices = []
  const bevel = .00065, radius = .0095 - bevel, half = .0021 - bevel
  const roll = [-pi/2, -pi/4, 0, 0, 0, pi/4, pi/2]
  const front = roll.length - 1
  function edge({ y, z, length, c, s }, angle) {
    const start = pos.length / 3, u = cos(angle), v = sin(angle)
    roll.forEach((a, k) => {
      const offset = half * Math.sign(k - front/2)
      const r = radius + bevel * cos(a), d = offset + bevel * sin(a)
      pos.push(r*u, y + r*v*c - d*s, z + r*v*s + d*c)
      normals.push(cos(a)*u, cos(a)*v*c - sin(a)*s, cos(a)*v*s + sin(a)*c)
      // Unwrap the brushed finish from each face to the middle of the edge.
      const run = radius + bevel * (pi/2 - Math.abs(a)) + half - Math.abs(offset)
      uv.push(length + run*v, run*u)
    })
    return start
  }
  function join(a, b) {
    for (let j = 0; j < front; j++, a++, b++) indices.push(a,b,a+1, a+1,b,b+1)
  }
  function face(a, b, c) {
    indices.push(a,c,b, a+front,b+front,c+front)
  }
  const right = path.map(p => edge(p, 0)), left = path.map(p => edge(p, pi))
  for (let i = 1; i < path.length; i++) {
    join(right[i-1], right[i])
    join(left[i], left[i-1])
    face(right[i-1], right[i], left[i-1])
    face(left[i-1], right[i], left[i])
  }
  function tip(p, start, end, angle) {
    let prev = start
    for (let i = 1; i <= 12; i++) {
      const next = i === 12 ? end : edge(p, angle + i*pi/12)
      join(prev, next)
      if (i > 1) face(start, prev, next)
      prev = next
    }
  }
  tip(path[0], left[0], right[0], pi)
  tip(path.at(-1), right.at(-1), left.at(-1), 0)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}

export function hook(p) {
  const g = group(p, 'Double towel hook', 7.06, 1.74, .350, pi/2)
  const satin = mat('steel', { color: 0xbab9b5, roughness: .32, metalness: .88 })
  const polished = mat('steel', { color: 0xd1d0ca, roughness: .233, metalness: .91,
    normalScale: new T.Vector2(.33, .33) })
  box(g, satin, 0, 0, .006, .045, .049, .012, .0038, 4)
  box(g, satin, 0, 0, .020, .018, .025, .017, .0018, 3)
  mesh(g, polished, strap()).name = 'Bent stainless double hook'
  return g
}
