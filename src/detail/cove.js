import * as T from 'three'
import {mat,mesh} from '../kit.js'
import {seeded} from '../common/forms.js'

// Depth from wall and height from floor in mm, normal elevation in degrees,
// then relative tint. The toe beds into the deck. A slight crown on the lip
// keeps the tops of intersecting runs from lying in the same plane.
const profile=[
  [0,-1,-86,.94],[13.7,-.15,-55,.92],[14,.56,2,.98],
  [13.6,1.37,44,1.11],[11.25,2.52,55,1.09],[9.24,4.51,34,1.04],
  [7.92,7.51,14,1.01],[7.5,12,0,1],[7.5,83,0,1],
  [8,87.68,0,1.01],[7.68,88.85,30,1.03],[6.86,89.69,60,1.04],
  [5.65,90,90,1.04],[0,89.7,93,1]
]
const cap=T.ShapeUtils.triangulateShape(profile.map(([d,h])=>new T.Vector2(d,h)),[])

export function cove(p,axis,s,e,q,dir,y){
  const mid=(s+e)/2, radius=(e-s)/2, x=axis==='x'
  // Round the half-span outward to the next representable float if needed.
  // Rounding both ends inward can leave a hairline at a square return.
  const step=2**(Math.floor(Math.log2(radius))-23)
  const half=Math.ceil(radius/step)*step*1000
  const pos=[],norm=[],tex=[],color=[],idx=[]
  // Positive u goes right as seen from the room, even on the opposite wall.
  const orient=(u,h,d)=>x?[dir*u,h,dir*d]:[dir*d,h,-dir*u]
  const offset=(x?dir:-dir)*mid+q*.37+y*.53
  function vertex(u,d,h,nu,ny,nd,a,v,tone){
    pos.push(...orient(u*.001,(h-44.5)*.001,(d-4)*.001))
    norm.push(...orient(nu,ny,nd))
    tex.push(offset+a*.001,v*.001)
    color.push(tone,tone,tone)
    return pos.length/3-1
  }
  function quad(a,b,c,d){
    idx.push(a,b,d,b,c,d)
  }

  // Unroll the grain over both bends. Split the backing and the two square
  // end cuts so the black returns meet the wall right up to outside corners.
  let arc=0, prev
  for(const [i,[d,h,angle,tone]] of profile.entries()){
    const t=angle*Math.PI/180
    const span=i?Math.hypot(d-profile[i-1][0],h-profile[i-1][1]):0
    arc+=span
    const row=[-half,half].map(u=>vertex(u,d,h,0,Math.sin(t),Math.cos(t),u,arc,tone))
    if(span>50 && half>200){
      // A faint, feathered shoe rub in the flat sheet, with no decal surface.
      const rand=seeded(Math.round(1000*(s+e*7+q*13+y*31)))
      const cx=(rand()-.5)*half*1.6, cy=21+rand()*28
      const w=15+rand()*24, r=1.5+3*rand(), slope=rand()*6-3
      const face=[prev[0],prev[1],row[1],row[0]]
      const outline=[[-half,h-span],[half,h-span],[half,h],[-half,h]].map(a=>new T.Vector2(...a))
      const mark=(u,v,shade)=>vertex(u,d,v,0,0,1,u,arc+v-h,shade)
      const rim=[[-1,0],[-.46,-1],[.82,-.54],[1,.15],[-.23,1]].map(([a,b])=>{
        const u=cx+w*a,v=cy+r*b+slope*a
        face.push(mark(u,v,1))
        return new T.Vector2(u,v)
      })
      for(const tri of T.ShapeUtils.triangulateShape(outline,[rim]))idx.push(...tri.map(k=>face[k]))
      const center=mark(cx,cy,rand()<.3 ? .84 : 1.25)
      for(let k=0;k<rim.length;k++)idx.push(center,face[4+k],face[4+(k+1)%rim.length])
    }else if(i)quad(prev[0],prev[1],row[1],row[0])
    prev=row
  }
  const rear=[profile.at(-1),profile[0]].flatMap(([d,h])=>
    [-half,half].map(u=>vertex(u,d,h,0,0,-1,-u,h,1)))
  quad(rear[0],rear[1],rear[3],rear[2])
  for(const side of [-1,1]){
    const end=profile.map(([d,h])=>vertex(side*half,d,h,side,0,0,-side*d,h,1))
    for(const [a,b,c] of cap)idx.push(end[a],end[side<0?b:c],end[side<0?c:b])
  }
  const g=new T.BufferGeometry()
  for(const [key,data,size] of [['position',pos,3],['normal',norm,3],['uv',tex,2],['color',color,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size))
  g.setIndex(idx)
  const face=q+dir*.004
  const strip=mesh(p,mat('base',{vertexColors:true}),g,x?mid:face,y+.0445,x?face:mid)
  strip.name='Coved vinyl base'
  return strip
}
