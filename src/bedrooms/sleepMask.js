import { CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three'
import { group, mat } from '../kit.js'
import { sheet } from '../common/forms.js'

const { abs, sin, cos, exp, sign, max, hypot } = Math
const nx = 14, nz = 32
const bell = x => exp(-x*x)

// Across the eyes from the lamp to the aisle. Cut the nose out of the
// door-facing edge only, leaving the opposite brow nearly straight.
function pad(i,j) {
  const u = sin(1.34*(2*i/nx-1))/sin(1.34)
  const t = 2*j/nz-1, v = .5*(t+sin(1.45*t)/sin(1.45))
  const end = max(0,(abs(v)-.55)/.45)**2
  const z = .101*v-.012*sign(v)*end*u*u
  const nose = bell((z+.001)/.019)
  const x = .003-.156*z+.047*u*(1-.28*end)
    -.033*nose*((1+u)/2)**2+.0014*sin(86*z+u)

  // The near cup bends over the enamel lip. The gathering at the bridge
  // pulls a diagonal valley and a pair of softer ridges across the face.
  const fall = -.014*max(0,(z-.072)/.029)**2
  const crease = (z-.012*u+.006)/.009
  const tuck = .0038*(1.7*crease**2-1)*bell(crease)
    -.003*bell((u+.66-.21*sin(6*v))/.16)*bell((v-.28)/.52)
  const seam = .0046+.0008*sin(12*v+2*u)+.0006*cos(9*u-6*v)+.0018*nose
  const fill = ((1-u*u)*(1-v**4))**.55
  const loft = .0158+tuck+.0013*sin(6*u-8*v)+.0008*cos(10*u+4*v)
  const top = fall+(seam+.00155)*(1-fill)+loft*fill
  const bottom = fall+.00005+(seam-.00175)*max(0,1-1.65*fill)**2
  return {x,z,top,bottom,mid:fall+seam}
}

// Roll the two cloth edges into one raised binding. The exposed crown
// has lost more of its dye than the compressed seam beside it.
function piping(g,edge) {
  const profile = [[0,-.0017,.55],[.0017,-.00165,.83],[.0026,-.0005,1],
    [.0027,.0011,1.22],[.00175,.00235,1.45],[.00037,.00216,.94],[0,.00155,.48]]
  const tint = [], n = edge.length, arc = [0]
  for(let i=0;i<n;i++){
    const a=edge[i], b=edge[(i+1)%n]
    arc.push(arc[i]+hypot(b.x-a.x,b.mid-a.mid,b.z-a.z))
  }
  const welt = sheet(g,mat('cotton',{color:0x39383b,vertexColors:true}),n,6,(u,v,i,j)=>{
    const p=edge[i%n], a=edge[(i+n-1)%n], b=edge[(i+1)%n]
    const dx=b.x-a.x, dz=b.z-a.z, [r,h,shade]=profile[j]
    const wear = .96+.11*sin(320*p.x+71*p.z)+.07*cos(474*p.z)
    const s = r*wear/hypot(dx,dz), c=shade*wear
    tint.push(c,c,c)
    return [p.x-s*dz,p.mid+h,p.z+s*dx,arc[i],.009*v]
  },1,1,true)
  welt.geometry.setAttribute('color',new Float32BufferAttribute(tint,3))
  welt.name = 'Worn cotton piping'
}

// Each knot gives the centre and the direction across the elastic. The
// band rolls onto its edge as it leaves the top, then hangs in a loose U.
function elastic(g) {
  const knots = [
    [.013,.008,-.093,-1,0,0],[.011,.020,-.099,-.3,.5,1],
    [-.005,.024,-.100,0,0,1],[-.025,.017,-.084,.8,0,1],
    [-.035,.010,-.060,1,.1,.3],[-.037,.013,-.034,1,.2,0],
    [-.043,.0113,-.010,1,.3,.2],[-.047,.012,.023,1,.2,0],
    [-.048,.0115,.050,1,.4,0],[-.050,.0124,.068,1,.7,.2],
    [-.053,.009,.085,1,.5,.55],[-.054,-.020,.092,.5,0,1],
    [-.052,-.044,.090,.2,0,1],[-.0465,-.057,.087,0,0,1],
    [-.0375,-.064,.089,-.3,0,1],[-.026,-.063,.092,-.4,0,1],
    [-.018,-.055,.095,-.6,0,1],[-.015,-.039,.098,-.8,0,1],
    [-.014,-.022,.101,-1,0,.25],[-.012,-.009,.099,-1,0,0],
    [-.013,-.003,.096,-1,0,0]
  ]
  const path = new CatmullRomCurve3(knots.map(k=>new Vector3(...k)))
  const section = [[-.007,0],[-.006,-.001],[0,-.00125],[.006,-.001],
    [.007,0],[.006,.001],[0,.00135],[-.006,.001]]
  const rows = [], steps = (knots.length-1)*3
  let length=0
  for(let j=0;j<=steps;j++){
    const i=Math.min(Math.floor(j/3),knots.length-2), t=j/steps
    const p=path.getPoint(t), tangent=path.getTangent(t)
    const across=new Vector3().fromArray(knots[i],3)
      .lerp(new Vector3().fromArray(knots[i+1],3),j/3-i)
    const normal=new Vector3().crossVectors(tangent,across).normalize()
    across.crossVectors(normal,tangent)
    if(j) length+=p.distanceTo(rows[j-1].p)
    rows.push({p,across,normal,length})
  }
  sheet(g,mat('denim',{color:0x1b191e,roughness:.84}),8,steps,(u,v,i,j)=>{
    const {p,across,normal,length}=rows[j], [w,h]=section[i%8]
    const point=p.clone().addScaledVector(across,w).addScaledVector(normal,h)
    return [...point,.032*u,length]
  },1,1,true).name='Draped elastic'
}

export function sleepMask(parent,id) {
  if(id!=='D') return
  const g=group(parent,'Black sleep mask · D',.620,.655,1.390)
  const cloth=mat('cotton',{color:0x242125,roughness:.88})
  const rows=Array.from({length:nz+1},(_,j)=>Array.from({length:nx+1},(_,i)=>pad(i,j)))
  sheet(g,cloth,nx,nz,(u,v,i,j)=>{
    const {x,z,top}=rows[nz-j][i]
    return [x,top,z,x,-z]
  }).name='Folded eye pads'
  sheet(g,cloth,nx,nz,(u,v,i,j)=>{
    const {x,z,bottom}=rows[j][i]
    return [x,bottom,z,x,z]
  }).name='Compressed lining'
  const edge=[]
  for(let i=0;i<nx;i++) edge.push(rows[nz][i])
  for(let j=nz;j>0;j--) edge.push(rows[j][nx])
  for(let i=nx;i>0;i--) edge.push(rows[0][i])
  for(let j=0;j<nz;j++) edge.push(rows[j][0])
  piping(g,edge)
  elastic(g)
  return g
}
