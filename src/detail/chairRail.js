import * as T from 'three'
import { mat, mesh } from '../kit.js'
import { seeded } from '../common/forms.js'

// Millimetres from the centreline and the plaster, then the outward normal
// in that section. The broad face stays flat between the two eased edges.
// A slight fall on the ledges keeps perpendicular runs from sharing a plane.
const profile = [
  [-37,0,-1,.01], [-36.81,19,-1,.01], [-36.41,20.5,-.866,.5],
  [-35.31,21.60,-.5,.866], [-33.81,22,0,1],
  [33.02,22,0,1], [34.92,21.49,.5,.866], [36.31,20.1,.866,.5],
  [36.82,18.2,1,.01], [37,0,1,.01]
]
const front=4 // First of the two tangent points on the flat face.

function board(length,random){
  const half=length*500, ease=1.4
  const pos=[], normal=[], uv=[], color=[], index=[]
  const offset=630*random()
  function vertex(x,y,z,nx,ny,nz,u,v,wear=0){
    pos.push(x*.001,y*.001,z*.001)
    const k=1/Math.hypot(nx,ny,nz)
    normal.push(nx*k,ny*k,nz*k)
    uv.push((u+offset)*.001,v*.001)
    color.push(1-wear,1-wear*1.05,1-wear*1.1)
    return pos.length/3-1
  }
  function quad(a,b,c,d){index.push(a,b,d,b,c,d)}

  // Feather small rubs into the face itself. The outline shares its UVs,
  // colour and normal with the surrounding paint.
  function rubbedFace(corners){
    const ids=[...corners], holes=[]
    const point=i=>new T.Vector2(pos[i*3],pos[i*3+1])
    const count=length>2 ? 2 : 1
    for(let i=0;i<count;i++){
      const x=half*(2*(i+.22+.56*random())/count-1)
      const y=56*random()-28, width=5+random()*13, h=1+random()*1.8
      const tilt=random()*.34-.17
      const mark=(a,b,wear)=>vertex(a,b,22,0,0,1,a,b,wear)
      const center=mark(x,y,.11+random()*.15)
      const ring=[[-1,0],[-.2,-1],[1,-.12],[.47,.72],[-.57,.53]].map(([a,b])=>
        mark(x+a*width,y+b*h+a*width*tilt,0))
      for(let j=0;j<ring.length;j++)index.push(center,ring[j],ring[(j+1)%ring.length])
      holes.push(ring.map(point))
      ids.push(...ring)
    }
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(corners.map(point),holes))
      index.push(ids[a],ids[b],ids[c])
  }

  // Roll the visible perimeter into each painted cut end. Unwrap the long
  // faces continuously over both lips, splitting only at the back and caps.
  let left
  for(const [side,step] of [[-1,2],[-1,1],[-1,0],[1,0],[1,1],[1,2]]){
    const angle=side*step*Math.PI/4, nx=Math.sin(angle), scale=Math.cos(angle)
    const x=side*(half-ease)+ease*nx, inset=ease*(1-scale)
    const u=side*(half-ease)+ease*angle
    const section=profile.map(([y,z,ny,nz])=>[y-inset*ny,z ? z-inset*nz : 0,ny,nz])
    // Anchor V to height across the face so the paint does not skew as
    // the section narrows at the two ends.
    const distance=i=>Math.hypot(section[i][0]-section[i-1][0],section[i][1]-section[i-1][1])
    let v=section[front][0]
    for(let i=front;i>0;i--)v-=distance(i)
    const row=section.map(([y,z,ny,nz],i)=>{
      if(i)v+=distance(i)
      return vertex(x,y,z,nx,scale*ny,scale*nz,u,v)
    })
    for(const i of [section.length-1,0]){
      const y=section[i][0]
      row.push(vertex(x,y,0,0,0,-1,-x,y))
    }
    if(left){
      for(let i=0;i<section.length-1;i++){
        const corners=[left[i],row[i],row[i+1],left[i+1]]
        if(i===front && side===1 && step===0 && length>.32)rubbedFace(corners)
        else quad(...corners)
      }
      quad(left.at(-2),row.at(-2),row.at(-1),left.at(-1))
    }
    if(step===2){
      const cap=(y,z)=>vertex(x,y,z,side,0,0,-side*z,y)
      const center=cap(0,10), rim=section.map(([y,z])=>cap(y,z))
      if(side>0)rim.reverse()
      for(let i=0;i<rim.length;i++)index.push(center,rim[i],rim[(i+1)%rim.length])
    }
    left=row
  }
  const g=new T.BufferGeometry()
  for(const [key,data,n] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',color,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,n))
  g.setIndex(index)
  return g
}

export function chairRail(p,axis,s,e,q,dir,y){
  if(e-s<.02)return
  const alongX=axis==='x', mid=(s+e)/2
  const random=seeded(Math.round(1000*(mid+17*q+41*y+dir)))
  const paint=mat('trim',{roughness:.345,vertexColors:true})
  const rail=mesh(p,paint,board(e-s,random),alongX?mid:q,y+.905,alongX?q:mid)
  rail.rotation.y=alongX ? (dir>0 ? 0 : Math.PI) : dir*Math.PI/2
  rail.name='Chair rail · satin paint'
  return rail
}
