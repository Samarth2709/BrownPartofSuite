import * as T from 'three'
import {block, box, group, mat, mesh, uv} from '../kit.js'
import {pi, seeded, sheet} from '../common/forms.js'

// A single pressed sheet. Its back and front edges run along local X.
// The dark rows are punched through. Between them the same die leaves
// shallow, closed impressions, particularly visible looking down the sill.
function grille(g,w,h,d) {
  const positions=[], colors=[], indices=[]
  const rand=seeded(206)
  function vertices(points,shade=1) {
    const start=positions.length/3
    for(const p of points) {
      positions.push(...p)
      colors.push(shade,shade,shade)
    }
    return start
  }
  function face(points,shade) {
    const start=vertices(points,shade)
    for(let i=2;i<points.length;i++)indices.push(start,start+i-1,start+i)
  }
  const rectangle=(l,r,b,f,y=h)=>[[l,y,b],[r,y,b],[r,y,f],[l,y,f]]
  const flat=(l,r,b,f)=>face(rectangle(l,r,b,f).reverse())
  function band(outside,inside,shade) {
    for(let i=0;i<outside.length;i++){
      const j=(i+1)%outside.length
      face([outside[i],inside[i],inside[j],outside[j]],shade)
    }
  }

  // Fold the cover down into the reveals between the four casing panels.
  const x0=.025,x1=w-x0,z0=.019,z1=d-.025
  const edge=y=>rectangle(x0-.0008,x1+.0008,z0-.0008,z1+.0008,y)
  band(rectangle(.018,w-.018,.012,d-.018,h-.012),edge(h-.012),.43)
  band(edge(h-.012),edge(h-.0008),.62)
  band(edge(h-.0008),rectangle(x0,x1,z0,z1),.94)

  // Approximate spacing from the wide view and the close pass at 1:35.
  const pitch=w*.0845, row=.0124, center=d*.54
  const left=w*.144-pitch/4, right=left+8.5*pitch
  const back=center-5*row, front=center+5*row
  flat(right,x1,z0,z1)
  flat(left,right,z0,back)
  flat(left,right,front,z1)

  // The controls are concealed by a flush hatch at the left end. Dress
  // the two folded edges separately so a narrow shadow remains between them.
  const a=.068,b=.176,c=center-.071,e=center+.071
  flat(x0,a,z0,z1)
  flat(b,left,z0,z1)
  flat(a,b,z0,c)
  flat(a,b,e,z1)
  const rim=(inset,y)=>rectangle(a+inset,b-inset,c+inset,e-inset,y)
  band(rim(0,h),rim(.0006,h-.0006),.94)
  band(rim(.0006,h-.0006),rim(.0006,h-.0035),.58)
  band(rim(.0006,h-.0035),rim(.0018,h-.0035),.34)
  band(rim(.0018,h-.0035),rim(.0018,h-.0009),.66)
  band(rim(.0018,h-.0009),rim(.0025,h-.0002),.96)
  face(rim(.0025,h-.0002).reverse(),.985)

  for(let col=0;col<17;col++)for(let j=0;j<10;j++){
    const x=left+(col+.5)*pitch/2, z=back+(j+.5)*row
    const open=col%2===0
    const cell=rectangle(x-pitch/4,x+pitch/4,z-row/2,z+row/2)
    // Eight corners keep the short ends slightly rounded. The lower rim
    // of each opening is below the rolled highlight on the enamel.
    function slot(inset,y) {
      const l=x-.026+inset,r=x+.026-inset,b=z-.00255+inset,f=z+.00255-inset
      const k=.00125-inset*.55
      return [[l+k,y,b],[r-k,y,b],[r,y,b+k],[r,y,f-k],
              [r-k,y,f],[l+k,y,f],[l,y,f-k],[l,y,b+k]]
    }
    // Slightly dulled paint at the lips fades back to clean enamel
    // across the webs. Keep the bevel normals separate from the flat top.
    const outer=slot(0,h)
    const stock=vertices(cell), hole=vertices(outer,1-rand()*(open ? .045 : .018))
    for(let s=0;s<4;s++){
      const a=stock+s, b=stock+(s+1)%4, k=hole+2*s
      indices.push(a,hole+(2*s+7)%8,k, a,k,k+1, a,k+1,b)
    }
    const lip=slot(.00045,h-(open ? .0004 : .00022))
    band(outer,lip,.95-rand()*.04)
    if(open)band(lip,slot(.00045,h-.002),.47+rand()*.07)
    else face(lip.reverse(),.875+rand()*.035)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  const paint=mat('whiteMetal',{color:0xedece7,roughness:.38,vertexColors:true})
  mesh(g,paint,uv(geometry)).name='Punched discharge grille and control hatch'
}

export function convector(p,f) {
  const w=f.high-f.low,h=f.h,d=f.d
  const g=group(p,'Enamel convector housing',.016,0,f.high,pi/2)
  block(g,w*.5,h*.5,d*.5,w,h,d)

  const enamel=mat('whiteMetal',{color:0xebeae5,roughness:.375})
  const plinth=mat('whiteMetal',{color:0x86857d,roughness:.56})
  const inner=mat('whiteMetal',{color:0x474644,roughness:.64})
  const foot=.056, base=foot+.002, deck=h-.044
  box(g,plinth,w/2,(foot+.006)/2,d/2,w-.047,foot+.006,d-.043,.002,1)
  box(g,inner,w/2,(base+deck)/2,d/2,w-.018,deck-base,d-.016,.002,1)

  // The front apron turns over the top edge. Both end cheeks have their
  // own return and are separated from the apron by narrow vertical joints.
  const y=(h+foot)/2
  for(const x of [.01125,w-.01125])
    box(g,enamel,x,y,d/2,.0225,h-foot,d,.0018,2)
  box(g,enamel,w/2,y,d-.0115,w-.048,h-foot,.023,.0022,2)
  box(g,enamel,w/2,y,.0085,w-.048,h-foot,.017,.0015,1)
  grille(g,w,h,d)

  // An inset bank of folded fins catches glints below the actual cutouts.
  // Run across the slot width to get parallax even looking straight down.
  const fins=mat('whiteMetal',{color:0x5b5955,roughness:.58,metalness:.27})
  const core=sheet(g,fins,196,1,(u,v,i)=>{
    const x=.18+u*(w-.44), z=d*.54+(.5-v)*.17
    return [x,deck+(i%2)*.020,z,x,-z]
  })
  // The sharp creases must not share normals across opposing facets.
  core.geometry=core.geometry.toNonIndexed()
  core.geometry.computeVertexNormals()
  core.name='Recessed heat exchanger'
  return g
}
