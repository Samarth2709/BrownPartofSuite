import * as T from 'three'
import { group, mat, mesh, ball, block, rod } from '../kit.js'
import { tau } from '../common/forms.js'
import { L } from '../layout.js'

// Dimensions within the upholstery patterns are in mm. +Z faces the hall.
const { abs, cos, sin, exp, hypot, sign, sqrt } = Math
const bell = t => exp(-t*t)
const depth = .977
const buttons = [[-75,-75],[-75,75],[75,-75],[75,75]]

// A broad depression in the foam and a tighter gather in the skin. Two
// pressed lines run between the buttons and fade into the front roll.
function seat(x,z) {
  const a=abs(x), b=abs(z)
  const u=Math.max(0,(a-186)/38), v=Math.max(0,(b-186)/38)
  const edge=1-sqrt((1-u*u)*(1-v*v))
  const crease=bell((a-75-1.4*sin(z*.049))/5.4)*bell(z/176)
  let y=414-4.2*((a/224)**2+(b/224)**2)-27*edge
    +.53*cos(.022*x+.031*z)-.41*sin(.044*z-.019*x)
    -2.4*crease-1.25*bell((b-75)/6)*bell(x/158)
  let tint=1-.095*crease
  for(const [cx,cz] of buttons) {
    const dx=x-cx, dz=z-cz, r=hypot(dx,dz)
    const fold=bell((dx+.63*dz*sign(cx*cz))/5.5)*bell(r/31)
    y-=13*bell(r/40)+6.5*bell(r/16)+1.9*fold
    tint-=.21*bell(r/20)+.08*fold
  }
  // Draw the leather in at the mitre. A little dye has worn off the
  // raised lips, more on the two corners nearest the walking path.
  const corner=u*v
  const wear=(u+v)*(.056+.032*sin(x*.046+z*.02))+.075*corner
  return [x-sign(x)*8.4*u*v*v, y-2.4*corner, z-sign(z)*8.4*v*u*u,
    tint+wear+.025*sin(.073*x)*cos(.056*z)]
}

// Keep common vertices across the rolled edge of the lid. The two pattern
// pieces have different UV layouts, each following the stretched leather.
function panel(parent,name,color,roughness) {
  const positions=[],uv=[],colors=[],index=[]
  function add(x,y,z,tint,u,v) {
    positions.push(x*.001,y*.001,z*depth*.001)
    uv.push(u*.0024,v*.0024)
    colors.push(tint, tint+(tint-1)*.13, tint+(tint-1)*.19)
    return positions.length/3-1
  }
  function join(low,high) {
    for(let i=0;i<low.length-1;i++) {
      index.push(low[i],low[i+1],high[i], high[i],low[i+1],high[i+1])
    }
  }
  function cap(ring,y,up=false) {
    const c=add(0,y,0,.74,0,0)
    const rim=ring.slice(0,-1).map(i=>{
      const x=positions[i*3]*1000,z=positions[i*3+2]*1000/depth
      return add(x,y,z,.74,x,up?-z:z)
    })
    if(!up) rim.reverse()
    for(let i=0;i<rim.length;i++) index.push(c,rim[i],rim[(i+1)%rim.length])
  }
  function finish() {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(index)
    g.computeVertexNormals()
    const leather=mat('vinyl',{color,roughness,metalness:0,vertexColors:true})
    mesh(parent,leather,g).name=name
    return g
  }
  return {add,join,cap,finish}
}

// Short lengths of thread stand just proud of the boxing. Interpolate
// directly on the front triangles so the stitch line follows the gathers.
function stitches(parent,g,ring) {
  const p=g.attributes.position,positions=[],index=[],uv=[]
  for(let i=1;i<ring.length;i++) {
    const a=new T.Vector3().fromBufferAttribute(p,ring[i-1])
    const b=new T.Vector3().fromBufferAttribute(p,ring[i])
    const length=a.distanceTo(b), n=Math.round(length/.0062)
    const normal=new T.Vector3(a.z-b.z,0,b.x-a.x).normalize()
    for(let j=0;j<n;j++) {
      const start=positions.length/3
      for(const t of [.15,.85]) for(const h of [-1,1]) {
        const q=a.clone().lerp(b,(j+t)/n).addScaledVector(normal,.00036)
        positions.push(q.x,q.y+h*.00038,q.z)
        uv.push(length*t/n,h*.00038)
      }
      index.push(start,start+2,start+1, start+1,start+2,start+3)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  mesh(parent,mat('cotton',{color:0x74534a}),geo).name='Tonal saddle stitch'
}

function lid(parent) {
  const skin=panel(parent,'Tufted seat and turned edge',0x503633,.49)
  const half=[20,38,52,63,70,75,80,87,98,118,142,166,186,199,210,218,222,224]
  const axis=[...half.map(t=>-t).reverse(),0,...half]
  const grid=axis.map(z=>axis.map(x=>skin.add(...seat(x,-z),x,z)))
  const n=axis.length-1, rim=[]
  for(let j=1;j<=n;j++) skin.join(grid[j-1],grid[j])
  for(let i=0;i<n;i++) rim.push(grid[0][i])
  for(let i=0;i<n;i++) rim.push(grid[i][n])
  for(let i=0;i<n;i++) rim.push(grid[n][n-i])
  for(let i=0;i<n;i++) rim.push(grid[n-i][0])
  const loop=row=>[...row,row[0]]
  let upper=loop(rim), seam
  // Height, radial allowance, distance along the turned edge and tint.
  for(const [h,allowance,run,tint] of [
    [371,3,12,1],[357,3.2,26,1.06],[351,2,32,.97],
    [346,-2,39,.80],[344,-11,49,.64]
  ]) {
    const lower=loop(rim.map(i=>{
      const x=axis[i%(n+1)],z=-axis[Math.floor(i/(n+1))]
      const [a,,b]=seat(x,z)
      const dx=sign(x)*Math.max(0,abs(x)-186),dz=sign(z)*Math.max(0,abs(z)-186)
      const len=hypot(dx,dz),nx=dx/len,nz=dz/len
      const pinch=bell((abs(x)-abs(z))/3.4)
      const r=allowance-2.5*pinch+.53*sin(.078*x+.053*z+.08*h)
      const y=h+(h===344?0:.55*sin(.032*x-.055*z)-1.25*pinch)
      return skin.add(a+nx*r,y,b+nz*r,tint-.21*pinch,a+run*nx,-b-run*nz)
    }))
    if(h===357) seam=lower
    skin.join(lower,upper)
    upper=lower
  }
  skin.cap(upper,344)
  stitches(parent,skin.finish(),seam)
  const covered=mat('vinyl',{color:0x472d2b,roughness:.425,metalness:0})
  for(const [x,z] of buttons) {
    const y=seat(x,z)[1]+5
    ball(parent,covered,x*.001,y*.001,z*.001*depth,.0118,.0056,.0118,10).name='Covered button'
  }
}

function base(parent) {
  const skin=panel(parent,'Folded leatherette panels',0x462e29,.545)
  const path=[]
  for(let k=0;k<4;k++) {
    const angle=tau*k/4,c=cos(angle),s=sin(angle)
    function point(x,z,t,fold) {
      path.push([x*c+z*s,z*c-x*s,sin(angle+t),cos(angle+t),fold])
    }
    for(const x of [-207,-202,-189,-162,-105,-38,31,98,158,188,201,207]) point(x,207,0,0)
    for(const degrees of [15,32,40,48,57,74]) {
      point(207,207,degrees*tau/360,degrees===48?1:degrees===40?.4:0)
    }
  }
  // Round under the bottom board and tuck back under the removable lid.
  // A little slack gathers above the hem and pulls into the corner darts.
  const rows=[[27,5],[29,12],[34,17],[43,19],[56,19],[79,18.5],
    [131,19],[210,20],[266,19],[304,19],[323,19],[334,18],[340,15],[343,10],[345,4]]
  let prior
  const cut=[]
  for(const [y,r] of rows) {
    let distance=0,last
    const ring=[...path,path[0]].map(([x,z,nx,nz,fold])=>{
      const a=x+nx*r,b=z+nz*r,t=.055*x-.078*z
      const end=bell((y-49)/33)+bell((y-318)/31)
      const wrinkle=.78*sin(t+y*.035)+.51*cos(.076*y+.042*z+.023*x)
      const pull=fold*(.76+.24*cos(.052*y+t))
      const change=r<=5?0:wrinkle*(.43+.67*end)-3.1*pull
      const px=a+nx*change,pz=b+nz*change
      if(last) distance+=hypot(px-last[0],pz-last[1])
      last=[px,pz]
      const wear=end*(.05+.044*sin(.078*x-.097*z))+.048*abs(nx*nz)
      return skin.add(px,y,pz,1+wear-.23*pull-.29*bell((y-345)/8),distance,y)
    })
    if(prior) skin.join(prior,ring)
    else skin.cap(ring,y)
    cut.push([ring[0],ring.at(-1)])
    prior=ring
  }
  skin.cap(prior,345,true)
  const normal=skin.finish().attributes.normal
  for(const [i,j] of cut) {
    const v=new T.Vector3().fromBufferAttribute(normal,i)
      .add(new T.Vector3().fromBufferAttribute(normal,j)).normalize()
    for(const id of [i,j]) normal.setXYZ(id,v.x,v.y,v.z)
  }
}

export function buildOttoman(parent) {
  const g=group(parent,'Entrance · brown leather ottoman',6.844,L.entry.y,.37)
  base(g)
  lid(g)
  const foot=mat('walnut',{color:0x32211d,roughness:.41})
  for(const x of [-.178,.178]) for(const z of [-.173,.173]) {
    rod(g,foot,x,.003,z,x,.029,z,.023,.029,10)
    rod(g,'rubber',x,0,z,x,.004,z,.021,.022,10)
  }
  block(g,0,.208,0,.46,.416,.45)
  return g
}
