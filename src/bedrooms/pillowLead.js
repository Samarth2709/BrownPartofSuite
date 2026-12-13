import { Vector3 } from 'three'
import { box, group, mat, pipe } from '../kit.js'
import { extrude, roundPlan, turn } from '../common/forms.js'

// The small silver tip in the open hem is modelled as a USB-C plug.
// Local -Z points out of the shell, +Z runs back along the flex.
function plug(p, name, x, y, z, pitch, yaw, roll, jacket) {
  const g = group(p, name, x, y, z)
  g.rotation.set(pitch, yaw, roll, 'YXZ')
  const graphite = mat('blackMetal', { color:0x515257, roughness:.38 })
  box(g, graphite, 0,0,0, .0116,.0064,.014, .0023,2)

  const shell = roundPlan(.00825, .00249, .0012)
  shell.holes.push(roundPlan(.00788, .00208, .001))
  extrude(g, 'aluminum', shell, 0,0,-.01015, .0064,.00006,3).rotation.x = Math.PI/2
  box(g, 'black', 0,0,-.00985, .00778,.002,.0058, .00095,2)
  turn(g, jacket, 0,0,.0069, [
    [.00287,0], [.00287,.0013], [.00265,.00165],
    [.00216,.0065], [.00204,.00685], [.00175,.00685]
  ], 12).rotation.x = Math.PI/2

  // Keep the joint in bedroom coordinates even when the room is mirrored.
  g.updateMatrix()
  return new Vector3(0,0,.0134).applyMatrix4(g.matrix)
}

export function pillowLead(parent, id) {
  if (id !== 'D') return
  const p = group(parent, 'Loose bedside charging lead · D')
  const jacket = mat('rubber', { color:0x36363a, roughness:.54 })
  const tip = plug(p, 'Plug on lower flap', .623,.67642,.937, .301,.116,.042, jacket)
  // The far end disappears beside the headboard. Tuck it under the case
  // on the fitted sheet, clear of the lamp and the wooden rails.
  const tail = plug(p, 'Tucked end', .437,.6623,.718, -.001,-.14,0, jacket)

  pipe(p, jacket, [
    tip, [.62565,.6683,.960], [.6274,.66053,.975], [.6282,.65732,.987],
    [.6276,.65702,1.009], [.622,.65703,1.031],
    // Shallow loop resting on the enamel top, behind the remote.
    [.610,.65697,1.048], [.590,.65693,1.0584], [.568,.65693,1.0616],
    [.547,.6572,1.060], [.524,.6591,1.053], [.501,.664,1.040],
    [.476,.673,1.019], [.453,.687,.990], [.437,.701,.965],
    // Follow the rolled corner of the pillow, then fall into the gap.
    [.4285,.7074,.946], [.42149,.70863,.929], [.41525,.70473,.905],
    [.408,.6923,.873], [.402,.671,.843], [.4024,.6626,.824],
    [.406,.65996,.809], [.412,.66081,.795], [.423,.66087,.774],
    [.4308,.66107,.754], [.4339,.66216,.740], tail
  ], .0019, 120, 9).name = 'Graphite flex'
  return p
}
