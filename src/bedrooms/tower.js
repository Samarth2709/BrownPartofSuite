import * as T from 'three'
import { block, box, group, mat, mesh, pipe, rod } from '../kit.js'
import { disc, extrude, roundPlan, sheet, tau, turn } from '../common/forms.js'

function pedestal(p, satin, graphite) {
  // The dark lip and the flatter, more reflective inset catch the window
  // separately. The narrow reveal around the hub is the oscillation joint.
  disc(p, 'rubber', 0, 0, 0, .137, .005, 40)
  turn(p, satin, 0, 0, 0, [
    [.136,.003], [.142,.003], [.144,.005], [.1435,.012],
    [.141,.016], [.136,.018], [.122,.021], [.119,.021], [.118,.019]
  ], 44)
  turn(p, graphite, 0, 0, 0, [
    [.119,.019], [.117,.020], [.065,.023], [.054,.024], [.052,.023]
  ], 40)
  disc(p, 'black', 0, .005, 0, .053, .025, 32)
  turn(p, satin, 0, 0, 0, [
    [.049,.027], [.050,.030], [.049,.039], [.044,.044]
  ], 28)
}

// [height, half width, front, back, corner radius]. The shoulder steps
// in below the handhold. The crown rolls further over the two narrow sides.
const sections = [
  [.037,  .048,  -.048, .048, .030],
  [.039,  .053,  -.052, .052, .035],
  [.044,  .056,  -.055, .055, .035],
  [.080,  .060,  -.059, .059, .030],
  [.141,  .063,  -.062, .064, .022],
  [.159,  .063,  -.062, .064, .022],
  [.783,  .063,  -.062, .064, .022],
  [.802,  .063,  -.062, .064, .022],
  [.816,  .062,  -.062, .058, .021],
  [.834,  .061,  -.061, .033, .018],
  [.848,  .060,  -.060, .020, .014],
  [.863,  .059,  -.059, .020, .012],
  [.882,  .058,  -.058, .024, .010],
  [.893,  .057,  -.057, .024, .008],
  [.904,  .055,  -.056, .024, .006],
  [.913,  .050,  -.055, .024, .005],
  [.919,  .043,  -.054, .023, .004],
  [.9215, .035,  -.052, .021, .003],
  [.9215, .032,  -.049, .018, .003]
]

function casing(p, satin) {
  // Two shells meet off-centre. The smoother front catches a longer
  // reflection over the curved top, visible from the door.
  const polished = mat('plastic', {color:0x222427, roughness:.285})
  const split = -.015, gap = .0011
  for (const s of [-1,1]) {
    const finish = s>0 ? satin : polished
    const seamZ = s>0 ? split : split-gap
    const rings = sections.map(([y,w,front,back,r]) => {
      const z = s>0 ? back : front
      const row = [[-s*w,y,seamZ]]
      for (const side of [-1,1]) {
        for (let i=0; i<=4; i++) {
          const a = (i/4 + (side<0 ? -1 : 0))*tau/4
          row.push([s*(side*(w-r)+r*Math.sin(a)),y,z+s*r*(Math.cos(a)-1)])
        }
      }
      row.push([s*w,y,seamZ])
      return row
    })
    sheet(p, finish, rings[0].length-1, rings.length-1,
      (u,v,i,j) => [...rings[j][i],u*.22,sections[j][0]+.05*v]).name = 'Moulded housing'
    for (const sign of [-1,1]) {
      const row = sign>0 ? rings.at(-1) : rings[0]
      const plan = new T.Shape(row.map(([x,,z]) => new T.Vector2(x,-sign*z)))
      const cap = new T.ShapeGeometry(plan).rotateX(-sign*tau/4)
      mesh(p, finish, cap, 0, row[0][1], 0)
    }
  }
  const edge = sections.map(([y,w]) => [w,y])
  const seam = edge.concat(edge.slice().reverse().map(([x,y]) => [-x,y]), [edge[0]])
  sheet(p, 'black', 1, seam.length-1, (u,v,i,j) =>
    [...seam[j], split-u*gap], gap, 1.85)
}

function vents(p, satin, graphite) {
  const dark = mat(0x090a0c, {roughness:.78})
  for (const front of [true,false]) {
    const g = group(p, front ? 'Outlet vanes' : 'Rear intake', 0, .478,
      front ? -.062 : .064, front ? Math.PI : 0)
    const lip = roundPlan(.086,.652,.009)
    lip.holes.push(roundPlan(.077,.642,.005))
    const trim = extrude(g, graphite, lip, 0, 0, .003, .011, .0009, 3)
    trim.rotation.x = Math.PI/2
    box(g, dark, 0, 0, .0005, .080, .646, .0025, .001, 1)
    if (front) {
      // Deep guide fins behind the close-pitched finger guard.
      for (let i=-2; i<=2; i++)
        box(g, 'black', .015*i, 0, .0038, .0014, .642, .0048).rotation.y = .34
      for (let i=-6; i<=6; i++)
        box(g, satin, 0, i*.048, .0063, .077, .002, .003)
      for (let i=-7; i<=7; i++)
        box(g, graphite, i*.005, 0, .008, .00165, .643, .0032, .0005, 1)
    } else {
      // One folded strip, tucked into the backing between each pair of
      // louvres. The narrow rollover on each leading edge catches light.
      const count = 99, pitch = .639/count
      const rib = [[0,.0008],[.0019,.0074],[.0023,.008],[.0036,.008],[.004,.0074],[.0044,.0008]]
      sheet(g, satin, 1, count*rib.length, (u,v,i,j) => {
        const [dy,z] = rib[j%rib.length]
        const y = Math.floor(j/rib.length)*pitch + dy - .3195
        return [(u-.5)*.077,y,z,u*.077,y]
      })
      for (const x of [-.022,.022]) box(g, graphite, x, 0, .004, .002, .642, .006)
    }
  }
}

function controls(p, graphite) {
  const glass = mat('smoke', {color:0x111316, roughness:.225, metalness:.09})
  const display = extrude(p, glass, roundPlan(.078,.056,.009), 0, .837, -.061, .005, .001, 4)
  display.rotation.x = Math.PI/2
  box(p, graphite, 0, .818, -.0636, .016, .0014, .0005)

  // Muted pad printing on the two halves of the top panel. Leave the
  // display dark, as in the doorway view.
  const ink = mat(0x85898b, {roughness:.44})
  const mark = (x,z,a=0,arc=tau) => {
    const ring = new T.RingGeometry(.0037,.00445,18,1,a,arc).rotateX(-tau/4)
    mesh(p, ink, ring, x, .922, z)
  }
  const tick = (x,z,w,d) => box(p, ink, x, .92175, z, w, .00045, d)
  mark(-.016,-.033,.835*tau,.83*tau)
  tick(-.016,-.030,.00085,.005)
  for (let j=0; j<3; j++) tick(.013+j*.003,-.032-j*.001,.0014,.003+j*.002)
  mark(.016,.002)
  tick(.016,.0005,.0008,.0036)
  tick(.017,.002,.0028,.0008)
  for (const angle of [.08,.58]) mark(-.016,.002,angle*tau,.34*tau)
  tick(-.016,.002,.001,.004)
}

function powerLead(p) {
  // The visible length follows the dresser towards the window. Return the
  // slack at the plinth and follow its end board to the lower wall socket.
  const g = group(p, 'Power lead')
  const points = [
    [.107,.008,.069], [.126,.006,.078], [.167,.0029,.083], [.181,.0029,.0835],
    [.321,.0029,.110], [.417,.0029,.163], [.480,.0029,.181],
    [.621,.0029,.181], [.713,.0029,.180], [.727,.0029,.182],
    [.730,.0029,.188], [.725,.0029,.192], [.696,.0029,.193],
    [.485,.0029,.193], [.303,.0029,.172], [.138,.0029,.172], [.101,.0029,.207],
    [.097,.0029,.321], [.063,.0029,.452], [.063,.0029,.578],
    [-.001,.0029,.613], [-.045,.0029,.611], [-.073,.0036,.608],
    [-.103,.011,.601], [-.132,.072,.594],
    [-.124,.183,.616], [-.124,.259,.633], [-.124,.261,.648]
  ]
  pipe(g, 'rubber', points, .00265, 126, 6)
  rod(g, 'rubber', -.124,.261,.635, -.124,.261,.659, .0037,.006, 10)
  box(g, 'black', -.124,.261,.671, .029,.019,.032, .003, 2)
}

export function tower(parent,id) {
  if (id !== 'D') return
  const p = group(parent, 'Tower fan · D', 1.424, 0, 1.96)
  const height=.979
  block(p, 0, height/2, 0, .288, height, .288)
  const satin = mat('plastic', {color:0x202124, roughness:.39})
  const graphite = mat('plastic', {color:0x2c2e31, roughness:.305})
  pedestal(p, satin, graphite)
  const body = group(p, 'Swivel head', 0, 0, 0, .047)
  // The control panel and floor contact constrain the height at 2:34.
  // Keep the swivel joint seated in its pedestal when extending the column.
  body.scale.y=(height-.037)/(.922-.037)
  body.position.y=.037*(1-body.scale.y)
  casing(body, satin)
  vents(body, satin, graphite)
  controls(body, graphite)
  powerLead(p)
  return p
}
