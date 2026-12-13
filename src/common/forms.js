// Metric upholstery, spun metal, wrapped packaging and textile constructions.
import * as T from 'three'
import { group, box, mesh, mat, rod, pipe, uv } from '../kit.js'
export const pi = Math.PI, tau = pi * 2
const {sin,cos,pow,abs}=Math
export const signed=(a,p)=>Math.sign(a)*pow(abs(a),p)
export function seeded(seed){
  return ()=> ((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}

// f returns model coordinates and optionally an explicit UV for each vertex.
// Winding is dP/du cross dP/dv. Weld the two normal copies on a cylindrical cut.
export function sheet(p,m,n,k,f,w=1,h=1,loop=false) {
  const g=new T.BufferGeometry(), pos=[], tc=[], index=[]
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
    const u=i/n,v=j/k
    const [x,y,z,a=u*w,b=v*h]=f(u,v,i,j)
    pos.push(x,y,z);tc.push(a,b)
    if(i===n||j===k)continue
    const l=i+(n+1)*j,r=l+n+1
    index.push(l,l+1,r,r,l+1,r+1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tc,2))
  g.setIndex(index)
  g.computeVertexNormals()
  if(loop){
    const normal=g.attributes.normal, a=new T.Vector3(),b=new T.Vector3()
    for(let j=0;j<=k;j++){
      const i=j*(n+1)
      a.fromBufferAttribute(normal,i).add(b.fromBufferAttribute(normal,i+n)).normalize()
      normal.setXYZ(i,a.x,a.y,a.z);normal.setXYZ(i+n,a.x,a.y,a.z)
    }
  }
  return mesh(p,m,g)
}

// Horizontal profile [radius, elevation]. The outer wall rises before the inner
// wall descends. A small nonzero core avoids degenerate triangles at the pole.
export function turn(p,m,x,y,z,profile,n=16) {
  let length=0
  const perimeter=pi*2*Math.max(...profile.map(([r])=>r))
  const dist=profile.map(([r,h],i)=>{
    if(i)length+=Math.hypot(r-profile[i-1][0],h-profile[i-1][1])
    return length
  })
  const obj=sheet(p,m,n,profile.length-1,(u,v,i,j)=>{
    const [r,h]=profile[j],q=Math.max(r,.00015)
    return [q*sin(tau*u),h,q*cos(tau*u),u*perimeter,dist[j]]
  },1,1,true)
  obj.position.set(x,y,z)
  return obj
}

export function disc(p,m,x,y,z,r,h,sides=16,r2=r) {
  return rod(p,m,x,y,z,x,y+h,z,r,r2,sides)
}
export function thinRing(p,m,x,y,z,r,tube,n=24){
  const geom=new T.TorusGeometry(r,tube,5,n)
  geom.rotateX(pi/2)
  return mesh(p,m,uv(geom),x,y,z)
}

// Rounded plan shape with separate corner and edge radii. Used on the maple
// writing arms, bent controller shells, chair seats, sink cutout and bun feet.
export function roundPlan(w,d,r) {
  const a=w*.5,b=d*.5,R=Math.min(r,a-.00001,b-.00001)
  const s=new T.Shape()
  s.moveTo(-a+R,-b)
  s.lineTo(a-R,-b);s.quadraticCurveTo(a,-b,a,-b+R)
  s.lineTo(a,b-R);s.quadraticCurveTo(a,b,a-R,b)
  s.lineTo(-a+R,b);s.quadraticCurveTo(-a,b,-a,b-R)
  s.lineTo(-a,-b+R);s.quadraticCurveTo(-a,-b,-a+R,-b)
  return s
}
export function slab(p,m,x,y,z,w,h,d,r=.03,b=.003,segments=4){
  b=Math.min(h*.4,b,r*.5)
  const s=roundPlan(w-b*2,d-b*2,r-b)
  return extrude(p,m,s,x,y,z,h,b,segments)
}
export function extrude(p,m,s,x,y,z,h,b=.002,segments=4) {
  const g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,
    bevelSegments:1,curveSegments:segments})
  g.translate(0,0,b-h/2)
  g.rotateX(-pi/2)
  return mesh(p,m,uv(g),x,y,z)
}

// Slightly crowned high-density foam, cut welt line, compressed lip and creases.
// Parameterize each cross section as a rounded rectangle with straight spans.
export function cushion(p,m,x,y,z,w,h,d,back=false,seed=0) {
  const r=back?.034:.029
  const g=group(p,'Sewn cushion',x,y,z)
  const len=back?h:d, thick=back?d:h
  const a=w/2-r,b=len/2-r,t=thick/2
  const corners=[]
  for(let k=0;k<4;k++) {
    const sa=k<2?1:-1, sb=k===0||k===3?1:-1
    for(let i=0;i<=3;i++){
      const theta=pi*(k+i/3)/2
      corners.push([a*sa,b*sb,sin(theta),cos(theta)])
    }
    for(let i=1;i<=5;i++){
      const f=1-i/3
      corners.push(k%2 ? [sa*a*f,sb*b,0,sb] : [sa*a,sb*b*f,sa,0])
    }
  }
  // Inner rings retain a small radius at each corner. Collapsing those four
  // samples onto one point gives long inverted triangles across the face.
  const rings=[[.0001,-t,.23],[.57,-t,.23],[1,-t,.23],[1,-t+.007,.69],[1,-t+r,.96],
    [1,t-r,1],[1,t-.011,.83],[1,t-.006,.62],[1,t-.002,.67],[1,t,.23],[.86,t+.004,.23],
    [.57,t+.008,.23],[.28,t+.009,.23],[.0001,t+.009,.23]]
  sheet(g,m,corners.length,rings.length-1,(u,v,i,j)=>{
    const [s,dy,c]=rings[j]
    const [cx,cz,nx,nz]=corners[i%corners.length]
    const flutter=.0011*sin(seed+tau*5*u+v*6)+.00055*sin(seed+tau*9*u)
    const radius=r*c+(j>=3&&j<=8?flutter:0)
    const px=(cx+radius*nx)*s,pz=(cz+radius*nz)*s
    const py=dy+(j>=3&&j<=8?flutter:0)+.0018*sin(px*8+seed)*cos(pz*5)
    return back?[px,-pz,py,px,-pz+py*.65]:[px,py,pz,px,-pz+py*.65]
  },1,1,true)
  return g
}

// Rumpled garments lie on the support at local Y=0. The centre is raised,
// creases follow arcs from the knot and a little exposed hem rolls underneath.
export function rumple(p,m,x,y,z,w,h,d,seed=1,n=24,layers=11){
  const g=group(p,'Gathered cloth',x,y,z)
  const profile=(u,v)=>{
    const a=tau*u
    const r=1-.9996*v+.102*sin(pi*v)
    const phi=a+.23*sin(4*v+seed)+.082*cos(3*a+6*v)
    const amp=sin(pi*v)**.68
    const fold=.13*sin(5*phi+seed)+.059*cos(7*phi-4*v)+.096*sin(3*phi-12*v)+.052*sin(23*v+2*a)
    const shape=.94+.10*sin(3*a+seed+v)+.052*sin(7*a+seed)+.034*cos(5*a+3*v)
    const dx=(1-r)*.23*sin(seed),dz=(1-r)*.27*cos(seed)
    const py=(.067+.794*Math.sqrt(1-r*r)+amp*fold+.045*sin(a*4+seed)*r)*h
    const s=r*shape
    return [w*.5*(s*sin(a)+dx),Math.max(.002,py),d*.5*(s*cos(a)+dz)]
  }
  sheet(g,m,n,layers,(u,v)=> {
    const [px,py,pz]=profile(u,v*v*(2-v))
    return [px,py,pz,px+.1*py,-pz+.13*py]
  },w,d,true)
  sheet(g,m,n,1,(u,v)=>{
    const [px,py,pz]=profile(u,0)
    return [px*(.95+.05*v),py*v,pz*(.95+.05*v)]
  },(w+d)*1.4,h*.1,true)
  return g
}

// A towel drapes over a horizontal lip, with pinched folds and a woven band.
// Anchor is the centre of the lip. Cloth hangs down +Z in front of the lip.
export function towel(p,x,y,z,w,drop,depth,yaw=0,color=0x51525b){
  const g=group(p,'Draped towel',x,y,z,yaw)
  const m=mat('terry',{color,side:T.DoubleSide})
  const profile=[[.012,-depth],[.013,-depth*.5],[.012,-.018],[.008,.006],
    [-.005,.016],[-drop*.22,.021],[-drop*.55,.027],[-drop*.8,.035],[-drop,.029]]
  function f(u,j){
    const [dy,dz]=profile[j],a=u*tau
    const wave=.014*sin(a*4+.2*j)+.007*cos(a*7)-.004*cos(a*11+.22*j)
    const fall=Math.max(0,-dy/drop)
    return [w*(u-.5)*(1+.046*fall),dy+fall*(.012*sin(2*a)+.018*cos(3.4*a))+.35*wave,
      dz+wave*(.1+Math.min(1,j/4))-.024*fall*fall*sin(a*1.2)]
  }
  sheet(g,m,38,profile.length-1,(u,v,i,j)=>f(u,j),w,depth+drop)
  for (const off of [.009,.017]){
    const points=Array.from({length:30},(_,i)=>{const [x,y,z]=f(i/29,8);return [x,y+off,z+.001]})
    pipe(g,mat('cotton',{color}),points,.0018,31,4)
  }
  return g
}

// Crimped snack and dry-good pouches. Geometry pinches at the heat seals, and
// the print follows the wrinkles via near-continuous parametric UVs.
export function pouch(p,x,y,z,w,h,d,color,accent,yaw=0,lean=0,seed=0){
  const g=group(p,'Crimped packet',x,y,z,yaw)
  const bag=group(g,'Gusset',0,Math.abs(sin(lean))*w*.507)
  bag.rotation.z=lean
  function section(u,v,lift=0){
    const a=u*tau,ends=.16+.84*Math.min(1, (1-v)*5, .6+v*4)
    const crease=sin(7*a-v*6+seed)+.8*cos(5*a+v*9)+.48*sin(4*a+v*17)
    return [w*.5*signed(sin(a),.70)*(.91+.042*crease+.14*v*v),
      Math.max(0,v*h+.009*v*cos(3*a+seed)),d*.5*signed(cos(a),.72)*ends*(1+.11*crease)+lift]
  }
  sheet(bag,mat('vinyl',{color,roughness:.53}),16,9,(u,v)=>section(u,v),w*2,h,true)
  for(const v of [.016,.983]) box(bag,mat('vinyl',{color}),0,v*h,0,w*1.03,.035*h,d*(v>.5?.15:.46),.001,1)
  for(let j=0;j<2;j++)sheet(bag,mat('paper',{color:j?accent:0xf1e2b5}),10,1,(u,v)=>{
    return section((u-.5)*(j?.112:.16),.639+.064*j+.025*v,.002)
  },w*.5,h*.025)
  for(const side of [1,-1]){
    const face=(u,v)=>section((u-.5)*.35+(side<0?.5:0),.22+v*.35,.002*side)
    sheet(bag,mat('paper',{color:side>0?accent:0xe8e0c9}),8,3,face,w*.83,h*.35)
  }
  return g
}
