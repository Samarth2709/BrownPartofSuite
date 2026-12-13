import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {extrude} from '../common/forms.js'

// Millimetres relative to the high end of the centre partition. The level
// board turns over the whole thickness of the return before the rake starts.
const shoulder=163, run=1750, fall=1400, pitch=fall/(run-shoulder)
function rake(z){
  // Ease the change of pitch over 8 mm, tangent to both cuts.
  const t=T.MathUtils.clamp((z-shoulder+4)/8,0,1)
  return [pitch*(z>shoulder+4?z-shoulder:4*t*t),pitch*t]
}

// The outer lip is rolled over a narrower bed. Pairs give inset from the
// finished edge and height above the partition, from soffit to crown.
const profile=[
  [12.5,-3.5],[11,-3.3],[10,-2.5],[9.5,-1.2],[9.5,2.4],
  [9.2,3.6],[8.4,4.4],[7.1,4.7],[2.5,4.7],[1.25,5.04],
  [.33,5.95],[0,7.2],[0,16.5],[.49,18.99],[1.9,21.1],
  [4.01,22.51],[6.5,23]
]

// Clockwise in plan, starting and finishing at the east wall. Round both
// exposed corners at the foot, including the return across the end grain.
function outline(d){
  const points=[], east=[], west=[]
  const point=(x,z,nx,nz,wear=0)=>points.push({x,z,nx,nz,wear})-1
  function arc(x,z,r,a,turn){
    for(let i=0;i<=5;i++){
      const theta=(a+turn*i/5)*Math.PI/2, u=Math.cos(theta), v=Math.sin(theta)
      point(x+r*u,z+r*v,u*turn,v*turn)
    }
  }
  point(1070,156-d,0,1)
  arc(96,159,3+d,-1,-1)
  east.push(points.length-1)
  // Paired stations keep the folds in the two broad faces across the grain.
  // Short irregular runs mark the rubbed edges nearest the landings.
  const stations=[[163],[167],[204],[207,0,.45],[219,0,.8],[222,0,.18],[225],
    [378],[610],[1120],[1460],[1694],[1701,.19],[1705,.84],[1708,.34],[1714]]
  for(const [z,w] of stations)east.push(point(93-d,z,1,0,w))
  arc(78,1753,15-d,0,1)
  arc(-78,1753,15-d,1,1)
  for(const [z,,w] of stations.slice().reverse())west.unshift(point(d-93,z,-1,0,w))
  west.unshift(point(d-93,159,-1,0))
  arc(-78,-1,15-d,2,1)
  point(1070,-16+d,0,-1)
  return {points,east,west}
}

function board(p){
  const pos=[],norm=[],tex=[],color=[],idx=[], rings=[]
  function vertex(x,h,z,nx,ny,nz,u,v,wear=0){
    const k=1/Math.hypot(nx,ny,nz)
    pos.push(x*.001,h*.001,z*.001)
    norm.push(nx*k,ny*k,nz*k)
    tex.push(u*.001,v*.001)
    color.push(1-.27*wear,1-.32*wear,1-.38*wear)
    return pos.length/3-1
  }
  let depth=0
  for(const [i,[d,h]] of profile.entries()){
    const [a,b]=profile[Math.max(0,i-1)], [c,e]=profile[Math.min(i+1,profile.length-1)]
    const side=i===0||i===profile.length-1?0:e-b, up=c-a
    depth+=Math.hypot(a-d,b-h)
    let distance=0
    const {points}=outline(d)
    const row=points.map(({x,z,nx,nz,wear},j)=>{
      const [drop,s]=rake(z)
      if(j)distance+=Math.hypot(x-points[j-1].x,(z-points[j-1].z)*Math.hypot(1,s))
      const rub=wear*Math.max(0,1-Math.abs(19-h)/4)
      return vertex(x-nx*rub*.42,h-drop,z,nx*side,up,nz*side+s*up,distance,depth,rub)
    })
    if(i)for(let j=1;j<row.length;j++){
      const prev=rings[i-1]
      idx.push(prev[j-1],row[j-1],row[j],prev[j-1],row[j],prev[j])
    }
    rings.push(row)
  }
  // Split the flat and raking faces at the turn. A single triangulation
  // across this nonplanar L would bridge the crest and cut through the wall.
  for(const sign of [-1,1]){
    const [d,h]=profile[sign<0?0:profile.length-1]
    const {points,east,west}=outline(d)
    const surface=(x,z)=>{
      const [drop,s]=rake(z)
      const along=z+Math.max(0,z-shoulder)*(Math.hypot(1,pitch)-1)
      return vertex(x,h-drop,z,0,sign,sign*s,x,-sign*along)
    }
    const face=points.map(q=>surface(q.x,q.z))
    const triangle=(a,b,c)=>sign>0?idx.push(a,c,b):idx.push(a,b,c)
    function fan(first,last,center){
      for(let i=first;i!==last;i=(i+1)%face.length)
        triangle(center,face[i],face[(i+1)%face.length])
      triangle(center,face[last],face[first])
    }
    fan(west[0],east[0],surface(0,70))
    for(let i=1;i<east.length;i++){
      const a=face[east[i-1]],b=face[east[i]],c=face[west[i]],e=face[west[i-1]]
      triangle(a,b,c)
      triangle(c,e,a)
    }
    fan(east.at(-1),west.at(-1),surface(0,1744))
  }
  // Square cut behind the end that meets the wall.
  const end=(z,h)=>vertex(1070,h,z,1,0,0,-z,h)
  const center=end(70,10)
  const edge=[...profile.map(([d,h])=>end(156-d,h)),...profile.map(([d,h])=>end(-16+d,h)).reverse()]
  for(let i=0;i<edge.length;i++)idx.push(center,edge[(i+1)%edge.length],edge[i])
  const g=new T.BufferGeometry()
  for(const [key,values,n] of [['position',pos,3],['normal',norm,3],['uv',tex,2],['color',color,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(values,n))
  g.setIndex(idx)
  mesh(p,mat('trim',{roughness:.345,vertexColors:true}),g).name='Eased cap · level return and rake'
}

// Plumb cuts leave a little painted wall between the moulding and the
// steel corners. Shear the section so the ends stay vertical on both flights.
function strip(p,side,start,end){
  const slope=side?fall/run:0, length=(end-start)*.001, mid=(start+end)*.0005
  const w=side?12:22, h=(side?34.5*Math.hypot(1,slope):37)-.8
  const points=[[0,-h],[w-3.5,-h],[w-2.1,-h+.36],[w-1.15,-h+1.3],[w-.8,-h+2.7],
    [w-.8,h-3.2],[w-1.1,h-1.85],[w-2,h-.7],[w-3.2,h-.12],[w-4.4,h],[0,h]]
  const shape=new T.Shape(points.map(([u,v])=>new T.Vector2(u*.001,v*.001)))
  const rail=extrude(p,'trim',shape,0,0,0,length,.0008,1)
  const cut=new T.Matrix4()
  if(side)cut.set(side,0,0,side*.08, 0,-side*slope,-1,-.1-mid*slope, 0,side,0,mid, 0,0,0,1)
  else cut.set(0,1,0,mid, 0,0,-1,-.1, -1,0,0,0, 0,0,0,1)
  rail.geometry.applyMatrix4(cut)
  rail.name=side?'Raked wall guard':'Landing chair rail'
}

export function capRail(p){
  const g=group(p,'Painted stair coping',7.29,3.805,2.72)
  // Tapered packing rests on the existing 1.4/1.75 partition. Its crest
  // supports the short flat shoulder above the transverse wall.
  const section=new T.Shape([new T.Vector2(0,0),new T.Vector2(0,-shoulder*.001),
    new T.Vector2(fall*.001,-run*.001)])
  const seat=extrude(g,'wall',section,0,0,0,.16,0)
  seat.rotation.z=-Math.PI/2
  seat.name='Scribed cap support'
  board(g)
  strip(g,0,87,1048.5)
  strip(g,-1,66,1731)
  strip(g,1,142,1731)
  return g
}
