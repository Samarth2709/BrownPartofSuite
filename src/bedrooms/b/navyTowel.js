import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three'
import { ball, group, mat, mesh, pipe, rod } from '../../kit.js'
import { sheet } from '../../common/forms.js'
import { cloth } from './finishes.js'

const { sin, cos, exp, min } = Math
const anchor = [.861, 1.789, .831]

// Trace the free hem in B-local millimetres [x, z, y]. Start at the short
// facing corner, turn under the right flap, descend into the two tails,
// then return around the deep left curl to the long pleat in front.
const hem = [
  [969,846,1178],[967,865,1173],[957,891,1159],[941,903,1154],
  [938,913,1158],[934,926,1171],[919,946,1159],[901,963,1146],
  [882,968,1137],[865,958,1107],[865,946,1053],[882,940,1009],
  [902,932,998],[913,919,1007],[918,896,970],[915,882,941],
  [911,870,948],[920,848,908],[934,823,875],[930,809,869],
  [914,814,855],[896,832,833],[897,861,794],[907,887,749],
  [890,900,763],[866,907,794],[852,922,779],[842,914,774],
  [844,892,801],[855,865,841],[851,819,834],[870,777,818],
  [894,745,841],[881,724,862],[859,712,926],[846,701,982],
  [853,682,1065],[882,670,1093],[918,670,1115],[942,685,1131],
  [941,700,1135],[922,706,1101],[910,719,1045],[922,732,980],
  [956,722,934],[971,735,933],[970,761,947],[938,774,971],
  [925,787,999],[935,800,997],[959,808,979],[962,822,977],[944,831,1013]
]
const width = 2 * (hem.length - 1)
// Level rows near the gather, then fan out to follow the unequal drops.
// Keep a close row at either edge for the round-over of the sewn hem.
const fall = [0,.0011,.018,.05,.095,.15,.212,.28,.35,.415]
const slack = [.11,.23,.35,.47,.58,.69,.79,.88,.95]
const binding = [.012,.007,0]
const height = fall.length + slack.length + binding.length - 1

function drops(length) {
  const start = fall.at(-1)
  return [...fall, ...slack.map(t=>start+t*(length-.019-start)), ...binding.map(d=>length-d)]
}

// The same horizontal section contracts into the gather at the hook.
// Displace neighbouring layers together so even the narrow returns keep
// their air gaps. The deeper pleats open a little faster than the edges.
function section({x,z}, d) {
  const t = min(d/.641, 1)
  const s = 1-.915*(1-t)**1.18
  const r = 1-.90*(1-t)**1.48
  const ripple = exp(-(((d+.5*z-.61)/.079)**2))
  const tail = exp(-(((d-1.04)/.12)**2))
  const dx = .0035*sin(16*d+41*z) + .003*cos(8*d-63*z)
    + .005*ripple*sin(74*d+47*z) + .0018*sin(37*d-75*z)
    + tail*(.019-.23*x)
  const dz = .006*sin(11*d-20*z) - .004*cos(17*d+21*x)
    + .003*ripple*cos(43*d-37*z) + .003*sin(34*d-19*z)
    - tail*.17*z
  const gather = .004*(z*z/.025+x*x/.013)*(1-t)**8
  return new Vector3((x*.96+dx)*r, -d-gather, (z+dz)*s)
}

function drape(g) {
  const origin = new Vector3(...anchor)
  const curve = new CatmullRomCurve3(hem.map(([x,z,y])=>
    new Vector3(x/1000, y/1000, z/1000).sub(origin)
  ), false, 'catmullrom', .52)
  const profile = curve.getPoints(width)
  const front = [], back = [], pos = [], uv = [], idx = []
  let u = 0
  for (const [i,q] of profile.entries()) {
    const prev = profile[Math.max(0,i-1)], next = profile[min(width,i+1)]
    if(i) u += Math.hypot(q.x-prev.x,q.z-prev.z)
    const slope = Math.hypot(next.x-prev.x,next.z-prev.z)/next.distanceTo(prev)
    for (const [j,d] of drops(-q.y).entries()) {
      const pt = section(q,d)
      // Sample across at a fixed drop, even on the steep sides of the tails.
      const along = section(next,d).sub(section(prev,d))
      const down = section(q,d+.0001).sub(pt)
      const normal = along.cross(down).normalize()
      const top = .07+.93*min(d/.55,1)
      const relief = j===height ? .0007 : j===height-1 ? -.00075 : 0
      const thickness = top*(!i || i===width ? .0032 : .0025+slope*slope*relief)
      const k = front.length
      front.push(pt.clone().addScaledVector(normal,thickness))
      back.push(pt.addScaledVector(normal,-thickness))
      uv.push(u,d)
      if(i<width && j<height) {
        const right = k+height+1
        if(next.y > q.y) idx.push(k,right,right+1,k,right+1,k+1)
        else idx.push(k,right,k+1,k+1,right,right+1)
      }
    }
  }

  // Use the same diagonals for the two skins of the terry.
  for(const pt of [...front,...back]) pos.push(pt.x,pt.y,pt.z)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new Float32BufferAttribute([...uv,...uv],2))
  geometry.setIndex(idx.concat(idx.map(i=>i+front.length).reverse()))
  geometry.computeVertexNormals()
  mesh(g,cloth(0x3a4e7c,'fleece'),geometry).name='Gathered navy terry'

  const edge = []
  for(let i=0;i<width;i++) edge.push(i*(height+1))
  for(let j=0;j<height;j++) edge.push(width*(height+1)+j)
  for(let i=width;i>0;i--) edge.push(i*(height+1)+height)
  for(let j=height;j>0;j--) edge.push(j)
  const n = edge.length, length = [0]
  const mid = edge.map(k=>front[k].clone().lerp(back[k],.5))
  for(let i=0;i<n;i++) length.push(length[i]+mid[i].distanceTo(mid[(i+1)%n]))
  // Turn the bound perimeter out in the plane of the cloth.
  sheet(g,cloth(0x495f8a),n,3,(u,v,i,j)=>{
    const k = edge[i%n], a = front[k], b = back[k]
    const p = b.clone().lerp(a,[0,.21,.79,1][j])
    if(j===1 || j===2) {
      const tangent = mid[(i+1)%n].clone().sub(mid[i%n]).normalize()
        .add(mid[i%n].clone().sub(mid[(i+n-1)%n]).normalize())
      const out = tangent.cross(a.clone().sub(b)).normalize()
      p.addScaledVector(out,a.distanceTo(b)*.36)
    }
    return [p.x,p.y,p.z,length[i],v*.008]
  },1,1,true).name='Rolled cotton binding'
}

export function navyTowel(p) {
  const g = group(p,'Wardrobe towel and hook',...anchor)
  const metal = mat('steel',{roughness:.38})
  rod(g,metal,-.031,.015,0,-.028,.015,0,.016,.015,20).name='Hook mounting plate'
  pipe(g,metal,[[-.029,.015,0],[-.024,.012,0],[-.019,-.004,0],
    [-.012,-.009,0],[-.004,-.007,0],[0,0,0]],.0023,14,8).name='Curved towel hook'
  ball(g,metal,0,0,0,.003,.003,.003,10).name='Rounded hook tip'
  drape(group(g,'Navy bath towel'))
  return g
}
