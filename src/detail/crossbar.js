import * as T from 'three'
import { group, mat, rod } from '../kit.js'
import { seeded, sheet, signed, tau, turn } from '../common/forms.js'
import { L } from '../layout.js'

const { sin, cos, hypot, PI } = Math
const sides = 20, mm = .001, gripRadius = 19.8

// Profiles are in millimetres from the wall, with local +Z into the opening.
function spun(p, material, profile) {
  const part = turn(p, material, 0, 0, 0, profile.map(([z,r]) => [r*mm,z*mm]), sides)
  part.rotation.x = PI/2
  return part
}

// The view from the stairs at 00:44 shows the rounded crown and narrower
// heel. The side view at 01:42 gives the two slopes into the round socket.
function foot(p, material, rows) {
  let length = 0
  const distance = rows.map(([z,w,h],j) => {
    if (j) {
      const [a,b,c] = rows[j-1]
      length += hypot(z-a, ((w-b)+(h-c))/2)
    }
    return length*mm
  })
  return sheet(p, material, sides, rows.length-1, (u,v,i,j) => {
    const [z,w,h,round=.74,taper=.14] = rows[j]
    const a = tau*(i%sides)/sides, y = signed(sin(a),round)
    const x = signed(cos(a),round)*(1+taper*y)
    return [w*x*mm,h*y*mm,z*mm,u*.414,distance[j]]
  },1,1,true)
}

function endFitting(p) {
  const casing = mat('plastic',{color:0x202126,roughness:.44})
  const joint = [7.5,39,84]
  foot(p,'rubber',[
    [0,41,86],[4,41.6,86.5],[6,41,86],[7,40,85],joint
  ]).name = 'Compressed wall pad'
  foot(p,casing,[
    joint,[8,40.5,85.5],[10,41,86],[16,40,85],[19,39,82],
    [33,34,52,.81,.07],[33.5,32,47,.87,.04],[36,32,46,.87,.04],
    [39,32,44,.89,.03],[65,16,17,1,0],[68,14,14,1,0],[68,12,12,1,0]
  ]).name = 'Tapered pressure shoe and socket'
  const pin = mat('steel',{color:0x777675,roughness:.41,metalness:.68})
  for (const s of [-1,1]) {
    // Seat the pin head parallel to the sloping cheek of the shoe.
    rod(p,pin,s*.033,0,.028,s*.0368,0,.0294,.005,.0043,10)
  }
  spun(p,'blackMetal',[[68,12],[70,12.1],[215,12.1],[217,13.6]]).name = 'Sliding tube'

  // Low longitudinal ribs on the red lock die away before the rolled ends.
  const lock = mat('plastic',{color:0x962e26,roughness:.39})
  const rings = [[217,13.6],[218,18],[220,20],[222,20.8],[233,20.8],[235,20],[236,18.8]]
  sheet(p,lock,sides,rings.length-1,(u,v,i,j) => {
    const [z,r] = rings[j], a = tau*u
    const radius = (r+(j===3||j===4 ? .7*cos(5*a) : 0))*mm
    return [radius*cos(a),radius*sin(a),z*mm,u*.131,(z-217)*mm]
  },1,1,true).name = 'Fluted locking ring'
  spun(p,casing,[
    [236,18.8],[237,21.3],[239,21.8],[252,21.8],[255,20.7],[256,18]
  ]).name = 'Retaining collar'
}

// A seamless shallow diamond mould with a little stipple in the rubber.
// Six repeats around the circumference, filtered down to smooth foam at range.
let grip
function gripFinish() {
  if (grip) return grip
  const n = 64, data = new Uint8Array(4*n*n), random = seeded(614)
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
    const a = tau*6*(i+.5)/n, b = tau*6*(j+.5)/n
    const x = .29*sin(a)*cos(b)+.14*(random()-.5)
    const y = .29*cos(a)*sin(b)+.14*(random()-.5)
    const s = 127/hypot(x,y,1)
    data.set([128+s*x,128+s*y,128+s,255],4*(j*n+i))
  }
  const normalMap = new T.DataTexture(data,n,n)
  normalMap.name = 'Crossbar · moulded grip'
  normalMap.wrapS = normalMap.wrapT = T.RepeatWrapping
  normalMap.repeat.setScalar(6/(tau*gripRadius*mm))
  normalMap.magFilter = T.LinearFilter
  normalMap.minFilter = T.LinearMipmapLinearFilter
  normalMap.generateMipmaps = true
  normalMap.anisotropy = 4
  normalMap.needsUpdate = true
  grip = mat('rubber',{color:0x28292c,roughness:.81,normalMap,normalScale:new T.Vector2(1,1)})
  return grip
}

export function crossbar(p) {
  const start = L.passage.z1, span = L.landings.common.z1-start
  const bar = group(p,'Telescoping black crossbar',6.076,2.11,start)
  const near = group(bar,'Kitchen end')
  endFitting(near)
  const far = near.clone()
  far.name = 'Stair end'
  far.position.z = span
  far.rotation.y = PI
  bar.add(far)

  // Both end fittings stop at the same shoulder. Only the sleeve spans
  // the remaining distance. Keep the centre joint shallow under the light.
  const mid = span/(2*mm)
  const half = [[256,18],[257,19.1],[259,gripRadius],[mid-4,gripRadius],
    [mid-1.4,19.4],[mid-.5,18.5]]
  const other = half.map(([z,r]) => [2*mid-z,r]).reverse()
  spun(bar,gripFinish(),[...half,...other]).name = 'Textured grip with centre seam'

  // Small ochre marking visible on the upper west quadrant of the near grip.
  sheet(bar,mat('paper',{color:0xb7994b}),3,1,(u,v) => {
    const a = PI+(u-1)*3*tau/sides, r = (gripRadius+.22)*mm
    return [r*cos(a),r*sin(a),.266+.047*v]
  },.0186,.047).name = 'Grip marking'
  return bar
}
