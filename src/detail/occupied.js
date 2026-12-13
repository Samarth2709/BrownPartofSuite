import * as T from 'three'
import { group, mat, mesh, uv } from '../kit.js'
import { roundPlan, tau } from '../common/forms.js'

// Millimetres above the lever spindle. Shallow bows across the top and
// bottom run tangentially into much tighter corners at the long edges.
function contour() {
  const corner=7, crown=115, x=38-corner
  const a=Math.acos(x/(crown-corner)), y=187-crown
  const top=[]
  function arc(cx,cy,r,start,end,n) {
    for(let i=top.length?1:0;i<=n;i++){
      const angle=start+(end-start)*i/n
      const u=Math.cos(angle), v=Math.sin(angle)
      top.push([cx+r*u,cy+r*v,u,v])
    }
  }
  const shoulder=y+(crown-corner)*Math.sin(a)
  arc(x,shoulder,corner,0,a,4)
  arc(0,y,crown,a,Math.PI-a,7)
  arc(-x,shoulder,corner,Math.PI-a,Math.PI,4)
  return top.concat(top.map(([x,y,u,v])=>[-x,224-y,-u,-v]))
}

function circle(x,y,r,n,rotation=0) {
  return Array.from({length:n},(_,i)=>{
    const a=rotation+tau*i/n
    return new T.Vector2(x+r*Math.sin(a),y-r*Math.cos(a))
  })
}

function windowRim(inset) {
  const points=roundPlan(57-2*inset,16-2*inset,2.4-inset).getPoints(3)
  points.pop()
  for(const v of points)v.y+=141
  return points
}

// Black print on the recessed white flag. These are solid-colour shapes
// so the lettering and open shackle take the same light as the insert.
function indicator(p,z) {
  const flag=new T.ShapeGeometry(new T.Shape(windowRim(1.25)))
  mesh(p,mat(0xf0eee9,{roughness:.31}),uv(flag.scale(.001,.001,.001)),0,0,z).name='Indicator enamel'
  const icon=new T.Shape().moveTo(-22,-4.6).lineTo(-15,-4.6).lineTo(-15,.5)
    .lineTo(-20,.5).lineTo(-20,2).bezierCurveTo(-20,4.8,-16.8,4.8,-16.8,2)
    .lineTo(-15.5,2).bezierCurveTo(-15.5,6.5,-21.3,6.5,-21.3,2)
    .lineTo(-21.3,.5).lineTo(-22,.5)
  const letter=(x,points)=>new T.Shape(points.map(([u,v])=>new T.Vector2(x+u,v-3)))
  const v=letter(-11,[[0,6],[1.4,6],[2.8,1.55],[4.2,6],[5.6,6],[3.5,0],[2.1,0]])
  function a(x) {
    const s=letter(x,[[0,0],[2.2,6],[3.6,6],[5.8,0],[4.4,0],[4,1.3],[1.8,1.3],[1.35,0]])
    s.holes.push(letter(x,[[2.15,2.4],[3.65,2.4],[2.9,4.55]]))
    return s
  }
  const c=new T.Shape().moveTo(5.65,1.65).bezierCurveTo(4,4.4,.5,3.1,.5,0)
    .bezierCurveTo(.5,-3.3,4.4,-4.3,5.7,-1.5).lineTo(4.55,-.95)
    .bezierCurveTo(3.7,-2.65,1.82,-2,1.82,0).bezierCurveTo(1.82,2,3.7,2.65,4.5,1.05)
  const n=letter(12.6,[[0,0],[0,6],[1.3,6],[3.9,2.2],[3.9,6],[5.1,6],[5.1,0],[3.8,0],[1.2,3.85],[1.2,0]])
  const t=letter(18.5,[[0,6],[5.1,6],[5.1,4.85],[3.2,4.85],[3.2,0],[1.9,0],[1.9,4.85],[0,4.85]])
  const print=new T.ShapeGeometry([icon,v,a(-5.4),c,a(6.15),n,t],6)
  mesh(p,mat(0x1a1b1d,{roughness:.45}),uv(print.scale(.001,.001,.001)),0,.141,z+.0001).name='Sign · VACANT'
}

export function privacy(latch,approach,kick) {
  const p=group(latch,'Privacy latch · plate')
  const depth=approach?10.8:5, roll=approach?3.8:1.9
  const pos=[], normals=[], colors=[], index=[]
  function point(x,y,z,tone) {
    pos.push(x*.001,y*.001,z*.001)
    colors.push(tone,tone,tone)
    return pos.length/3-1
  }
  function band(a,b,skip) {
    for(let i=0;i<a.length;i++){
      if(i===skip)continue
      const j=(i+1)%a.length
      index.push(a[i],a[j],b[i],b[i],a[j],b[j])
    }
  }
  function flat(loop,z,tone,holes=[]) {
    const ids=[loop,...holes].flat().map(v=>point(v.x,v.y,z,tone))
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(loop,holes))index.push(ids[a],ids[b],ids[c])
  }
  const edge=contour()
  const row=(z,inset,tone,angle)=>edge.map(([x,y,u,v])=>{
    normals.push(u*Math.cos(angle),v*Math.cos(angle),Math.sin(angle))
    return point(x-u*inset,y-v*inset,z,tone)
  })
  // The leaf closes the back. A narrow dark foot and rolled lip catch the
  // grazing reflections seen as the door opens at 02:01–02:02.
  let last=row(0,.65,.32,0)
  function step(next,skip) { band(last,next,skip); last=next }
  step(row(.65,0,.72,0))
  const middle=edge.length/4-1
  step(row(depth-roll,0,1,0),approach?middle:undefined)
  for(let i=1;i<=4;i++){
    const a=i*tau/16
    step(row(depth-roll+roll*Math.sin(a),roll*(1-Math.cos(a)),1,a))
  }
  const face=edge.map(([x,y,u,v])=>new T.Vector2(x-u*roll,y-v*roll))
  const ring=(loop,z,tone)=>loop.map(v=>point(v.x,v.y,z,tone))
  if(approach){
    // A small recessed fixing breaks the highlight across the top edge.
    // Work in the horizontal facet's plane, with its second axis along -Z.
    const start=pos.length, [x,y]=edge[middle], z=depth-roll
    const patch=[[-x,-z],[x,-z],[x,-.65],[-x,-.65]].map(v=>new T.Vector2(...v))
    const seat=circle(0,-3.85,2.2,12), socket=circle(0,-3.85,1.25,12)
    flat(patch,y,1,[seat])
    band(ring(seat,y,.57),ring(socket,y-.22,.33))
    band(ring(socket,y-.22,.17),ring(socket,y-1.35,.07))
    flat(socket,y-1.35,.05)
    for(let i=start;i<pos.length;i+=3){
      const v=pos[i+1]
      pos[i+1]=pos[i+2]
      pos[i+2]=-v
    }
  }
  // Follow the same 14 stations as the existing upper rose in lever.js.
  // The clearance narrows toward the leaf, leaving a dark reveal at the rim.
  const bore=circle(0,92,25,14)
  const holes=[bore]
  band(ring(bore,depth,.77),ring(circle(0,92,24.15,14),depth-.8,.29))
  band(ring(circle(0,92,24.15,14),depth-.8,.29),ring(circle(0,92,24.05,14),0,.09))
  if(approach){
    const rim=windowRim(0), lip=windowRim(.72)
    holes.push(rim)
    band(ring(rim,depth,.88),ring(lip,depth-.54,.46))
    band(ring(lip,depth-.54,.24),ring(windowRim(1.25),depth-1.4,.12))
    indicator(p,(depth-1.4)*.001)
  }
  for(const x of [-29.4,29.4]){
    const seat=circle(x,92,4.05,12)
    const head=circle(x,92,3.6,12)
    holes.push(seat)
    band(ring(seat,depth,.65),ring(head,depth-.46,.16))
    const cap=circle(x,92,3.2,12)
    band(ring(head,depth-.46,.91),ring(cap,depth+.16,1.26))
    const cross=circle(x,92,1.96,8,x<0?.34:-.77)
    for(let i=1;i<8;i+=2)cross[i].lerp(new T.Vector2(x,92),.65)
    flat(cap,depth+.16,1.35,[cross])
    band(ring(cross,depth+.16,.26),ring(cross,depth-.64,.08))
    flat(cross,depth-.64,.045)
  }
  flat(face,depth,1,holes)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index)
  g.computeVertexNormals()
  // Use analytic normals on the rolled edge only, keeping its highlight
  // independent of the triangle lengths across the broad face.
  g.attributes.normal.array.set(normals)
  const satin=mat('steel',{color:0xaeb2b5,metalness:kick.metalness+.15,roughness:kick.roughness,vertexColors:true})
  mesh(p,satin,uv(g)).name='Satin cover and countersunk fasteners'
  return p
}
