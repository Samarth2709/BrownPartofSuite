import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { roundPlan } from '../common/forms.js'

// Profiles are in mm, counterclockwise viewed from the room. Each point
// carries the outward direction in plan, independent of triangle diagonals.
function rectangle(w,h,r,segments=1,x0=0) {
  const a=w/2-r,b=h/2-r
  return roundPlan(w,h,r).getPoints(segments).slice(0,-1).map(({x,y})=>{
    const u=x-T.MathUtils.clamp(x,-a,a),v=y-T.MathUtils.clamp(y,-b,b)
    const len=Math.hypot(u,v)
    return [x+x0,y,u/len,v/len]
  })
}

// The duplex inserts have circular cheeks and two flattened ends.
function socket(r,y0=0) {
  return Array.from({length:10},(_,i)=>{
    const a=(Math.floor(i/5)*6+i%5-2)*Math.PI/6
    const u=Math.cos(a),v=Math.sin(a)
    return [r*u,y0+r*v,u,v]
  })
}

function mould() {
  const pos=[],norm=[],uv=[],color=[],idx=[]
  function ring(path,z,angle=0,shade=1,slope=0) {
    const a=angle*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
    return path.map(([x,y,u=0,v=0])=>{
      const nx=s*u,ny=s*v-slope*c,len=Math.hypot(nx,ny,c)
      norm.push(nx/len,ny/len,c/len)
      uv.push(x*.001,y*.001)
      color.push(shade,shade,shade)
      pos.push(x*.001,y*.001,(z+slope*y)*.001)
      return pos.length/3-1
    })
  }
  function band(a,b) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      idx.push(a[i],a[j],b[i],a[j],b[j],b[i])
    }
    return b
  }
  function face(outline,holes=[]) {
    const path=ids=>ids.map(i=>new T.Vector2(pos[3*i],pos[3*i+1]))
    const ids=outline.concat(...holes)
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(path(outline),holes.map(path)))
      idx.push(ids[i],ids[j],ids[k])
  }
  function finish() {
    const g=new T.BufferGeometry()
    for(const [name,data,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2],['color',color,3]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,size))
    g.setIndex(idx)
    return g
  }
  return {ring,band,face,finish}
}

const center=(i,n)=>46*(i-(n-1)/2)
function cover(n) {
  const {ring,band,face,finish}=mould()
  const w=74+46*Math.max(0,n-1)
  // Roll from the wall into a broad shoulder, then tangent to the flat.
  // The entire flat shares one set of +Z normals and one UV projection.
  const rear=ring(rectangle(w,118,5,2),-.5,90)
  const edge=band(rear,ring(rectangle(w-.4,117.6,4.9,2),3,77))
  const bevel=band(edge,ring(rectangle(w-5,113,4,2),6.6,40))
  const front=band(bevel,ring(rectangle(w-14,104,2.4,2),8.5))
  const holes=[]
  for(let i=0;i<n;i++){
    const x=center(i,n)
    const mouth=ring(rectangle(36.6,70.6,1.9,1,x),8.5)
    holes.push(mouth)
    // Include the fixed bezel in the same smooth bake as the cover. The
    // groove is a crease, with separate normals on its two slopes.
    const groove=rectangle(34.7,68.7,.95,1,x)
    band(mouth,ring(groove,7.25,-64,.62))
    const foot=ring(groove,7.25,71,.62)
    const rim=band(foot,ring(rectangle(34,68,.95,1,x),9.1,37))
    const inner=band(rim,ring(rectangle(32.2,66.2,.85,1,x),9.22,-28))
    band(inner,ring(rectangle(31.4,65.4,.8,1,x),7.5,-80,.24))
  }
  if(!n)for(const y of [-23,23]){
    const mouth=ring(socket(19.2,y),8.5)
    holes.push(mouth)
    band(mouth,ring(socket(18.25,y),7.25,-64,.62))
  }
  face(front,holes)
  return finish()
}

function rocker() {
  const {ring,band,face,finish}=mould()
  // The skirt meets the fixed bezel at the bottom of the recessed seam.
  const slope=-Math.tan(.087)
  const side=ring(rectangle(31.4,65.4,.8),7.5,87,.24)
  const shoulder=band(side,ring(rectangle(30.8,64.8,1),11.55,62,1,slope))
  face(band(shoulder,ring(rectangle(28.4,62.4,.7),12.9,0,1,slope)))
  return finish()
}

function receptacle() {
  const {ring,band,face,finish}=mould()
  const base=ring(socket(18.25),7.25,85,.57)
  const lip=band(base,ring(socket(17.95),10.95,64))
  const front=band(lip,ring(socket(16.9),12))
  // Polarized slots and a D-shaped ground. Taper the throats to dark
  // recessed floors so the lip remains visible at grazing angles.
  const openings=[]
  function bore(x,y,path) {
    const section=s=>path.map(([u,v])=>[x+u*s,y+v*s,Math.sign(u),Math.sign(v)])
    const top=section(1),bottom=section(.84)
    openings.push(ring(top,12))
    band(ring(top,12,-83,.18),ring(bottom,8.3,-83,.025))
    face(ring(bottom,8.3,0,.025))
  }
  for(const sign of [-1,1]){
    const h=sign<0?4.2:3.55
    bore(sign*6.35,4,[[-1.14,-h],[1.14,-h],[1.14,h],[-1.14,h]])
  }
  bore(0,-7,[[-2.75,2.9],[-2.75,0],[-1.95,-1.95],[0,-2.75],[1.95,-1.95],[2.75,0],[2.75,2.9]])
  face(front,openings)
  return finish()
}

function screw() {
  const {ring,band,face,finish}=mould()
  // Leave a pair of short chords across the crown for the slotted drive.
  const head=r=>Array.from({length:10},(_,i)=>{
    const a=Math.floor(i/5)*Math.PI+.16+(i%5)*(Math.PI-.32)/4
    const u=Math.cos(a),v=Math.sin(a)
    return [r*u,r*v,u,v]
  })
  const crown=band(ring(head(2.78),8.5,72,.64),ring(head(2.24),9.6,17))
  face(crown.slice(0,5))
  face(crown.slice(5))
  const slot=[crown[4],crown[5],crown[9],crown[0]]
  face(band(slot,ring([[-2,.24],[-2,-.24],[2,-.24],[2,.24]],9.26,0,.09)))
  return finish()
}

const covers=new Map(),paddle=rocker(),socketFace=receptacle(),head=screw()
const nylon=mat('plastic',{color:0xf2f1ed,roughness:.34,vertexColors:true})
const insert=mat('plastic',{color:0xebeae4,roughness:.37,vertexColors:true})
const enamel=mat('whiteMetal',{color:0xe4e2da,roughness:.31,vertexColors:true})

export function plate(parent,x,y,z,yaw,switches=0) {
  const p=group(parent,switches?'Rocker switch bank':'Receptacle',x,y,z,yaw)
  if(!covers.has(switches))covers.set(switches,cover(switches))
  mesh(p,nylon,covers.get(switches)).name='Moulded nylon cover'
  function fastener(u,v,angle) {
    const s=mesh(p,enamel,head,u,v)
    s.name='Slotted cover screw'
    s.rotation.z=angle
  }
  if(switches){
    for(let i=0;i<switches;i++){
      const u=center(i,switches)*.001
      mesh(p,insert,paddle,u).name='Rocker paddle'
      fastener(u,.046,1.43+.21*i)
      fastener(u,-.046,.19-.31*i)
    }
  }else{
    for(const v of [-.023,.023])mesh(p,insert,socketFace,0,v).name='Duplex socket'
    fastener(0,0,1.71)
  }
  return p
}
