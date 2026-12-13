import * as T from 'three'
import { box, group, mat, mesh, rod } from '../kit.js'
import { extrude, roundPlan } from '../common/forms.js'

// At 1:19.25 the whole right edge is visible above the sack. The cover is
// square, with a narrow return and a nearly flush, unbroken painted leaf.
function hatch(p) {
  const pos=[],normal=[],uv=[],color=[],index=[]
  // Trace a single skin from just inside the wall, over the flange and
  // through the seam. Dimensions in mm, normal angle measured from +Z.
  function ring(inset,z,angle,shade=1) {
    const half=347-inset,r=3.2
    const path=roundPlan(2*half,2*half,r).getPoints(2).slice(0,-1)
    const a=angle*Math.PI/180,start=pos.length/3
    for(const [i,{x,y}] of path.entries()) {
      const nx=x-T.MathUtils.clamp(x,r-half,half-r)
      const ny=y-T.MathUtils.clamp(y,r-half,half-r)
      const k=Math.sin(a)/Math.hypot(nx,ny)
      pos.push(x*.001,y*.001,z*.001)
      normal.push(nx*k,ny*k,Math.cos(a))
      color.push(shade,shade,shade)
      uv.push(x*.001,y*.001)
      if(start) {
        const j=start+i,l=start+(i+1)%path.length,n=path.length
        index.push(j-n,l-n,j,l-n,l,j)
      }
    }
    return start
  }
  ring(0,-.5,90)
  ring(.08,2.65,84)
  ring(.52,3.64,46)
  ring(1.65,4.1,0)
  ring(24.6,4.1,0)
  ring(25.55,3.74,-47,.93)
  ring(26,1.1,-68,.36)
  ring(27.8,1.1,68,.36)
  ring(28.12,3.12,57,.89)
  const edge=ring(29,3.55,0,.98)
  const center=pos.length/3
  pos.push(0,0,.00355)
  normal.push(0,0,1)
  uv.push(0,0)
  color.push(.98,.98,.98)
  for(let i=edge;i<center;i++)index.push(i,i+1===center?edge:i+1,center)
  const g=new T.BufferGeometry()
  for(const [key,values,size] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',color,3]])
    g.setAttribute(key,new T.Float32BufferAttribute(values,size))
  g.setIndex(index)
  const enamel=mat('whiteMetal',{color:0xf1eee6,roughness:.43,vertexColors:true})
  mesh(p,enamel,g,.65,.629,0).name='Folded rim and inset leaf'
}

function bracket(p) {
  const b=group(p,'Bent wall clip',1.296,.882,0)
  const steel=mat('steel',{color:0xa7a69e,metalness:.62,roughness:.38})
  // Side section of the bent plate. Extrude across its width, retaining
  // the small turned-up edge visible in profile on the walk to the window.
  const section=new T.Shape([
    [28,-.2],[28,1.75],[-24,1.75],[-25.5,2.7],[-26,4],
    [-26,10],[-25.3,11.4],[-22.2,12],[-22.5,13.8],
    [-26.4,13.1],[-28,11],[-28,3],[-27,.9],[-25,-.2]
  ].map(([y,z])=>new T.Vector2(y*.001,-z*.001)))
  extrude(b,steel,section,0,0,0,.039,.00036,2).rotation.z=Math.PI/2
  for(const y of [-.018,.019]) {
    rod(b,'aluminum',0,y,.0018,0,y,.0039,.0046,.0034,12)
    box(b,0x575752,0,y,.00397,.005,.00095,.00024).rotation.z=y*38
  }
  // Two small chips in the paint directly below the mounting screws.
  for(const [x,y,r] of [[0,-.087,.005],[.002,-.114,.0034]]) {
    const chip=rod(b,0xb8aa95,x,y,-.0002,x,y,.00065,r*1.42,r,7)
    chip.scale.x=1.23
    rod(b,0x7e7161,x,y,.0004,x,y,.001,r*.75,r*.64,7)
  }
}

export function lowerPanel(p) {
  const g=group(p,'Kitchen lower access hatch',0,0,.11)
  hatch(g)
  bracket(g)
  return g
}
