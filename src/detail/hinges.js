import * as T from 'three'
import { group, mat, mesh, uv } from '../kit.js'
import { extrude, sheet } from '../common/forms.js'

// Sections in mm about the actual pin. +X goes into the jamb, +Z out
// towards the viewer. The casing starts at x=.5 and stands 8 mm proud.
function barrel(p,steel) {
  // The bright rolled cover sits on the casing. Narrow turned shoulders
  // either side of the long centre sleeve and a bevel across each end.
  const profile=[
    [-51,7.45],[-50,8.2],[-35.25,8.2],[-34.3,7.65],[-33.35,8.1],
    [33.35,8.1],[34.3,7.65],[35.25,8.2],[50,8.2],[51,7.45]
  ]
  const sides=7, colors=[]
  const cover=sheet(p,mat('steel',{metalness:.68,roughness:.31,vertexColors:true}),sides,profile.length-1,(u,v,i,j)=>{
    const [y,r]=profile[j], a=Math.PI*(u-.5)
    const shade=r===7.65 ? .18 : 1
    colors.push(shade,shade,shade)
    return [.0025+.001*r*Math.sin(a),y*.001,.008+.001*r*Math.cos(a),u*.026,y*.001]
  })
  cover.name='Rolled cover'
  cover.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const n=cover.geometry.attributes.normal
  for(let j=0;j<profile.length;j++)for(let i=0;i<=sides;i++){
    const a=Math.PI*(i/sides-.5), b=j===0?-.82:j===profile.length-1?.82:0
    n.setXYZ((sides+1)*j+i,Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b))
  }
  // Close the exposed underside up to the edge of the trim.
  sheet(p,steel,1,profile.length-1,(u,v,i,j)=>{
    const [y,r]=profile[j]
    const x=.0025-(i?r*.001:0)
    return [x,y*.001,.008,-x,y*.001]
  })
  for(const end of [-1,1]){
    const cap=new T.CircleGeometry(.00745,sides,0,Math.PI)
    cap.rotateX(-Math.PI/2)
    if(end===1)cap.rotateY(Math.PI)
    else cap.rotateX(Math.PI)
    mesh(p,steel,uv(cap),.0025,end*.051,.008).name='Pin cap'
  }
}

// Each countersink is cut into the face. The conical seat ends at the
// recessed flat head, leaving the 1 mm space between the two leaves clear.
function plate(p,sign) {
  const x=sign*.0005, back=sign>0?.002:-.0015
  const rim=[[-48.5,-46], [48.5,-46], [48.5,-9], [-48.5,-9]]
  const holes=[[-36,-32],[0,-21],[36,-32]].map(([y,z],k)=>
    Array.from({length:8},(_,i)=>{
      const a=i*Math.PI/4+k*1.4
      return new T.Vector2(y+4.65*Math.cos(a),z+4.65*Math.sin(a))
    }))
  const outline=rim.map(v=>new T.Vector2(...v))
  const vertices=[...outline,...holes.flat()].map(v=>[x,v.x*.001,v.y*.001])
  const pos=[],colors=[]
  function tri(a,b,c,shade=1) {
    for(const i of sign===1?[a,c,b]:[a,b,c]){
      pos.push(...vertices[i])
      colors.push(shade,shade,shade)
    }
  }
  for(const face of T.ShapeUtils.triangulateShape(outline,holes))tri(...face)
  const rear=vertices.length
  for(const [y,z] of rim)vertices.push([back,y*.001,z*.001])
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    tri(i,rear+i,rear+j)
    tri(i,rear+j,j)
  }
  for(const [k,hole] of holes.entries()){
    const a=4+k*8, b=vertices.length
    const center=hole[0].clone().lerp(hole[4],.5)
    for(let i=0;i<8;i++){
      const pt=hole[i].clone().lerp(center,.17)
      vertices.push([x+sign*.00038,pt.x*.001,pt.y*.001])
    }
    for(let i=0;i<8;i++){
      const j=(i+1)%8
      tri(a+i,a+j,b+i,.52)
      tri(a+j,b+j,b+i,.52)
    }
    // Partition the face itself so the dark drive can't flicker on top.
    for(const i of [0,4]){
      const v=j=>b+(i+j)%8, slot=vertices.length
      vertices.push(vertices[v(0)].map((x,k)=>.68*x+.32*vertices[v(1)][k]))
      tri(v(0),slot,v(4),.065)
      for(let j=1;j<4;j++)tri(slot,v(j),v(j+1),.85)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh(p,mat('steel',{metalness:.62,roughness:.36,vertexColors:true}),uv(g)).name='Mortised leaf and countersinks'
}

function pair() {
  const steel=mat('steel',{metalness:.68,roughness:.31})
  const a=new T.Group(), b=new T.Group()
  a.name='Fixed knuckles'
  b.name='Swing knuckle'
  barrel(a,steel)
  plate(a,1)
  plate(b,-1)

  // The returns follow the two bevels of the uncut casing. The centre
  // curl sweeps under the cover, between the stationary end knuckles.
  function roll(p,section,center,length) {
    const path=new T.Shape(section.map(([x,z])=>new T.Vector2(.001*x,-.001*z)))
    extrude(p,steel,path,0,center*.001,0,length*.001,0)
  }
  roll(a,[[-5.1,4.25],[.5,6],[2.5,8],[-5.1,8]],0,100)
  for(const end of [-1,1])roll(a,[
    [.5,-9],[2,-9],[2,-6],[.5,-4],[.5,6],
    [-5.1,4.25],[-5.35,0],[-4.45,-3],[-2.45,-4.9],[.5,-6]
  ],end*41.5,14)
  roll(b,[[-1.5,-9],[-.5,-9],[-.36,-.36],[-5.2,-.36],
    [-4.8,-2.1],[-3.6,-3.8],[-1.5,-5.1]],0,67)
  // Only the thin strip of pin between the knuckles is exposed.
  mesh(a,steel,uv(new T.CylinderGeometry(.00045,.00045,.069,4,1,true))).name='Pivot pin'
  return [a,b]
}

let hardware
export function hinges(frame,pivot,pivotX,side,hingeZ,normal,h,id) {
  const [a,b]=(hardware??=pair())
  const fixed=group(frame,'Hinges · jamb · '+id,pivotX,0,hingeZ)
  const moving=group(pivot,'Hinges · leaf · '+id)
  for(const p of [fixed,moving])p.scale.set(side,1,normal)
  for(const y of [.20,1.016,h-.195]){
    const jamb=a.clone(), leaf=b.clone()
    jamb.position.y=leaf.position.y=y
    fixed.add(jamb)
    moving.add(leaf)
  }
}
