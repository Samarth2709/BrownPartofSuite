import {ExtrudeGeometry, Shape, Vector2} from 'three'
import {mat, mesh, uv} from '../kit.js'
import {sheet, slab} from '../common/forms.js'

// Half sections in mm, from the ceiling down the side to the underside.
// Inset the end bevels so the folds keep their full width along the run.
function section(half,length,bevel) {
  const outline=[...half,...half.slice().reverse().map(([z,d])=>[-z,d])]
  const shape=new Shape(outline.map(([z,d])=>new Vector2(z*.001,-d*.001)))
  const g=new ExtrudeGeometry(shape,{
    depth:length-2*bevel,bevelSize:bevel,bevelThickness:bevel,
    bevelOffset:-bevel,bevelSegments:2
  })
  g.translate(0,0,bevel-length/2).rotateY(-Math.PI/2)
  return uv(g)
}

function lens(task) {
  // The wrap turns under the rolled lip. Only the shallow crown is fluted.
  const side=[[56,40.5],[58.4,44.5],[59,47],[58.8,57],[58,63],
    [56.5,68],[54,72],[51,75],[47,77.2]]
  const profile=side.map(([z,d])=>[-z,d])
  for(let i=0;i<=70;i++){
    const z=1.2*i-42
    profile.push([z,81.5-2.8*(z/42)**2-(i%2 ? 0 : .24)])
  }
  profile.push(...side.reverse())
  let distance=0
  const arc=profile.map(([z,d],j)=>{
    if(j)distance+=Math.hypot(z-profile[j-1][0],d-profile[j-1][1])
    return distance*.001
  })
  const acrylic=mat('diffuser',{emissive:0xfffcf6,emissiveIntensity:8.3})
  // Turn the last two millimetres up inside the retaining caps.
  const span=[[-.605,1.2],[-.603,0],[.603,0],[.605,1.2]]
  const strip=sheet(task,acrylic,span.length-1,profile.length-1,(u,v,i,j)=>{
    const [z,d]=profile[j], [x,tuck]=span[i]
    return [x,(tuck-d)*.001,z*.001,x,arc[j]]
  })
  // Each prism needs independent facet normals at the crest and valley.
  strip.geometry=strip.geometry.toNonIndexed()
  strip.geometry.computeVertexNormals()
  strip.name='Prismatic acrylic wrap'
}

export function taskLamp(task) {
  const channel=section([
    [59,0],[59,1.8],[62.5,1.8],[64,3.3],[64,32],[63,33.5],
    [63,35.4],[65.6,36.6],[67,38.4],[67,41.8],[66,43.3],[64,44]
  ],1.21,.0005)
  mesh(task,'whiteMetal',channel).name='Folded enamel channel'
  lens(task)

  const nylon=mat('plastic',{color:0xe4e2db,roughness:.46})
  const cap=section([
    [62,1.2],[64.6,2.4],[65.8,4.8],[65.8,33],[66.9,37.5],[66.9,42],
    [65.8,44.5],[61.5,47],[61,57],[60,64],[58,69],[55,73.6],
    [51.5,76.8],[47,79],[42,80],[24,81],[6,81.5]
  ],.011,.0008)
  for(const end of [-1,1]){
    mesh(task,nylon,cap,end*.6095).name='Snap-on end cap'
    for(const side of [-1,1]){
      const clip=slab(task,nylon,end*.596,-.023,side*.0645,
        .024,.0022,.011,.003,.0005,3)
      clip.rotation.x=side*Math.PI/2
      clip.name='Retaining tongue'
    }
  }
}
