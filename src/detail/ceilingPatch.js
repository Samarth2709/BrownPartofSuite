import * as T from 'three'
import { group, mat } from '../kit.js'
import { sheet } from '../common/forms.js'
import { living } from '../layout.js'

// Ceiling plan in mm. The two tips flank a shallow scoop on the -Z end.
// The third coordinate is the outward normal angle from -Z towards +X.
const tip=[
  [4,-29,0],[7,-29.35,-14],[9.4,-30.45,-36],[11.25,-32.4,-55],
  [12.55,-35,-68],[13.6,-37.75,-65],[14.8,-39.7,-47],[16.3,-40.7,-23],
  [18,-41,0],[21.2,-40.54,17],[24.2,-39.08,36],[26.7,-36.63,56],
  [28.55,-33.36,67],[29.65,-29.4,80],[30,-25,90]
]
// A soft, slightly lighter band crosses the otherwise plain charcoal face.
const half=[...tip,[30,-5,90,.97],[30,4,90,1.07],[30,12,90,1.25],
  [30,19,90,1.13],[30,26,90],[30,29,90],[29.59,32.11,105],
  [28.39,35,120],[26.49,37.49,135],[24,39.39,150],[21.11,40.59,165],[18,41,180]]
const rim=half.concat(half.slice().reverse().map(([x,z,a,t])=>[-x,z,-a,t]))
const n=rim.length
// Drop below plaster, inset, normal tilt from down, and edge tint.
const profile=[[-.12,.25,180,.5],[.13,.045,93,.63],[1.2,0,90,.86],
  [1.5,.08,60,.96],[1.72,.30,30,1],[1.8,.6,0,1]]

export function ceilingPatch(p) {
  const g=group(p,'Notched ceiling patch',3.413,living.y+living.h,4.735,-.089)
  const finish=mat(0x292a35,{roughness:.46,vertexColors:true})
  const normals=[],colors=[]
  const patch=sheet(g,finish,n,profile.length-1,(u,v,i,j)=>{
    const [x,z,angle,tone=1]=rim[i%n], [drop,inset,tilt,tint]=profile[j]
    const a=angle*Math.PI/180,b=tilt*Math.PI/180
    const nx=Math.sin(a),nz=-Math.cos(a)
    normals.push(nx*Math.sin(b),-Math.cos(b),nz*Math.sin(b))
    colors.push(tint*tone,tint*tone,tint*tone)
    const X=(x-inset*nx)*.001,Z=(z-inset*nz)*.001
    return [X,-drop*.001,Z,X,Z]
  })
  patch.name='Charcoal face and rolled edge'
  const geo=patch.geometry,idx=Array.from(geo.index.array)
  const front=(n+1)*(profile.length-1)
  function cap(a,b,c) {
    idx.push(front+a,front+b,front+c,c,b,a)
  }
  // Only the notched end is concave. Join the remaining pairs across the
  // width so the broad highlight runs uninterrupted between the sides.
  const end=tip.map((_,i)=>i),ids=end.map(i=>n-1-i).reverse().concat(end)
  const pos=geo.attributes.position
  const plan=ids.map(i=>new T.Vector2(pos.getX(front+i),pos.getZ(front+i)))
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(plan,[]))cap(ids[a],ids[b],ids[c])
  for(let i=tip.length-1;i<half.length-1;i++){
    cap(n-1-i,i,i+1)
    cap(n-1-i,i+1,n-2-i)
  }
  geo.setIndex(idx)
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}
