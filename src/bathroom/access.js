import { Path, Shape } from 'three'
import { box, group, mat, mesh } from '../kit.js'
import { extrude, pi, roundPlan, tau } from '../common/forms.js'
import { L } from '../layout.js'

export function access(parent) {
  const { x0, y, z0 } = L.baths.wc
  const hatch = group(parent, 'WC · flush access hatch', x0+.178, y+.9695, z0)
  // Extrusions run along local Y, out from the tile. Local -Z points up.
  hatch.rotation.x = pi/2
  const enamel = mat('whiteMetal', { color: 0xf6f5f1, roughness: .36 })
  const shadow = mat(0x868582, { roughness: .74 })
  box(hatch, shadow, 0,.00055,0, .260,.0015,.290)

  // Square-cut outer flange and a radiused opening. Leave a 1.4 mm
  // reveal around the folded edge of the cover, clear of both bevels.
  const flange = roundPlan(.327,.360,.002)
  flange.holes.push(roundPlan(.255,.285,.0155))
  extrude(hatch, enamel, flange, 0,.00125,0, .0033,.0005,4)

  // The three coin slots visible at 2:02.75 are cut through the heads.
  const catches = [[0,.110,.21], [.105,0,pi/2], [0,-.110,-.06]]
  const cover = roundPlan(.250,.280,.013)
  for (const [x,h] of catches) {
    cover.holes.push(new Path().absarc(x,h,.0082,0,tau,true))
  }
  extrude(hatch, enamel, cover, 0,.0021,0, .0028,.0006,8)

  const head = new Shape().absarc(0,0,.00665,0,tau,false)
  const slot = new Path()
  slot.moveTo(-.0052,-.0011)
  slot.lineTo(.0052,-.0011)
  slot.lineTo(.0052,.0011)
  slot.lineTo(-.0052,.0011)
  slot.closePath()
  head.holes.push(slot)
  const finish = mat('whiteMetal', { color: 0xe6e5e0, roughness: .31 })
  const first = extrude(hatch, finish, head, 0,.0028,0, .0033,.00025,8)
  catches.forEach(([x,h,angle],i) => {
    const latch = i ? mesh(hatch, finish, first.geometry) : first
    latch.position.set(x,.0028,-h)
    latch.rotation.y = angle
  })
  return hatch
}
