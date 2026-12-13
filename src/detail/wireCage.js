import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, mat, pipe } from '../kit.js'
import { disc, tau, thinRing, turn } from '../common/forms.js'

// In the landing views the guard rises from the pipe towards the ceiling.
// Each wire sweeps out from the foot, then rounds over into a small open eye.
function guard(p) {
  const steel = mat('steel', {color:0x93817c, metalness:.72, roughness:.31})
  const crown = .0946
  const ribs = pipe(p, steel, [
    [.016,.035,0], [.027,.0365,0], [.036,.041,0], [.0405,.048,0],
    [.041,.057,0], [.0385,.075,0], [.035,.083,0], [.028,.090,0],
    [.019,.0936,0], [.010,crown,0]
  ], .0018, 13, 6)
  const rib = ribs.geometry
  const {position, normal, uv} = rib.attributes
  // Draw the wire slightly finer through the shoulders, leaving full gauge
  // at the welds. The kit's first texture coordinate is arc length in metres.
  const length = uv.getX(uv.count - 1)
  for (let i=0; i<position.count; i++) {
    const dr = -.00028 * Math.sin(Math.PI * uv.getX(i) / length)
    position.setXYZ(i, position.getX(i) + dr*normal.getX(i),
      position.getY(i) + dr*normal.getY(i), position.getZ(i) + dr*normal.getZ(i))
  }
  ribs.geometry = mergeGeometries(Array.from({length:8}, (_,i) =>
    rib.clone().rotateY((i+.5)*tau/8)))
  ribs.name = 'Bowed steel wires'
  thinRing(p, steel, 0,crown,0, .010,.0022,16).name = 'Crown weld'
}

export function head(p,x,y,z) {
  const a = group(p, 'Guarded sprinkler', x,y,z)
  // The existing horizontal run passes straight through the cast sleeve.
  // Return both lips inside even the narrower runs on the upper landings.
  turn(a, 'redPipe', 0,0,0, [
    [.0175,-.041], [.029,-.041], [.031,-.0395], [.031,-.029],
    [.030,-.027], [.0275,-.025], [.0275,.025], [.030,.027],
    [.031,.029], [.031,.0395], [.029,.041], [.0175,.041]
  ], 16).rotation.z = Math.PI/2
  turn(a, 'redPipe', 0,0,0, [
    [.023,.010], [.021,.027], [.0235,.029], [.0235,.032],
    [.022,.0335], [.010,.0335]
  ], 16).name = 'Painted socket'

  const brass = mat('brass', {color:0xc39b63, roughness:.37})
  turn(a, brass, 0,0,0, [
    [.018,.0325], [.0195,.034], [.0195,.0365], [.018,.0375], [.010,.0375]
  ], 12).name = 'Guard seat'
  disc(a, brass, 0,.037,0, .015,.007,6).name = 'Hex collar'
  pipe(a, brass, [
    [-.009,.042,0], [-.012,.051,0], [-.011,.060,0], [-.006,.067,0],
    [0,.069,0], [.006,.067,0], [.011,.060,0], [.012,.051,0], [.009,.042,0]
  ], .0026, 14, 6).name = 'Brass frame'
  turn(a, mat(0x9c2020, {roughness:.16}), 0,0,0, [
    [.002,.043], [.0036,.046], [.0033,.060], [.002,.064], [.0018,.068]
  ], 8).name = 'Ruby bulb'
  disc(a, brass, 0,.066,0, .004,.011,8).name = 'Centre pin'
  turn(a, brass, 0,0,0, [
    [.003,.071], [.0165,.0725], [.018,.074], [.0175,.075], [.003,.0735]
  ], 20).name = 'Flared deflector'
  guard(a)
  return a
}
