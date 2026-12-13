import * as T from 'three'
import {block, box, group, mat, mesh, pipe} from '../kit.js'
import {sheet} from '../common/forms.js'
import {L} from '../layout.js'

const {sin, cos, abs, PI} = Math
const bell = t => Math.exp(-t*t)
const pinch = t => .42*bell(t+1.58)-bell(t)

// Millimetres above the floor, corner radius and relative dye density.
// The reinforced foot flares out under the load. Two turned edges frame
// the recessed coil just below the shoulder of the lid.
const profile = [
  [0,30,.63], [3,46,.74], [14,56,.82], [29,59,.94],
  [47,55,.81], [52,51,.56], [55,54,1.3], [66,55,1.08],
  [91,48,1], [108,37,.85], [121,45,1.04], [150,46,1],
  [194,41,1], [237,43,1], [272,38,.91], [303,43,1],
  [328,44,1], [351,49,1], [360,51,1.23], [364,46,.49],
  [368,46,.46], [369,48,1.66], [371,48,1.49], [372,46,.45],
  [376,46,.53], [379,52,1.32], [389,53,1.04], [407,52,1],
  [420,48,1.12], [428,38,1]
]

function outline(){
  const path=[]
  for(let k=0;k<4;k++){
    const x=k<2 ? 260.5 : -260.5, z=k===0||k===3 ? 379 : -379
    for(let i=0;i<=3;i++){
      const a=(k+i/3)*PI/2
      path.push([x,z,sin(a),cos(a)])
    }
    // More samples on the long face toward the closet door.
    const steps=[16,10,24,10][k]
    for(let i=1;i<steps;i++){
      const f=1-2*i/steps
      path.push(k%2 ? [x*f,z,0,Math.sign(z)] : [x,z*f,Math.sign(x),0])
    }
  }
  return path
}

function shell(g){
  const cloth=mat('denim',{color:0x22262d,roughness:.84,vertexColors:true})
  const path=outline(), n=path.length
  const colors=[], rim=[], base=[], zip=[]
  let length=0, height=0
  const side=sheet(g,cloth,n,profile.length-1,(u,v,i,j)=>{
    const [x,z,nx,nz]=path[i%n], [y,r,dye]=profile[j]
    const [a,b,c,d]=path[(i+n-1)%n]
    length=i ? length+Math.hypot(x-a+48*(nx-c),z-b+48*(nz-d)) : 0
    if(!i&&j)height+=Math.hypot(y-profile[j-1][0],r-profile[j-1][1])

    // Tension from the webbing pulls diagonally across the cheeks.
    // The lower folds bunch up at the corners while the zip sags as a unit.
    const s=z*nx-x*nz, phase=.019*x+.013*z
    const fold=13*pinch((s-77-.41*y)/28)+10*pinch((s+244-.26*y)/26)
      +12*pinch((s-308+.49*y)/24)+9*pinch((s+19+.92*y)/35)
    const loose=bell((y-209)/112)
    const wave=sin(phase+.019*y)+.54*cos(.035*z-.041*x+.023*y)
    const corner=bell((abs(x)-260.5)/73)*bell((abs(z)-379)/82)
    const slump=5*sin(phase)+2.3*cos(.031*x-.028*z)-4*corner
    const drape=loose*(fold+3.2*wave)-corner*4*bell((y-140)/73)
    const radius=y<=55 ? r-(1-corner)*(1.7+wave) :
      Math.min(58.5,r+drape+1.6*wave)
    const h=y+(y>=328 ? slump*Math.min(1,(428-y)/35) :
      Math.min(1,y/95)*(slump+loose*(8*wave+5*sin(.026*z+.011*x))))
    const px=(x+nx*radius)*.001, py=(h-428)*.001, pz=(z+nz*radius)*.001
    const rub=corner*(.38*bell((y-45)/41)+.21*bell((y-405)/35))
    const shade=dye*(1+.036*wave+.045*sin(phase+.033*y))+rub
    colors.push(shade+.13*rub,shade+.07*rub,shade)
    if(i<n){
      if(y===0)base.push([px,py,pz])
      if(y===428)rim.push([px,py,pz])
      if(y===369&&nx===-1)zip.push(new T.Vector3(px,py+.001,pz))
    }
    return [px,py,pz,length*.001,height*.001]
  },1,1,true)
  side.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  side.name='Gathered twill, bound base and recessed zipper'

  // Keep the load-bearing panel at local Y=0 right out to the rolled
  // shoulder. The near foil fold touches just 29 mm in from the outer edge.
  const pos=[],uv=[],index=[],tints=[]
  const normals=side.geometry.attributes.normal
  for(const ring of [base,rim]){
    const mid=pos.length/3, up=ring===rim
    const row=up ? normals.count-n-1 : 0
    for(let i=0;i<=n;i++)normals.setXYZ(row+i,0,up ? 1 : -1,0)
    pos.push(0,ring[0][1],0)
    uv.push(0,0)
    const shade=up ? .96 : .63
    tints.push(shade,shade,shade)
    ring.forEach(([x,y,z],i)=>{
      pos.push(x,y,z)
      uv.push(x,up ? -z : z)
      const k=3*(row+i)
      tints.push(colors[k],colors[k+1],colors[k+2])
      const a=mid+1+i,b=mid+1+(i+1)%n
      if(up)index.push(mid,a,b)
      else index.push(mid,b,a)
    })
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  mesh(g,cloth,geo).name='Packed lid and underside'
  return zip
}

function handle(g,side){
  // The tape turns into the two sewn ends. A little twist exposes the
  // lighter worn selvedge along the loose part of each hanging loop.
  const rail=new T.CatmullRomCurve3([
    [296,336,-190],[309,315,-190],[312,283,-188],[314,238,-169],
    [315,191,-122],[314,162,-63],[315,157,6],[315,169,75],
    [315,203,133],[314,251,171],[311,283,187],[309,315,190],[296,336,190]
  ].map(([x,y,z])=>new T.Vector3(x,y+side*6*sin(z*.024),z)))
  const section=[[-17,0],[-16,1.3],[-14,1.6],[-12,1.1],[12,1.1],
    [14,1.6],[16,1.3],[17,0],[15,-1.2],[-15,-1.2]]
  const arc=[0], length=rail.getLength()*.001
  for(let i=1;i<=section.length;i++){
    const [x,y]=section[i%section.length], [a,b]=section[i-1]
    arc.push(arc[i-1]+Math.hypot(x-a,y-b)*.001)
  }
  const colors=[], webbing=mat('wool',{color:0x16191e,roughness:.79,vertexColors:true})
  const strap=sheet(g,webbing,section.length,32,(u,v,i)=>{
    const s=rail.getUtoTmapping(v), p=rail.getPoint(s), t=rail.getTangent(s)
    const across=new T.Vector3(0,t.z,-t.y).normalize()
    const [w,d]=section[i%section.length]
    p.addScaledVector(across,w)
    p.x+=d+1.8*side*sin(4*PI*v)*w/17
    const fade=(abs(w)===14 ? 1.58 : abs(w)>14 ? .69 : 1)*(1+.24*bell((v-.49)/.16))
    colors.push(fade,fade,fade)
    return [side*p.x*.001,(p.y-428)*.001,side*p.z*.001,arc[i],length*v]
  },1,1,true)
  strap.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  strap.name='Dropped webbing handle'
}

function slider(g,zip){
  const i=Math.floor(zip.length*.4), p=zip[i]
  const tangent=zip[i+1].clone().sub(zip[i-1]).normalize()
  const pull=group(g,'Gunmetal zipper pull',p.x+.0018,p.y,p.z,Math.atan2(tangent.x,tangent.z))
  pull.rotation.x=-Math.asin(tangent.y)
  const metal=mat('steel',{color:0x777574,roughness:.43,metalness:.72})
  box(pull,metal,0,0,0,.005,.011,.017,.0017,1)
  pipe(pull,metal,[[-.002,0,-.005],[-.006,0,-.004],[-.006,0,.004],[-.002,0,.005]],.0013,7,5)
  pipe(pull,metal,[[-.004,.002,0],[-.005,-.002,-.003],[-.009,-.025,-.002],
    [-.009,-.029,.003],[-.009,-.025,.008],[-.005,-.002,.003],[-.004,.002,0]],.00145,16,5)
}

export function utilityBag(parent){
  const g=group(parent,'Soft storage case under foil',9.1485,L.levels.entry+.428,.576)
  slider(g,shell(g))
  for(const side of [-1,1])handle(g,side)
  block(g,0,-.214,0,.639,.428,.876)
  return g
}
