import * as T from 'three'
import { group, mat, mesh } from '../kit.js'

const sides=32
const radii=[.14,.28,.43,.58,.74,.88,.97,.995]
const bell=x=>Math.exp(-x*x)

export function hallPaper(p) {
  const g=group(p,'Paper scrap by the landing baseboard',8.295,0,2.068,.67)
  const pos=[],tex=[],colors=[],index=[]

  // Millimetres. The crease runs diagonally across the scrap, fading out
  // before the worn edge. One lip lifts more than the other.
  function point(a,r,ply) {
    const wear=.8*Math.sin(3*a)+.55*Math.cos(5*a)+.38*Math.sin(11*a)
    const x=r*(34+wear)*Math.cos(a), z=r*(37+wear)*Math.sin(a)
    const d=x-6+1.5*Math.sin(.12*z), fade=bell(z/22)
    const fold=(3.6*bell((d+11)/7)+1.9*bell((d-12)/8))*fade
    const curl=r**5*(1.1+.7*Math.sin(4*a)+2.4*bell((x+25)/10)*bell((z-22)/14))
    const y=Math.max(0,fold+curl-.55)+ply
    const tone=1-.33*bell(d/9)*fade-.09*r**6
    pos.push(x*.001,y*.001,z*.001)
    tex.push(x*.001,-z*.001)
    colors.push(tone,tone,tone)
    return pos.length/3-1
  }

  // Continue the underside around the thin rolled edge and back over the
  // top. Matching rings keep the two sides of the fold the same thickness.
  let previous=[point(0,0,0)]
  function ring(r,ply) {
    const row=Array.from({length:r?sides:1},(_,i)=>point(i*2*Math.PI/sides,r,ply))
    for(let i=0;i<sides;i++) {
      const j=(i+1)%sides
      const a=previous[i]??previous[0], b=previous[j]??previous[0]
      const c=row[i]??row[0], d=row[j]??row[0]
      if(c!==d)index.push(a,c,d)
      if(a!==b)index.push(a,d,b)
    }
    previous=row
  }
  for(const r of radii)ring(r,0)
  ring(1,.29)
  for(const r of radii.slice().reverse())ring(r,.58)
  ring(0,.58)

  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const stock=mat('paper',{color:0xf4f3ed,roughness:.92,vertexColors:true})
  mesh(g,stock,geo).name='Rounded scrap with a shallow crease'
  return g
}
