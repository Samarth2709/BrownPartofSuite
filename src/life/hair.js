import * as T from 'three'
import {mat,mesh} from '../kit.js'
import {seeded,tau} from '../common/forms.js'
import {V,ease,mix} from './rig.js'

const {sin,cos,abs,min,max,PI}=Math

// A 36 x 76 mm repeat. The long axis runs from root to tip on every
// curl. Several fine fibres wander together within each broader highlight.
function fibres(){
  const w=256,h=128,rng=seeded(237),height=new Float32Array(w*h)
  const noise=Array.from({length:w},()=>rng()-.5)
  const sample=(x,mask=255)=>{
    const i=Math.floor(x)
    return mix(noise[i&mask],noise[(i+1)&mask],x-i)
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=tau*i/w,v=tau*j/h
    const x=i+2.5*sin(v+3*u)+1.1*sin(2*v-5*u)+.33*sin(4*v+11*u)
    height[j*w+i]=.57*sample(x)+.31*sample(x*.5+13+.45*cos(v*3+u*7),127)
      +.14*sin(21*u+.8*sin(4*u+v))+.09*cos(43*u+v+.6*sin(9*u-v))
  }
  const relief=new Uint8ClampedArray(w*h*4),finish=new Uint8ClampedArray(w*h*2)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=i+j*w,t=height[k]
    const dx=height[j*w+(i+1)%w]-height[j*w+(i+w-1)%w]
    const dy=height[(k+w)%height.length]-height[(k+height.length-w)%height.length]
    const s=127/Math.hypot(dx,.24*dy,1)
    relief.set([128-s*dx,128-s*.24*dy,128+s,255],4*k)
    finish.set([214+109*t,221-57*t],2*k)
  }
  function texture(data,format){
    const map=new T.DataTexture(new Uint8Array(data.buffer),w,h,format)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.repeat.set(1/.036,1/.076)
    map.generateMipmaps=true
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
    map.anisotropy=4;map.needsUpdate=true
    return map
  }
  const grain=texture(finish,T.RGFormat)
  return mat(0x281a13,{vertexColors:true,roughness:.69,normalMap:texture(relief,T.RGBAFormat),
    aoMap:grain,roughnessMap:grain})
}

// Horizontal sections in head-local mm, from inside the cap down into the
// neck. Height, half width, rear and front limits, depth at the temples.
const sections=[
  [    55,  77,-103,  87, 2],
  [    32,  85,-114,  93, 5],
  [    12,  85,-116,  95, 9],
  [    -8,81.8,-116,96.3,14],
  [ -28.1,81.1,-113,95.9,14],
  [   -48,77.8,-105,92.5,14],
  [ -66.5,70.5, -96,85.6,14],
  [   -83,60.4, -84,75.5,14],
  [ -96.5,48.0, -70,62.8,14],
  [-106.6,33.4, -57,47.9,14],
  [  -113,17.6, -39,31.8,14],
  [-115.4,   4, -18,  16,14]
]
function scalp(a,y,lift=0){
  let i=1
  while(i<sections.length-1 && y<sections[i][0])i++
  const hi=sections[i-1],lo=sections[i],t=(y-hi[0])/(lo[0]-hi[0])
  const s=sin(a),c=cos(a),z=mix(hi[4],lo[4],t)
  const k=c>0?2:3
  const fullness=9*ease(.02,.43,c)*ease(46,10,y)*ease(-115,-78,y)
  return V((mix(hi[1],lo[1],t)+fullness+lift)*s,y,z-(abs(mix(hi[k],lo[k],t)-z)+lift)*c)
}

// One indexed buffer for all the sweeps. Each has a single vertex at
// either end and a split UV seam on its underside.
function sweeps(){
  const pos=[],uv=[],color=[],ix=[],seams=[]
  function point(p,u,v,shade,warm=0){
    pos.push(p.x*.001,p.y*.001,p.z*.001)
    uv.push(u*.001,v*.001)
    color.push(shade*(1+warm),shade,shade*(1-.7*warm))
    return pos.length/3-1
  }
  function add(n,root,rings,tip){
    let prev=root
    for(const row of rings){
      const start=pos.length/3
      for(let j=0;j<=n;j++)point(...row(j/n))
      seams.push([start,start+n])
      for(let j=0;j<n;j++){
        if(prev===root)ix.push(root,start+j+1,start+j)
        else ix.push(prev+j,prev+j+1,start+j,start+j,prev+j+1,start+j+1)
      }
      prev=start
    }
    const last=point(...tip)
    for(let j=0;j<n;j++)ix.push(prev+j,prev+j+1,last)
  }
  function build(p,m,name){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(ix);g.computeVertexNormals()
    const normal=g.attributes.normal
    for(const [a,b] of seams){
      const n=V().fromBufferAttribute(normal,a).add(V().fromBufferAttribute(normal,b)).normalize()
      normal.setXYZ(a,n.x,n.y,n.z);normal.setXYZ(b,n.x,n.y,n.z)
    }
    mesh(p,m,g).name=name
  }
  return {point,add,build}
}

function foundation(p,m){
  const base=sweeps()
  const rows=sections.map(([y])=>u=>{
    const a=tau*((u%1)-.5),s=cos(a)
    const ripple=sin(13*a+y*.042)+.5*sin(21*a-y*.071)
    const relief=ease(-.1,.38,s)*ease(33,2,y)*ease(-110,-66,y)
    const q=scalp(a,y,relief*ripple)
    const light=.52+.10*relief*ripple+.14*ease(25,-20,y)
    return [q,u*576+3*sin(5*a+y*.083),55-y,light]
  })
  base.add(48,base.point(V(0,92,0),288,-37,.4),rows,[V(0,-116,7),288,171,.4])
  base.build(p,m,'Dark brown underlayer')
}

let material
export function hair(p){
  const m=material??=fibres(),locks=sweeps(),rng=seeded(804)
  foundation(p,m)
  const signed=()=>rng()*2-1
  function lock(a,start,end,width,ear,fork){
    const phase=tau*rng(),bend=(.061+.057*rng())*(rng()<.5?1:-1)*(1-.28*ease(.86,1.21,abs(a)))
    const drift=ear?-.11*Math.sign(a):.13*signed()-.074*sin(2*a)
    const turn=4.4+2*rng(),rise=ear?4:4+4*rng()
    const warm=.093*signed(),tone=.88+.39*rng()
    function sweep(fine){
      const spread=signed(),widthScale=fine ? .115+.17*rng() : 1
      const count=fine?6:8,points=[],angles=[]
      const u=36*rng(),v=76*rng(),length=start-end+(fine?9*spread:0)
      let arc=0
      for(let i=0;i<=count;i++){
        const t=i/count,y=start-length*t
        const curl=phase+turn*t
        const theta=a+drift*t+bend*sin(curl)*(.55+.55*t)+(fine ? spread*(.012+.103*t) : 0)
        const lift=-6+ease(0,.5,t)*(6+rise+3.2*cos(curl)+(fine?3:0))
        const q=scalp(theta,y,lift)
        // The cushions press the hair down behind the ears.
        const cup=Math.hypot((q.y+2)/60,(q.z+19)/48)
        q.x-=Math.sign(q.x)*max(0,abs(q.x)-83)*ease(1.35,.56,cup)
        angles.push(theta)
        points.push(q)
      }
      const rows=[]
      for(let i=1;i<count;i++){
        const t=i/count,q=points[i],theta=angles[i]
        const before=q.clone().sub(points[i-1]),after=points[i+1].clone().sub(q)
        const step=min(before.length(),after.length())
        const turnRate=before.normalize().distanceTo(after.normalize())
        const tangent=before.add(after).normalize()
        const side=V(cos(theta),0,sin(theta)).projectOnPlane(tangent).normalize()
        side.applyAxisAngle(tangent,.32*sin(phase+t*turn))
        const out=side.clone().cross(tangent)
        // A broad lock must narrow as its centre line curls back on itself.
        const w=min(.64*step/max(.01,turnRate),
          width*widthScale*(.55+.57*sin(PI*t))*(1-.94*ease(.43,1,t)))
        const thick=w*(fine ? .74 : .54)
        arc+=q.distanceTo(points[i-1])
        const along=v+arc
        rows.push(r=>{
          const b=tau*((r%1)-.5)
          const pt=q.clone().addScaledVector(side,w*sin(b)).addScaledVector(out,thick*cos(b))
          const shade=tone*(.53+.49*ease(0,.64,t))*(.78+.26*cos(b))
          return [pt,u+(r-.5)*width*widthScale*4.9,along,shade,warm]
        })
      }
      arc+=points[count].distanceTo(points[count-1])
      locks.add(fine?4:6,locks.point(points[0],u,v,.39),rows,[points[count],u,v+arc,tone,warm])
    }
    sweep(false)
    if(fork)sweep(true)
  }
  // Stagger the layers below the cap band. The lowest curls break up the
  // outline behind the ears and tuck back towards the collar at the nape.
  for(const [n,span,top,bottom,w] of [[15,1.19,43,-19,12],[17,1.31,6,-55,11],[20,1.36,-33,-91,9]]){
    for(let i=0;i<n;i++){
      const a=span*((i+.5+.24*signed())*2/n-1)
      const start=top+6*signed()-max(0,top*.32)*(1-cos(a))
      const end=bottom+9*signed()+9*ease(.9,1.52,abs(a))
      lock(a,start,end,w+2*signed(),false,n===20||i%2===0)
    }
  }
  for(const s of [-1,1])for(let i=0;i<3;i++){
    lock(s*(1.34-.13*i),-15+6*i+3*signed(),-78+9*i+6*signed(),6+rng(),true,i===1)
  }
  locks.build(p,m,'Swept curls and wisps')
}
