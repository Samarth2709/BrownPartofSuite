import {BufferGeometry, Float32BufferAttribute} from 'three'
import {group, mat, mesh} from '../kit.js'
import {tau} from '../common/forms.js'

const sides=24, mm=.001, pitch=9

// One indexed surface per finish. Each section runs from the underside up
// the shell, or from the shell around the rolled lip and down the lining.
function surface(parent,name,finish) {
  const positions=[],normals=[],tex=[],indices=[]
  function section([x,y,z],rows,down) {
    const start=positions.length/3
    let distance=0
    for(let j=0;j<rows.length;j++){
      const [r,h]=rows[j], [a,b]=rows[j-1]??rows[j], [c,d]=rows[j+1]??rows[j]
      const len=Math.hypot(d-b,c-a)
      distance+=Math.hypot(r-a,h-b)
      for(let i=0;i<=sides;i++){
        const angle=tau*(i%sides)/sides, s=Math.sin(angle), t=Math.cos(angle)
        const k=positions.length/3, prev=k-sides-1
        positions.push((x+r*s)*mm,(y+h)*mm,(z+r*t)*mm)
        normals.push(s*(d-b)/len,(a-c)/len,t*(d-b)/len)
        tex.push(i/sides*tau*46*mm,distance*mm)
        if(j && i<sides)indices.push(prev,prev+1,k,k,prev+1,k+1)
      }
    }
    // Planar fan for the stamped floor. Copy the edge to keep its flat
    // normals separate from the surrounding bevel and close the axis.
    const center=positions.length/3, edge=down?start:center-sides-1
    const sign=down?-1:1, height=positions[edge*3+1]
    positions.push(x*mm,height,z*mm)
    normals.push(0,sign,0)
    tex.push(0,0)
    for(let i=0;i<sides;i++){
      const k=(edge+i)*3, u=positions[k], v=positions[k+2]
      positions.push(u,height,v)
      normals.push(0,sign,0)
      tex.push(u-x*mm,-sign*(v-z*mm))
      const a=center+1+i, b=center+1+(i+1)%sides
      if(down)indices.push(center,b,a)
      else indices.push(center,a,b)
    }
  }
  function build() {
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(positions,3))
    g.setAttribute('normal',new Float32BufferAttribute(normals,3))
    g.setAttribute('uv',new Float32BufferAttribute(tex,2))
    g.setIndex(indices)
    mesh(parent,finish,g).name=name
  }
  return {section,build}
}

export function stacked(shelves,top) {
  const g=group(shelves,'Nested picnic cups',.348,top,.216)
  const red=surface(g,'Tapered shells and grip rings',mat('plastic',{color:0xd41432,roughness:.27}))
  const white=surface(g,'Rolled lips and inner liners',mat('plastic',{color:0xfff2ee,roughness:.29}))

  // Radius and height in mm. Only the outer cup exposes the pressed ribs.
  const shell=[[26,1.6],[27.8,0],[29.7,0],[30.3,.65],[30.55,8],[32.3,8.8]]
  for(const h of [48,54,98]){
    const r=31.2+h/8
    shell.push([r,h],[r+.69,h+.55],[r+.82,h+1.6],[r+.27,h+2.16])
  }
  const neck=[45.3,112.8]
  const lip=[neck,[46.45,112.38],[47.55,112.98],[47.95,114.08],
    [47.42,115.32],[46.18,115.85],[45.04,115.21],[44.85,112.8]]
  const nested=[[26,1.2],[29.65,0],[30.55,8],[32.3,8.8],neck]
  // Each foot lands on an annular stacking ledge in the cup below it.
  const ledge=[[31.875,pitch],[29.05,pitch],[29.05,2.15]]
  const floor=[[31.9,9.4],[30.1,8.25],[29.35,.9],[26.3,2.18],
    [18.4,2.18],[17.45,2.55],[16.4,2.18]]
  const offsets=[[0,0],[-.38,.21],[-.69,-.1],[-1.1,.04]]
  offsets.forEach(([x,z],i)=>{
    const origin=[x,i*pitch,z]
    red.section(origin,i?nested:[...shell,neck],true)
    white.section(origin,lip.concat(i===offsets.length-1?floor:ledge),false)
  })
  red.build()
  white.build()
  return g
}
