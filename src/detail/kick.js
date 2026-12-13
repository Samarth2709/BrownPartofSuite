import * as T from 'three'
import { mat, mesh, uv } from '../kit.js'
import { seeded, tau } from '../common/forms.js'
import { L } from '../layout.js'

// Millimetres in the plane of the leaf. The back and the dressed front
// stay inside the original 2.7 mm envelope, including all the fasteners.
const front=2.75, back=.05
function outline(half,inset){
  const x=half-inset, y=120-inset, c=1.8-(2-Math.SQRT2)*inset
  return [[x-c,y],[-x+c,y],[-x,y-c],[-x,-y+c],[-x+c,-y],[x-c,-y],[x,-y+c],[x,y-c]]
    .map(([u,v])=>new T.Vector2(u,v))
}

export function kickPlate(a,w,kick,id,approach){
  let seed=approach?206:407
  for(const ch of id)seed=Math.imul(seed,31)+ch.charCodeAt(0)
  const rand=seeded(seed), half=(w-.055)*500
  const edge=outline(half,0), face=outline(half,.58)
  const screws=[], rubs=[]
  for(const y of [-106,106])for(let i=-2;i<=2;i++){
    const x=(half-14)*i/2, angle=rand()*tau
    const ring=(r,s=r)=>Array.from({length:8},(_,k)=>{
      const t=angle+k*tau/8, radius=k%2?s:r
      return new T.Vector2(x+radius*Math.cos(t),y+radius*Math.sin(t))
    })
    screws.push({rim:ring(4.3),head:ring(3.77),drive:ring(1.98,.64),center:new T.Vector2(x,y)})
  }

  // A toe rub toward the free stile, a finer polished streak and a second,
  // fainter contact. Cut them into the surface so there is no decal layer.
  const latch=-(L.doors[id]?.hinge??1)*Math.sign(a.position.z||1)
  const x=latch*(82+rand()*136), y=-71+rand()*43, slope=rand()*.42-.21
  const strength=(approach?1:.55)*(.55+rand()*.45)
  function rub(cx,cy,r,h,tilt,tone){
    const rim=[[1,.2],[.26,1],[-.55,.78],[-1,0],[-.31,-1],[.6,-.58]]
      .map(([u,v])=>new T.Vector2(cx+r*u,cy+tilt*r*u+h*v))
    rubs.push({rim,center:new T.Vector2(cx,cy),shade:1+tone*strength})
  }
  rub(x,y,31+22*rand(),6+4*rand(),slope,-.17)
  rub(x+8,y+12+8*slope,15+15*rand(),1.5,slope,.16)
  rub(x-latch*(112+rand()*98),y-9,19+20*rand(),3+3*rand(),-.11*rand(),-.11)

  const pos=[], colors=[], index=[]
  function vertex(p,z,shade=1){
    pos.push(p.x*.001,p.y*.001,z*.001)
    colors.push(shade,shade,shade)
    return pos.length/3-1
  }
  // Split the cut edges from the sheet for crisp highlights on the bevel.
  function band(a,z,b,d,shade,end=shade){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      const u=vertex(a[i],z,shade), v=vertex(a[j],z,shade)
      const s=vertex(b[i],d,end), t=vertex(b[j],d,end)
      index.push(u,v,s,s,v,t)
    }
  }
  function fill(rim,z,center,d,shade,tone){
    // Each facet of the drive needs its own normal and brush projection.
    for(let i=0;i<rim.length;i++){
      index.push(vertex(center,d,tone),vertex(rim[i],z,shade),vertex(rim[(i+1)%rim.length],z,shade))
    }
  }
  const holes=[...screws,...rubs].map(item=>item.rim)
  for(const loop of [face,...holes])for(const p of loop)vertex(p,front)
  for(const tri of T.ShapeUtils.triangulateShape(face,holes))index.push(...tri)
  const rear=edge.map(p=>vertex(p,back))
  for(let i=2;i<rear.length;i++)index.push(rear[0],rear[i],rear[i-1])
  band(edge,back,edge,2.17,.42,.88)
  band(edge,2.17,face,front,1.04,1.12)
  for(const {rim,head,drive,center} of screws){
    const seat=front-.23-rand()*.14
    band(rim,front,head,seat,.77,.35)
    band(head,seat,drive,seat,.96,.84)
    fill(drive,seat,center,seat-.96,.22,.055)
  }
  for(const {rim,center,shade} of rubs)fill(rim,front,center,front,1,shade)

  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index)
  // Keep the shared horizontal brush maps and vary the cut from the stock.
  uv(g,rand()*.48,rand()*.39)
  const steel=mat('steel',{metalness:kick.metalness+.1,roughness:kick.roughness+.08,vertexColors:true})
  const plate=mesh(a,steel,g,0,.145)
  plate.name='Brushed kick plate'
  return plate
}
