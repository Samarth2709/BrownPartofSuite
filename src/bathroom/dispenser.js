import { Vector2 } from 'three'
import { box, group, mat, rod } from '../kit.js'
import { pi, sheet, turn } from '../common/forms.js'
import { L } from '../layout.js'

const { sin, cos, hypot } = Math
const steel = mat('steel', {
  color: 0xc1c0bb, roughness: .402, metalness: .8, normalScale: new Vector2(.68, 1)
})
const joint = mat('black', { color: 0x292928, roughness: .54 })
const smoked = mat('smoke', { color: 0x24262b, roughness: .21, metalness: .1 })

// Cross sections run counterclockwise as seen from the basin. The cover has
// broader top shoulders, tighter bottom corners and a shallow compound crown.
function section(w, h, top, bottom, center, depth, tilt, crowned = false) {
  const ring = []
  const s = sin(tilt), c = cos(tilt)
  function point(x, y, a, b) {
    const dz = crowned ? 1.1*x*x + .15*y*y : 0
    const nx = c*a + (crowned ? 2.2*x*s : 0)
    const ny = c*b + (crowned ? .3*y*s : 0)
    const len = hypot(nx, ny, s)
    ring.push([x, y, depth-dz, nx/len, ny/len, s/len])
  }
  for (let k = 0; k < 4; k++) {
    const right = k === 0 || k === 3, upper = k < 2
    const r = upper ? top : bottom
    const cx = (right ? 1 : -1)*(w-r), cy = center+(upper ? 1 : -1)*(h-r)
    for (let i = 0; i <= 6; i++) {
      const t = (k+i/6)*pi/2, a = cos(t), b = sin(t)
      point(cx+r*a, cy+r*b, a, b)
    }
    if (k%2 === 0) {
      for (let i = 1; i < 6; i++) point(cx*(1-i/3), cy+Math.sign(cy-center)*r, 0, upper ? 1 : -1)
    } else {
      const end = center + (upper ? bottom-h : h-top)
      for (let i = 1; i < 10; i++) point(right ? w : -w, cy+(end-cy)*i/10, right ? 1 : -1, 0)
    }
  }
  return ring
}

function sweep(p, name, material, rings, face = false) {
  const path = rings[0], n = path.length, run = [0]
  for (let i = 0; i < n; i++) {
    const [x,y] = path[i], [u,v] = path[(i+1)%n]
    run.push(run[i]+hypot(u-x,v-y))
  }
  // Horizontal brush lines run along the return, then across the pressed face.
  const part = sheet(p, material, n, rings.length-1, (u,v,i,j) => {
    const [x,y,z] = rings[j][i%n]
    return face ? [x,y,z,x,y] : [x,y,z,-z,run[i]]
  })
  part.name = name
  const normal = part.geometry.attributes.normal
  for (let j = 0; j < rings.length; j++) for (let i = 0; i <= n; i++) {
    const [,,,a,b,c] = rings[j][i%n]
    normal.setXYZ(j*(n+1)+i, a,b,c)
  }
}

function cover(p) {
  const rim = (inset,z,tilt = 0,crown = false) =>
    section(.092-inset,.168-inset,.039-inset,.027-inset,0,z,tilt,crown)
  const rear = rim(.00125,.082,pi/2), front = rim(.00125,.0832,-pi/2)
  sweep(p, 'Folded stainless housing', steel, [
    rim(.0035,0), rim(.0035,.002,-pi/3), rim(.002,.0024,-pi/4),
    rim(.0005,.004,-pi/8), rim(0,.007), rim(0,.0805),
    rim(.00035,.0815,pi/4), rear
  ])
  sweep(p, 'Cover joint', joint, [rim(.00125,.082),rim(.00125,.0832)])
  const roll = []
  for (let i = 0; i <= 8; i++) {
    const a = pi*i/16
    roll.push(rim(.018*(1-cos(a)),.102+.018*sin(a),a,true))
  }
  sweep(p, 'Rolled edge', steel, [
    front, rim(.00035,.0837,-pi/4), rim(0,.0847), ...roll.slice(0,4)
  ])

  // Continue the same surface into the aperture. The metal turns back under
  // the lens edge, leaving a narrow highlight and a recessed dark surround.
  const window = (w,h,r,z = .12,angle = pi/2) =>
    section(w,h,r,r,.0065,z,angle,true)
  sweep(p, 'Crowned face and sight window lip', steel, [
    ...roll.slice(3),
    section(.062,.115,.016,.008,.0015,.12,pi/2,true),
    section(.051,.081,.011,.006,.003,.12,pi/2,true),
    section(.041,.049,.007,.005,.0045,.12,pi/2,true),
    window(.031,.024,.004), window(.0255,.0115,.003),
    window(.0245,.011,.0025,.1198,.68*pi),
    window(.024,.0105,.002,.1192,.89*pi),
    window(.0238,.0103,.0018,.1172,pi)
  ], true)
  box(p,joint,0,.0065,.1158,.051,.024,.003,.001,2)
  box(p,smoked,0,.0065,.11725,.044,.018,.0014,.0006,2)
}

function underside(p) {
  const sensor = group(p,'Underside sensor and outlet',0,-.164,.1056)
  sensor.rotation.x = -pi/6
  box(sensor,joint,0,0,0,.073,.007,.017,.0025,3)
  box(sensor,smoked,0,-.0034,0,.056,.0015,.012,.00065,2)
  const nozzle = group(sensor,'Outlet lip',0,-.004,0)
  nozzle.rotation.x = pi
  turn(nozzle,steel,0,0,0,[
    [.0048,0],[.0047,.0014],[.0042,.0019],[.0027,.0019],[.0024,.0015],[.0024,.0003]
  ],16)
  rod(nozzle,'black',0,0,0,0,.0004,0,.0025,.0025,16)
  // Paired slots follow the lower return on the exposed side of the case.
  const a = pi*.34
  for (const z of [.026,.058]) {
    box(p,joint,.065+.0268*cos(a),-.141-.0268*sin(a),z,.0013,.003,.026,.0006,2)
      .rotation.z = -a
  }
}

export function buildDispenser(parent) {
  // Estimated against the two faucets and counter edge at 1:49–1:54.
  // Local +Z points out of the partition, toward the right basin.
  const p = group(parent,'Wall-mounted soap dispenser',L.baths.vanity.x1,1.383,.104,-pi/2)
  cover(p)
  underside(p)
  return p
}
