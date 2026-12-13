import * as T from 'three'
import { group, box, mat, mesh, rod } from '../kit.js'
import { roundPlan, turn } from '../common/forms.js'

// Follow the sheet from its wall return across the front and down into the
// reveals. Keeping the flat spans tangent avoids diagonal reflections across
// the offset door. Each outline is [centre X, centre Y, width, height, radius].
function pressing(p,name,finish) {
  const pos=[],normal=[],uv=[],color=[],index=[]
  let last
  function loop([cx,cy,w,h,r],inset,z,angle=0,shade=1) {
    const a=w/2-r,b=h/2-r
    const s=Math.sin(angle*Math.PI/180),c=Math.cos(angle*Math.PI/180)
    const path=roundPlan(w-2*inset,h-2*inset,r-inset).getPoints(3).slice(0,-1)
    const start=pos.length/3
    for(const {x,y} of path) {
      const u=x-T.MathUtils.clamp(x,-a,a),v=y-T.MathUtils.clamp(y,-b,b)
      const scale=s/Math.hypot(u,v)
      pos.push(x+cx,y+cy,z)
      normal.push(u*scale,v*scale,c)
      uv.push(x+cx,y+cy)
      color.push(shade,shade,shade)
    }
    if(last!==undefined)for(let i=0;i<path.length;i++){
      const j=(i+1)%path.length
      index.push(last+i,last+j,start+i,last+j,start+j,start+i)
    }
    last=start
  }
  function edge(rect,z,back=0) {
    loop(rect,0,back,90,.64)
    loop(rect,.00012,z-.00125,83)
    loop(rect,.00049,z-.00038,44)
    loop(rect,.0014,z)
  }
  function reveal(rect,z,depth=.0024) {
    loop(rect,-.0015,z)
    loop(rect,-.00085,z-.00047,-64,.76)
    loop(rect,-.00062,z-depth,-68,.21)
    loop(rect,.00062,z-depth,68,.21)
    loop(rect,.00085,z-.0006,64,.76)
    loop(rect,.0015,z-.00018)
    return z-.00018
  }
  function finishFace(cap=true) {
    const end=pos.length/3
    if(cap)for(let i=last+1;i<end-1;i++)index.push(last,i,i+1)
    const g=new T.BufferGeometry()
    for(const [key,values,n] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',color,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(values,n))
    g.setIndex(index)
    mesh(p,finish,g).name=name
  }
  return {loop,edge,reveal,finishFace}
}

const nickel=mat('steel',{color:0x999c9b,roughness:.35,metalness:.64})
const slot=mat(0x383b3b,{roughness:.51})
function screw(p,x,y,z,angle) {
  rod(p,nickel,x,y,z-.00025,x,y,z+.00185,.0053,.0039,12)
  box(p,slot,x,y,z+.00193,.0061,.00105,.00024).rotation.z=angle
}

function landing(p,w,h) {
  // The return view at 00:39.5 shows a separate, slightly darker left strip.
  const wing=pressing(p,'Side cover',mat('whiteMetal',{
    color:0x737b80,roughness:.34,metalness:.12,vertexColors:true}))
  wing.edge([-.366*w,0,.268*w,h,.0032],.0044)
  wing.finishFace()
  const face=pressing(p,'Offset access door',mat('whiteMetal',{
    color:0x838a8e,roughness:.275,metalness:.12,vertexColors:true}))
  const z=.009,dx=.127*w,dw=.38*w
  face.edge([.13*w,0,.74*w,h,.0038],z)
  const front=face.reveal([dx,0,dw,.775*h,.004],z)
  const x=dx+dw/2-.024,y=-.01*h
  const pocket=[x,y,.039,.077,.0035]
  face.loop(pocket,-.00055,front)
  face.loop(pocket,0,front-.0016,-72,.32)
  face.finishFace(false) // The latch fills this opening.

  // Fold the escutcheon into a shadowed finger well under the paddle.
  const latch=pressing(p,'Recessed paddle latch',mat('rail',{
    color:0x53595b,roughness:.37,metalness:.33,vertexColors:true}))
  latch.edge(pocket,front+.0026,front-.0016)
  const recess=[x-.002,y-.010,.022,.027,.0038]
  latch.loop(recess,0,front+.0026)
  latch.loop(recess,.0012,front+.0018,-56,.66)
  latch.loop(recess,.0021,front-.005,-64,.16)
  latch.loop(recess,.003,front-.0056,0,.09)
  latch.finishFace()
  const tab=box(p,nickel,x-.002,y-.016,front+.0008,.016,.015,.004,.0014)
  tab.rotation.x=-.38

  const hinge=dx-dw/2
  for(const s of [-1,1]) {
    screw(p,-.445*w,s*.34*h,.0044,s*.51)
    screw(p,-.194*w,s*.248*h,z,1.3+s*.38)
    screw(p,.435*w,s*.248*h,z,.39+s*.72)
    const v=s*.237*h
    rod(p,slot,hinge,v-.012,z,hinge,v+.012,z,.003,.003,10)
    for(const step of [-1,0,1]){
      const t=v+step*.0076
      rod(p,nickel,hinge,t-.00355,z,hinge,t+.00355,z,.004,.004,10)
    }
  }
}

function kitchen(p,w,h) {
  const z=.0065
  const face=pressing(p,'Pressed kitchen cover',mat('whiteMetal',{
    color:0x918f87,roughness:.39,metalness:.08,vertexColors:true}))
  face.edge([0,0,w,h,.0034],z)
  const front=face.reveal([0,0,w*.775,h*.745,.004],z,.00185)
  const stamp=[0,.032*h,w*.466,h*.604,.006]
  face.loop(stamp,0,front)
  face.loop(stamp,.0013,front-.00082,-33,.8)
  face.loop(stamp,.0029,front-.00125)
  face.finishFace()
  for(const s of [-1,1])for(const t of [-1,0,1])
    screw(p,s*w*.448,t*h*.36,z,s*.78+t*.47)

  const enamel=mat('whiteMetal',{color:0x96948b,roughness:.32,metalness:.16})
  const x=-.29*w
  turn(p,enamel,x,0,front,[
    [.018,-.0004],[.018,.0012],[.016,.0028],[.009,.0036],
    [.008,.005],[.008,.014],[.010,.016],[.016,.018],
    [.017,.020],[.017,.024],[.015,.026],[.009,.027],[.0024,.0273]
  ],20).rotation.x=Math.PI/2
  rod(p,enamel,x,0,front+.026,x,0,front+.02736,.0026,.00255,16)

  // Only the colour fields of the notice. No type or identifying marks.
  const label=group(p,'Two-tone notice',-.016*w,.242*h,front-.00125)
  box(label,0x343537,0,-.022,.00034,.084,.054,.00068)
  box(label,0xe7e3d3,0,.025,.00034,.076,.037,.00068)
  box(label,0x994d34,0,.038,.0008,.072,.007,.00036)
  for(const [i,width] of [.051,.066,.062,.043].entries())
    box(label,0x9d9c93,0,-.009-i*.0087,.0008,width,.0027,.00036)
}

export function panel(parent,x,y,z,yaw,width,height,small=false) {
  const p=group(parent,'Flush panel',x,y,z,yaw)
  if(small)kitchen(p,width,height)
  else landing(p,width,height)
  return p
}
