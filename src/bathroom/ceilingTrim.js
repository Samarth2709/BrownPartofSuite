import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { pi, tau, turn } from '../common/forms.js'

const sides = 40, bore = .0165, seat = -.0062

export function ceilingTrim(p, x, y, z) {
  const g = group(p, 'Round ceiling fitting', x, y, z)
  const enamel = mat('whiteMetal', { color: 0xe7e6e1, roughness: .68, vertexColors: true })

  // From the inset seat, roll over the inner lip, across the shallow
  // dished flange and back to the ceiling. The opening spans 2/5 of the face.
  const rim = turn(g, enamel, 0, 0, 0, [
    [bore, seat], [.0166, -.0109], [.0168, -.0118], [.01745, -.01245],
    [.0184, -.0127], [.0215, -.0127], [.0305, -.01155], [.0337, -.01065],
    [.03635, -.0091], [.0381, -.007], [.03888, -.00465], [.039, -.0021],
    [.03878, -.00105], [.03812, -.00046], [.03795, 0]
  ], sides)
  rim.name = 'Rolled enamel flange'

  // Slight yellowing and uneven dust caught at the two returns.
  const pos = rim.geometry.attributes.position, colors = []
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getZ(i), r = Math.hypot(u, v)
    const edge = Math.max(0, 1 - (r - bore) / .002, 1 + pos.getY(i) / .002)
    const dust = (.012 + .075 * edge) * (1 + .5 * Math.sin(237*u + 81*v) * Math.cos(353*v))
    colors.push(1 - .7*dust, 1 - dust, 1 - 1.4*dust)
  }
  rim.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))

  // A shallow crown stays behind the lip, which shades it at grazing angles.
  const cap = new T.SphereGeometry(1, sides, 3, 0, tau, pi/2, pi/2)
  cap.scale(bore, .0022, bore)
  const { position, uv } = cap.attributes
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i), position.getZ(i))
  const insert = mat('plastic', { color: 0x949997, roughness: .62 })
  mesh(g, insert, cap, 0, seat, 0).name = 'Recessed grey center'
  return g
}
