import * as T from 'three'
import { block, box, group, mat, mesh, uv } from '../kit.js'
import { sheet, tau, turn } from '../common/forms.js'
import { L } from '../layout.js'

const top = .873, apron = .116, back = -.295, front = .246
const centers = [7.46, 8.22], steps = 64

// Radii, drop from deck, and Z. The little return below the rolled lip
// leaves the reveal visible along the far side of each bowl at 1:53.
const bowl = [
  [.209, .156, 0, .012], [.2075, .1545, .0003, .012],
  [.2062, .1532, .0012, .012], [.2053, .1523, .0025, .012],
  [.205, .152, .004, .012], [.205, .152, .011, .012],
  [.2054, .1524, .0118, .012], [.206, .153, .0124, .012],
  [.206, .153, .0133, .012], [.204, .151, .015, .012],
  [.201, .148, .029, .012], [.194, .143, .048, .011],
  [.183, .135, .067, .010], [.168, .124, .085, .008],
  [.149, .111, .102, .005], [.126, .095, .117, .001],
  [.100, .079, .130, -.005], [.074, .061, .140, -.012],
  [.050, .045, .146, -.019], [.034, .033, .149, -.024],
  [.030, .030, .150, -.024]
]
const underside = [
  [.160, .121, apron, .005], [.134, .105, .133, .001],
  [.103, .090, .147, -.005], [.068, .061, .159, -.014],
  [.034, .034, .166, -.024], [.030, .030, .166, -.024]
]

function oval(x, [a,b,,z], n=steps) {
  return Array.from({length:n}, (_,i) => {
    const t = tau*i/n
    return new T.Vector2(x + a*Math.sin(t), z + b*Math.cos(t))
  })
}

// Triangulate only the material between the cutouts. Also used for the
// stainless strainers, where the drilled holes have a short metal wall.
function face(p, m, outer, holes, y, bottom=false, bore=0) {
  const pos=[], tex=[], idx=[]
  const triangles = T.ShapeUtils.triangulateShape(outer, holes)
  for (const q of outer.concat(...holes)) {
    pos.push(q.x, y, q.y)
    tex.push(q.x, -q.y)
  }
  for (const [a,b,c] of triangles) idx.push(a, bottom?b:c, bottom?c:b)
  if (bore) for (const hole of holes) {
    const start = pos.length/3
    for (let i=0; i<=hole.length; i++) {
      const q = hole[i%hole.length], j = start+2*i
      pos.push(q.x,y,q.y, q.x,y-bore,q.y)
      tex.push(i*.002,0, i*.002,bore)
      if (i) idx.push(j-2,j,j-1, j-1,j,j+1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return mesh(p,m,g)
}

function drain(p) {
  const g = group(p,'Perforated strainer',0,-.150,-.024)
  const steel = mat('steel',{color:0xc9cacc,roughness:.285,metalness:.76})
  turn(g,steel,0,0,0,[[.030,0],[.029,.0006],[.026,.0012],[.021,.0013]],steps)
  const holes = []
  for (let row=-2; row<=2; row++) {
    const half = 2-Math.abs(row)/2
    for (let col=-half; col<=half; col++)
      holes.push(oval(col*.0076,[.00265,.00265,0,row*.00658],8))
  }
  face(g,steel,oval(0,[.021,.021,0,0]),holes,.0013,false,.0028)
  // Close each bore at the recessed shadow plane and seal the bowl below.
  const recess = new T.BufferGeometry(), points = [], idx = []
  for (const ring of holes) {
    const start = points.length/3
    for (const q of ring) points.push(q.x,-.0015,q.y)
    for (let i=1; i<ring.length-1; i++) idx.push(start,start+i,start+i+1)
  }
  recess.setAttribute('position',new T.Float32BufferAttribute(points,3))
  recess.setIndex(idx)
  mesh(g,mat('rubber',{color:0x28282a}),uv(recess))
  face(g,steel,oval(0,[.030,.030,0,0]),[],-.016,true)
}

function counter(p, width) {
  const finish = mat('porcelain',{color:0xf6f4ee,roughness:.235})
  const mid = (front+back)/2
  // Quarter-round corners in plan, eased over both edges of the deep fascia.
  const corners = []
  for (let i=0; i<4; i++) for (let j=0; j<=3; j++) {
    const t = tau*(i+j/3)/4
    corners.push([(i===0||i===3?1:-1)*(width/2-.005),
      (i<2?1:-1)*((front-back)/2-.005)+mid,Math.cos(t),Math.sin(t)])
  }
  const rim = [[.002,0],[.0035,.0004],[.0046,.0015],[.005,.003],
    [.005,apron-.002],[.0044,apron-.0006],[.003,apron]]
  const outline = rim.map(([r]) => corners.map(([x,z,a,b]) => new T.Vector2(x+r*a,z+r*b)))
  const run = [0], path = outline[3]
  for (let i=0; i<path.length; i++) run.push(run[i]+path[i].distanceTo(path[(i+1)%path.length]))
  const edge = sheet(p,finish,corners.length,rim.length-1,(u,v,i,j) => {
    const q = outline[j][i%corners.length]
    return [q.x,-rim[j][1],q.y,run[i],-rim[j][1]]
  },1,1,true)
  // Long flats share vertices with millimetre fillets. Keep their normals
  // tangent at both ends regardless of triangle area.
  const tilt = [0,30,60,90,90,135,180]
  for (let j=0; j<rim.length; j++) for (let i=0; i<=corners.length; i++) {
    const [,,a,b] = corners[i%corners.length], t = tilt[j]*tau/360
    edge.geometry.attributes.normal.setXYZ(j*(corners.length+1)+i,a*Math.sin(t),Math.cos(t),b*Math.sin(t))
  }
  const xs = centers.map(x=>x-p.position.x)
  face(p,finish,outline[0],xs.map(x=>oval(x,bowl[0])),0).name = 'Double vanity deck'
  face(p,finish,outline.at(-1),xs.map(x=>oval(x,underside[0])),-apron,true)
  for (const x of xs) {
    const basin = group(p,'Integral oval basin',x)
    for (const profile of [bowl,underside]) {
      const inside = profile===bowl
      const shell = sheet(basin,inside?'porcelain':finish,steps,profile.length-1,(u,v,i,j)=>{
        const [a,b,d,z] = profile[j], t = (inside?1:-1)*tau*u
        return [a*Math.sin(t),-d,z+b*Math.cos(t),u*1.15,-d-v*.085]
      },1,1,true)
      if (inside) for (let i=0; i<=steps; i++) shell.geometry.attributes.normal.setXYZ(i,0,1,0)
    }
    drain(basin)
  }
}

function cabinet(p, width) {
  // The two handleless access panels slope back for knee clearance. The fixed
  // side strips and the narrow central joint read clearly in the doorway view.
  const lift = .197, y = -apron-.009, depth = .186, retreat = .132
  const drop = top+y-lift, length = Math.hypot(drop,retreat)
  const panels = group(p,'Sloping access panels',0,y,depth)
  panels.rotation.x = Math.atan2(retreat,drop)
  // Satin panels below the light solid-surface apron. The oblique
  // views under both light settings separate these two finishes.
  const laminate = mat('white',{color:0xd5d3ce,roughness:.55})
  const gap = .002, stile = .077, panel = width/2-stile
  for (const sign of [-1,1]) {
    box(panels,laminate,sign*panel/2,-length/2,-.009,panel-gap,length,.018,.0014,2)
    box(panels,laminate,sign*(width-stile)/2,-length/2,-.010,stile-gap,length,.018,.001,1)
  }
  box(panels,0x85827c,0,-length/2,-.021,width-.007,length-.012,.005)
  box(p,0xbcb9b2,0,-apron-.006,depth-.035,width-.008,.012,.020)
  const end = depth-retreat-.0216, wall = L.baths.vanity.z0
  box(p,laminate,0,lift-top+.008,(end+wall)/2,width-.006,.016,end-wall,.001,1)
  block(p,0,(lift-top)/2,(front+back)/2,width,top-lift,front-back)
}

export function buildVanity(parent) {
  const {x0,x1,z0} = L.baths.vanity
  const p = group(parent,'Wall-hung double vanity',(x0+x1)/2,top,0)
  const width = x1-x0-.004
  counter(p,width)
  cabinet(p,width)
  // A narrow silicone joint finishes the wall without taking up the tap deck.
  box(p,0xdcd9d0,0,-.004,(z0+back)/2,width,.007,back-z0,.001,1)
  return p
}
