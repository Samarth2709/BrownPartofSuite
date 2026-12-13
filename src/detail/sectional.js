import * as T from 'three'
import { group, mesh, box, mat, block } from '../kit.js'
import { pi, disc } from '../common/forms.js'

const { sin, cos, abs, exp, min, hypot } = Math
const bell = (x, w) => exp(-(x*x)/(w*w))
const cloth = mat('navy',{color:0x304461,roughness:.96,vertexColors:true})
const frame = mat('navy',{color:0x293953,roughness:.94})
const lacquer = mat('maple',{color:0xdbb27e,roughness:.156,vertexColors:true})
const legWood = mat('oak',{color:0xcc9154,roughness:.35})

// Sweep a rounded rectangle from its underside to its face. The boxing
// unwraps as one strip. The upper panel has its own grain and a grid for
// the spring of the foam. Keep normals continuous across both pattern cuts.
function cover(width, depth, radius, nx, nz, arcs, profile, shape, fabricOffset=0) {
  const a=width/2-radius, b=depth/2-radius
  const points=[], uv=[], colors=[], index=[], copies=[]
  function vertex([x,y,z,tint=1],u,v) {
    points.push(x,y,z)
    // The coarse slubs run down the back and over the front of the seat.
    if(fabricOffset) uv.push(-v+fabricOffset,u+fabricOffset*.6)
    else uv.push(u,v)
    colors.push(tint,tint,tint)
    return points.length/3-1
  }
  function copy(i,u,v) {
    const j=vertex([points[3*i],points[3*i+1],points[3*i+2],colors[3*i]],u,v)
    copies.push([i,j])
    return j
  }
  const grid=(i,j)=>i+j*(nx+1)
  const x=i=>{
    const t=2*i/nx-1
    return a*(fabricOffset ? t+.32*t*(1-t*t) : t)
  }
  const z=j=>b*(1-2*j/nz)
  const outline=[]
  function corner(i,j,q) {
    for(let k=0;k<arcs;k++) {
      const theta=(q+k/arcs)*pi/2
      outline.push([i,j,sin(theta),cos(theta)])
    }
  }
  for(let i=0;i<nx;i++) outline.push([i,0,0,1])
  corner(nx,0,0)
  for(let j=0;j<nz;j++) outline.push([nx,j,1,0])
  corner(nx,nz,1)
  for(let i=nx;i>0;i--) outline.push([i,nz,0,-1])
  corner(0,nz,2)
  for(let j=nz;j>0;j--) outline.push([0,j,-1,0])
  corner(0,0,3)
  const n=outline.length
  const edge=outline.map(([i,j,dx,dz])=>[x(i)+radius*dx,z(j)+radius*dz])
  const along=[0]
  for(let k=0;k<n;k++){
    const [s,t]=edge[k], [u,v]=edge[(k+1)%n]
    along.push(along[k]+hypot(u-s,v-t))
  }
  let first,last,across=0
  for(const [row,[inset,h,pull=0,tint=1]] of profile.entries()){
    if(row) across+=hypot(inset-profile[row-1][0],h-profile[row-1][1])
    const loop=outline.map(([i,j,dx,dz],k)=>{
      const px=x(i)+(radius-inset)*dx, pz=z(j)+(radius-inset)*dz
      return vertex(shape(px,h,pz,dx,dz,pull,tint),along[k],across)
    })
    loop.push(copy(loop[0],along[n],across))
    if(last)for(let k=0;k<n;k++){
      index.push(last[k],last[k+1],loop[k], loop[k],last[k+1],loop[k+1])
    }
    first??=loop
    last=loop
  }
  // The underside is taut against the frame. The flat tablet uses the
  // same fan on top to keep the grain straight through the rounded ends.
  function face(loop,top) {
    const rim=loop.slice(0,n).map(i=>copy(i,points[i*3],(top?-1:1)*points[i*3+2]))
    const [,h,pull=0,tint=1]=profile.at(top?-1:0)
    if(!top || nz===1){
      const middle=shape(0,h,0,0,0,pull,tint)
      const center=vertex(middle,middle[0],(top?-1:1)*middle[2])
      for(let k=0;k<n;k++){
        const s=rim[k],t=rim[(k+1)%n]
        index.push(center,top?s:t,top?t:s)
      }
      return
    }
    const offset=points.length/3
    for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++){
      vertex(shape(x(i),h,z(j),0,0,pull,tint),x(i),-z(j))
      if(i===nx || j===nz) continue
      const s=offset+grid(i,j),t=s+nx+1
      index.push(s,s+1,t, t,s+1,t+1)
    }
    const inner=outline.map(([i,j])=>offset+grid(i,j))
    for(let k=0;k<n;k++){
      const l=(k+1)%n
      index.push(rim[k],rim[l],inner[k])
      if(inner[k]!==inner[l])index.push(inner[k],rim[l],inner[l])
    }
  }
  face(first,false)
  face(last,true)

  // Angle weighting prevents a broad panel triangle from flattening a
  // millimetre welt or a corner fan from leaving a diagonal in the finish.
  const pos=new T.Float32BufferAttribute(points,3)
  const normals=new T.BufferAttribute(new Float32Array(points.length),3)
  const a0=new T.Vector3(),e=new T.Vector3(),f=new T.Vector3(),normal=new T.Vector3()
  const add=(i,v,s=1)=>normals.setXYZ(i,normals.getX(i)+v.x*s,normals.getY(i)+v.y*s,normals.getZ(i)+v.z*s)
  for(let k=0;k<index.length;k+=3){
    const i=index[k],j=index[k+1],l=index[k+2]
    a0.fromBufferAttribute(pos,i)
    e.fromBufferAttribute(pos,j).sub(a0)
    f.fromBufferAttribute(pos,l).sub(a0)
    normal.crossVectors(e,f).normalize()
    const alpha=e.angleTo(f),beta=e.negate().angleTo(f.add(e))
    add(i,normal,alpha)
    add(j,normal,beta)
    add(l,normal,pi-alpha-beta)
  }
  for(const [i,j] of copies)add(i,normal.fromBufferAttribute(normals,j))
  for(const [i,j] of copies)normals.copyAt(j,normals,i)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',pos)
  geo.setAttribute('normal',normals)
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(index)
  geo.normalizeNormals()
  return geo
}

// Inset, height, fraction of crown displacement, and relative yarn tone.
// The bottom bead flattens onto the deck. The drawn-in top seam and the
// cord above it follow the same compressed edge as the centre of the pad.
const seatEdge=[
  [.025,.309],[.012,.310],[.005,.314],[.002,.324,.08],
  [.0005,.345,.24],[0,.393,.55],[.0012,.428,.89],
  [.0032,.439,1],[.0045,.442,1,.83],[.0035,.444,1,.99],
  [.0045,.446,1,1.05],[.008,.450,1],[.016,.454,1],[.028,.4555,1]
]

function seat(p,x,z,w,depth,seed,load) {
  const half=w/2, d=depth/2
  const throwSeat=load==='throw', gameSeat=load==='pads'
  const geometry=cover(w,depth,.041,10,9,4,seatEdge,(u,h,v,du,dv,pull,tint)=>{
    const side=(abs(u)/(half-.013))**7
    const end=(abs(v)/(d-.015))**5
    const front=v>0
    // The rear of the pad rolls down into the back. Keep the fleece and
    // both sets of controller triggers bedded into the actual crown.
    const slope=throwSeat ? .005 : front ? .006 : .010
    let rise=.007+.009*v-.008*side-slope*end
    if(throwSeat){
      rise-=.0016*bell(u+.012,.32)*bell(v+.048,.22)
    }else if(gameSeat){
      rise-=.0023*bell(u-.103,.15)*bell(v-.1,.115)
    }else{
      rise-=(load==='pillow' ? .0036 : .0052)*bell(u+.044*cos(seed),.15)*bell(v+.035,.158)
      rise+=.00125*sin(13*u+seed)*cos(v*11-seed)
    }
    // Short pulls turn up from the front corners. Their crests wander
    // sideways as the fabric passes over the cord onto the sitting face.
    const seam=bell(h-.444,.052), corner=bell(abs(u)-half+.052,.071)
    const phase=83*u+seed*7+32*(v-d)+17*(h-.44)
    const draw=half-abs(u)-.045+.28*(h-.44)+.32*(v-d)
    const pleat=.0012*bell(draw-.017,.014)-.002*bell(draw,.012)
    const tuck=corner*bell(v-d,.078)*(.0018*sin(phase)+.0007*cos(phase*1.86)+pleat)
    const ripple=.0008*sin(24*u+11*v+seed)+.0005*cos(46*v-8*u+seed*3)
    const roll=(ripple+tuck)*seam
    const y=h+pull*(rise+.62*ripple+tuck)
    const nap=.026*sin(phase)*corner*seam+.022*sin(13*u+seed)*cos(9*v-2*seed)
    return [u+du*roll,y,v+dv*roll,tint*(1+nap)]
  },seed*.047)
  mesh(p,cloth,geometry,x,0,z).name='Boxed seat · corded edge'
}

// A single upholstered back per run. In pattern coordinates +Y points
// towards the sitter and +Z goes down. The outside continues to the feet.
const backEdge=[
  [.030,-.361],[.014,-.359],[.005,-.352],[.001,-.341],
  [0,-.314,.12],[.001,-.235,.66],[.003,-.205,.94],
  [.006,-.194,1],[.008,-.191,1,.88],[.0075,-.189,1,1.025],
  [.011,-.184,1],[.021,-.178,1],[.036,-.175,1]
]
function back(p,x,z,w,yaw,seed,pads=false) {
  const geometry=cover(w,.781,.052,Math.ceil(w/.067),11,4,backEdge,(u,h,v,du,dv,pull,tint)=>{
    const top=bell(v+.39,.092), low=bell(v-.036,.102)
    const tension=sin(9*u+seed)*.0016+cos(21*u-6*v+seed)*.0009
    const gather=top*(.0014*sin(43*u+seed*5-16*v)+.0007*cos(76*u+12*v))
    const end=bell(abs(u)-w*.5,.071)
    const swell=(.008+.007*low-.009*end-.008*top+.074*min(v,.04))
    const press=pads ? .004*bell(u-w/3,.109)*bell(v+.018,.066) : 0
    const face=h+pull*(swell+tension+gather-press-.003*bell(v+.21,.108)*cos(10*u+seed))
    const drift=(tension+gather)*(.36+.64*pull)
    return [u+du*drift,face,v+dv*drift,tint*(1+gather*15+.018*sin(17*u+seed)*low)]
  },seed*.031)
  const rest=mesh(p,cloth,geometry,x,.45,z)
  rest.rotation.order='YXZ'
  rest.rotation.y=yaw
  rest.rotation.x=pi/2
  rest.name='Upholstered back · lumbar roll'
}

function feet(g,x,z) {
  for(const i of [-1,1])for(const j of [-1,1]){
    box(g,legWood,x*i,.041,z*j,.069,.061,.069,.004,1)
    disc(g,'rubber',x*i,0,z*j,.025,.013,8,.027)
  }
}

// Round-over on both sides of the varnished maple cap. Keep grain along
// the long dimension and darken the exposed edge beneath the finish.
const tabletEdge=[
  [.006,-.0115,0,.74],[.0025,-.011,0,.76],[.0006,-.009,0,.79],
  [0,-.006,0,.81],[0,.006,0,.85],[.0006,.0086,0,.89],
  [.002,.0103,0,.96],[.004,.01125],[.006,.0115]
]
function tabletArm(g,arm,side) {
  // The two-seat return has a shorter and slightly higher writing surface.
  const raised=side>0?.016:0
  const width=side>0?.184:.191
  const upholstery=cover(.132,.705,.031,2,8,3,[
    [.022,.06],[.009,.062],[.003,.07],[.001,.099],[.001,.276],
    [0,.366],[.001,.485],[.002,.578],[.005,.599],[.014,.609],[.022,.611]
  ],(u,h,v,du,dv)=>{
    const tuck=bell(h-.56,.077)*bell(v-.321,.087)
    const pull=.001*sin(16*v+9*h)+.0014*tuck*cos(55*h+23*v)
    return [u+du*pull,h+raised*(h-.06)/.551,v+dv*pull,.96]
  },side*.069)
  mesh(g,cloth,upholstery,arm,0,.004).name='Padded end panel'
  const board=cover(side>0?.707:.743,width,.077,6,1,8,tabletEdge,(u,h,v,du,dv,pull,tint)=>{
    // The inboard edge eases into the width of the arm at the backrest.
    const taper=T.MathUtils.smoothstep(u,-.18,.17)
    return [u,h,v+side*.021*taper*(.5-side*v/width),tint]
  })
  const cap=mesh(g,lacquer,board,arm+side*.012,.618+raised,side>0?.001:.011)
  cap.name='Maple writing arm'
  cap.userData.glossField=[.021,.138]
  cap.userData.clearFinish=1
  cap.rotation.y=pi/2
}

function sofaRun(p,x,z,yaw,count,len,side,seed){
  const g=group(p,'Maple tablet arm · '+count+' seats',x,0,z,yaw)
  const end=.134,span=len-end,mid=-side*end/2
  block(g,0,.415,0,len,.825,.74)
  feet(g,len/2-.078,.292)
  box(g,frame,mid,.191,.06,span-.003,.262,.599,.014,3)
  back(g,mid,0,span,0,seed,count===3)
  for(let i=0;i<count;i++){
    const load=count===2?'pillow':['throw','empty','pads'][i]
    seat(g,mid+span*((i+.5)/count-.5),.087,span/count-.001,.548,seed+i,load)
  }
  tabletArm(g,side*span/2,side)
}

export function sectional(parent,f) {
  const p=group(parent,'Sectional · three, corner and two',f.x,0,f.z)
  const depth=f.depth
  sofaRun(p,depth+f.long/2+.009,-depth/2,pi,3,f.long,-1,5)
  sofaRun(p,depth/2,-depth-f.short/2-.009,pi/2,2,f.short,1,3)
  const c=group(p,'Corner unit',depth/2,0,-depth/2)
  block(c,0,.412,0,depth,.823,depth)
  feet(c,.297,.295)
  box(c,frame,.056,.191,-.056,.607,.262,.607,.014,3)
  seat(c,.088,-.088,.548,.548,2)
  back(c,0,0,.724,pi/2,1)
  back(c,.073,0,.578,pi,2)
  return p
}
