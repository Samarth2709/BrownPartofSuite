import { DoubleSide } from 'three'
import { group, mat, pipe, rod } from '../kit.js'
import { pi, sheet, tau, turn } from '../common/forms.js'

const { sin, cos } = Math

function bucket(p) {
  const white = mat('plastic',{color:0xf3f3ef,roughness:.32})
  // The lower reinforcing rib is exposed below the bag. The second, rolled
  // lip supports it. Keep the long wall tangent to the fillet at the foot.
  turn(p,white,0,0,0,[
    [.091,0],[.094,0],[.096,.0006],[.0974,.002],[.098,.0045],
    [.109,.197],[.1096,.199],[.1157,.200],[.117,.2008],
    [.1175,.202],[.1175,.2045],[.1168,.2057],[.1157,.206],
    [.110,.2065],[.1115,.233],[.115,.234],[.117,.236],
    [.1175,.239],[.1165,.242],[.114,.2435],[.109,.2435],
    [.1075,.241],[.0945,.009],[.092,.005],[.0002,.005]
  ],48).name = 'Tapered pail and rolled lip'

  const bail = group(p,'Swing handle',0,.190,0,1.37)
  const steel = mat('steel',{color:0x969796,metalness:.66,roughness:.41})
  for (const side of [-1,1]) {
    rod(bail,white,side*.107,0,0,side*.116,0,0,.008,.0065,12)
    rod(bail,steel,side*.1158,0,0,side*.118,0,0,.003,.0026,10)
  }
  const arc = Array.from({length:15},(_,i) => {
    const a = pi*i/14
    return [-.117*cos(a),-.074*sin(a),.112*sin(a)]
  })
  pipe(bail,steel,arc,.00155,30,6).name = 'Bent wire'
}

function liner(p) {
  const film = mat('vinyl',{color:0xe4e4e1,roughness:.41,side:DoubleSide})
  // A loose ear stands up at the back, with a shorter tail folded down on
  // the right. Go continuously over the lip and into the bucket.
  const n = 72
  const section = Array.from({length:n},(_,i) => {
    const a = tau*i/n
    const ear = Math.exp(-(((a-3.41)/.41)**4))
    const tail = Math.exp(-(((a-1.84)/.25)**4))
    const pleat = sin(9*a+.3)+.46*sin(17*a)+.37*cos(23*a)
    const lift = .040*ear+.002+.001*pleat+.0015*cos(5*a)
    const hem = .221+.004*sin(4*a)+.002*pleat-.071*tail
    const edge = .116+.0017*pleat+.016*tail
    return [
      [edge+.0008,hem],[edge,hem+.003],
      [.118+.0008*pleat+.008*tail,(hem+.237)/2],
      [.119+.0004*pleat,.238],
      [.1185+.004*ear,.243+.4*lift],
      [.116+.006*ear,.246+lift],[.112+.004*ear,.247+lift],
      [.107+.001*pleat,.246+.90*lift],
      [.105+.001*pleat,.240+.36*lift],
      [.101+.0017*pleat,.216+.12*lift],
      [.099+.0022*sin(9*a+.6)+.0015*cos(16*a),.180],
      [.094+.002*sin(9*a+1.1),.111]
    ]
  })
  sheet(p,film,n,section[0].length-1,(u,v,i,j) => {
    const [r,y] = section[i%n][j]
    return [r*sin(tau*u),y,r*cos(tau*u)]
  },.69,.17,true).name = 'Gathered liner'
}

// Short cross sections of folded paper in millimetres. Each row specifies
// both ends and the height of a crease moving across the sheet.
function fold(p,m,rows) {
  sheet(p,m,8,rows.length-1,(u,v,i,j) => {
    const [x,y,z,X,Y,Z,h] = rows[j]
    const ridge = .44+.11*sin(4*v)
    const bend = h*Math.min(u/ridge,(1-u)/(1-ridge))
    const ripple = sin(9*u+3*v)+.6*sin(22*u-5*v)
    return [x+u*(X-x),y+u*(Y-y)+bend+ripple,z+u*(Z-z)+.8*ripple].map(q=>q*.001)
  },.055,.08).name = 'Folded paper'
}

function contents(p) {
  const kraft = mat('paper',{color:0xc4ac94,side:DoubleSide})
  const tissue = mat('paper',{color:0xf4f3ef,side:DoubleSide})
  const wrap = mat('paper',{color:0xd1c5ba,side:DoubleSide})
  // Soft compressed paper drops away towards the front of the opening.
  sheet(p,kraft,32,6,(u,v) => {
    const a = tau*u, r = .0003+.0997*(1-v)
    const dent = sin(7*a+v*4)+.75*cos(3*a-11*v)+.38*sin(12*a)
    const y = .139+.059*sin(v*pi/2)-.20*r*cos(a)+.008*dent*sin(pi*v)*(1-.66*v)
    return [r*sin(a),y,r*cos(a),r*sin(a),-r*cos(a)]
  },1,1,true).name = 'Crumpled paper'

  const g = group(p,'Discarded wrapper and paper',-.008,.223,-.031)
  g.rotation.set(.21,.30,-.032,'YXZ')
  fold(g,wrap,[
    [-34,-59,83,  35,-56,82,  5],[-45,-46,68,  43,-35,71,  8],
    [-58,-34,50,  48,-36,52, 13],[-50,-25,26,  42,-17,30,  7],
    [-57, -8, 8,  49,-19,14,  7],[-61,-23,-7,  43,-16,-9, 11],
    [-52,-42,-21, 38,-27,-23, 5]
  ])
  fold(g,tissue,[
    [-55,-36, 0, -18,-28,-2, 5],[-61,-18,-10, -21,-20,-19,  4],
    [-57, -5,-32, -17,-10,-34, 8],[-51, 4,-39, -14, 5,-43,  3],
    [-48,  6,-46, -15, 6,-49, 3],[-45, 1,-50, -21,-1,-55, -2],
    [-41,-26,-51, -20,-35,-55, 4]
  ])
  fold(g,tissue,[
    [ 3,-32, -7,  55,-29,  4,  7],[ 1,-11,-23,  57, -8,-16,  7],
    [ 3, -1,-35,  53,  4,-36, -7],[ 7,  8,-41,  45, 15,-42, -5],
    [12, 14,-46,  42, 21,-49, -3],[13, 12,-50,  39, 18,-54, -2],
    [14,  2,-52,  33,  3,-58,  3],[11,-26,-54,  31,-31,-56,  3]
  ])
  fold(g,mat('paper',{color:0xc2894c,side:DoubleSide}),[
    [35,-49,52, 67,-54,34, 7],[34,-27,38, 71,-24,27, 4],
    [31,-18,22, 73,-15,10, 6],[36,-13, 8, 68,-19,-2, 5],
    [32,-26, 0, 67,-32,-13,4]
  ])

  // A flattened foil sachet. Narrow heat seals pinch the two wrinkled
  // faces together at both ends, leaving a small hollow along the middle.
  const gold = mat('foil',{color:0xe2ad53,metalness:.33,roughness:.44,side:DoubleSide})
  const rows = [[30,0],[27,.2],[24,0],[20,3],[11,5],[1,7],
    [-12,5],[-21,3],[-24,0],[-27,.15],[-29,0]]
  function foil(i,j,side) {
    const [z,depth] = rows[j]
    const x = i/6-1, v = j/(rows.length-1)
    const curl = 1.8*sin(4*x+v*5)+1.1*cos(9*x-3*v)+.7*sin(19*x+v*9)
    const y = curl-2*x*x+side*depth*(1-x**4)
    return [.039*x,.001*y,.001*(z+sin(7*x+v)+.6*cos(15*x))]
  }
  sheet(g,gold,12,10,(u,v,i,j)=>foil(i,j,.45),.078,.060).name = 'Gold foil packet'
  sheet(g,gold,12,6,(u,v,i,j)=>foil(12-i,j+2,-1.55),.078,.048).name = 'Packet underside'
}

export function pail(parent) {
  const p = group(parent,'Left vanity · waste pail',7.253,0,.230)
  bucket(p)
  liner(p)
  contents(p)
  return p
}
