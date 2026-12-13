import {stairGuards} from '../detail/guards.js'
import {capRail} from '../detail/capRail.js'
import {wornLip} from '../detail/threshold.js'
import {treads} from '../detail/treads.js'
import {landingRail} from '../detail/rail.js'
import * as T from 'three'
import {group,box,block,floor,mesh,uv} from '../kit.js'
import {L} from '../layout.js'
import {solid,lid,deck} from './shell.js'

// Extrude an exact end section from the west edge to the east edge.
function section(p,m,left,right,points){
  const path=new T.Shape(points.map(([z,y])=>new T.Vector2(-z,y)))
  const shape=new T.ExtrudeGeometry(path,{depth:right-left,bevelEnabled:false})
  const obj=mesh(p,m,uv(shape.rotateY(Math.PI/2)),left)
  return obj
}

// Triangulate the side of each step from the opposite soffit corner. A
// general polygon tessellator can choose three collinear tread tips and leave
// collapsed cap triangles. Adjacent cells share edges but no interior faces.
function stairBody(p,s){
  const {x0,x1,y,yEnd,dir,going,rise,risers,z0,z1}=s
  const start=dir===1?z0:z1
  const run=z1-z0+.015
  const pos=[]
  const point=(x,u,v)=>new T.Vector3(x,v,start+dir*u)
  const bottom=u=>y-.33+u*(yEnd-y)/run
  function fan(axis,sign,a,...verts){
    for(let i=1;i<verts.length;i++){
      const b=verts[i-1],c=verts[i]
      const normal=b.clone().sub(a).cross(c.clone().sub(a))
      const tri=normal[axis]*sign>0?[a,b,c]:[a,c,b]
      for(const v of tri)pos.push(v.x,v.y,v.z)
    }
  }
  for(let i=0;i<risers;i++){
    const u=i*going,v=i===risers-1?run:u+going
    const prev=i?y+i*rise-.013:bottom(0)
    const h=y+(i+1)*rise-.013
    function side(x,sign){
      const a=point(x,u,bottom(u)), b=point(x,u,prev), c=point(x,u,h)
      const d=point(x,v,h), e=point(x,v,bottom(v))
      fan('x',sign,e,a,...(i?[b]:[]),c,d)
      return {a,b,c,d,e}
    }
    const left=side(x0,-1),right=side(x1,1)
    fan('z',-dir,left.b,left.c,right.c,right.b)
    fan('y',1,left.c,left.d,right.d,right.c)
    fan('y',-1,left.a,left.e,right.e,right.a)
    if(i===risers-1)fan('z',dir,left.d,left.e,right.e,right.d)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  mesh(p,'ceiling',uv(g)).name='Stair slab'
}

function flight(parent,s){
  const {x0,x1,z0,z1,y,yEnd,dir,risers}=s
  const p=group(parent,s.from+' → '+s.to+' · '+risers+' risers')
  const x=(x0+x1)/2,w=x1-x0
  // A quarter-metre level approach precedes each bottom riser.
  const approach={x0,x1,z0:dir===1?2.72:z1,z1:dir===1?z0:4.47,y,h:L.clear}
  deck(p,approach)
  if(y<0) lid(p,approach)
  floor(p,x,(z0+z1)/2,w,z1-z0,dir===1?y:yEnd,dir===1?yEnd:y)
  stairBody(p,s)
  treads(p,s)
  landingRail(p,s)
}

export function stairwell(parent){
  const p=group(parent,'Switchback stair · four half levels')
  for(const s of L.stairs)flight(p,s)
  // Full-height well above the C/D landing. The return is parallel to the last flight.
  lid(p,{x0:6.22,x1:8.36,z0:2.72,z1:5.42,y:2.80,h:L.clear})
  section(p,'wall',7.21,7.37,[[2.72,-2.8],[4.47,-2.8],[4.47,2.405],[2.72,3.805]])
  block(p,7.29,.5,3.595,.16,6.60,1.75)
  // Cover the slab fascia leading into the open top flight.
  solid(p,'wall',7.37,8.36,2.72,2.86,2.80,3.805,false)
  solid(p,'wall',7.37,8.36,2.72,2.86,2.47,2.80,false)
  block(p,7.865,3.29,2.79,.99,1.02,.14)
  capRail(p)
  box(p,'base',7.86,2.845,2.716,1.00,.09,.008,.002,1)
  stairGuards(p)
  wornLip(p)
}
