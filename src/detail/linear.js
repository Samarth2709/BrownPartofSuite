import * as T from 'three'
import {box, mat, mesh, uv} from '../kit.js'
import {seeded, sheet, tau} from '../common/forms.js'

// Symmetric sections across the strip, [half width, drop] in millimetres.
// The end mouldings hide the cut ends of the folded channel.
function section(half,length,bevel=0) {
  const outline=[...half,...half.slice().reverse().map(([z,d])=>[-z,d])]
  const shape=new T.Shape(outline.map(([z,d])=>new T.Vector2(z*.001,-d*.001)))
  const g=new T.ExtrudeGeometry(shape,{
    depth:length-2*bevel,bevelEnabled:bevel>0,bevelSize:bevel,
    bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:1
  })
  g.translate(0,0,bevel-length/2).rotateY(-Math.PI/2)
  return uv(g)
}

const channel=section([
  [61,0],[61,1.7],[65.2,1.7],[66.8,2.4],[67.5,4.1],[67.5,32.9],
  [66.7,34.2],[66.7,35.6],[68.9,36.8],[70,38.5],[70,41.6],
  [69.4,43],[67.8,44],[59.4,44],[58.4,43.2],[58.4,40.7],
  [59.6,39.7],[59.6,38.2]
],1.2126)
const cap=section([
  [64,1.3],[66.8,2.1],[68.8,4.7],[68.8,34],[69.8,38.2],[69.8,42.2],
  [68.7,44.5],[61.2,46.2],[60.2,53],[58.4,59.6],[54.8,65.4],
  [49,70.1],[42,72.6],[28,74.4],[8,75.5]
],.009,.00065)

// The recess at the ceiling and the hem are too thin for the lightmap.
const tint=[], pos=channel.attributes.position
for(let i=0;i<pos.count;i++){
  const d=-pos.getY(i)*1000, z=Math.abs(pos.getZ(i))*1000
  const value=d<2 ? .36 : z<59.7 && d<43.5 ? .19 : z<67 && d>33 && d<36 ? .53 : 1
  tint.push(value,value,value)
}
channel.setAttribute('color',new T.Float32BufferAttribute(tint,3))
const enamel=mat('whiteMetal',{roughness:.36,vertexColors:true})
const nylon=mat('plastic',{color:0xe6e4dc,roughness:.47})
const chip=uv(new T.ShapeGeometry(new T.Shape([
  [-2.7,.2],[-1.1,-.8],[.3,-.5],[1.7,-.9],[2.2,.15],[.4,.7]
].map(([x,z])=>new T.Vector2(x*.001,z*.001)))).rotateX(Math.PI/2))

// Two rows of chips seen through milky acrylic. The thick returns and the
// ends under the caps transmit much less than the broad central face.
function transmission() {
  const w=512,h=96, data=new Uint8Array(w*h*4), random=seeded(206)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=(i+.5)/w, v=Math.abs(2*(j+.5)/h-1)
    const end=T.MathUtils.smoothstep(Math.min(u,1-u),.002,.038)
    const side=T.MathUtils.smoothstep(v,.45,.91)
    const row=Math.exp(-((v-.25)**2)/.032)
    const flux=.84+.113*row*(1-.24*Math.cos(tau*48*u))+.035*(random()-.5)
    const value=Math.round(255*flux*(.14+.86*end)*(1-.925*side))
    data.set([value,value,value,255],4*(j*w+i))
  }
  const map=new T.DataTexture(data,w,h)
  map.name='Bedroom strip · diffused LED rows'
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

const opal=mat('diffuser',{color:0xedece7,roughness:.39,
  emissive:0xfff5eb,emissiveIntensity:7.6}).clone()
opal.emissiveMap=transmission()
const dark=mat('white',{color:0xedece7,roughness:.39,emissiveIntensity:0,
  map:null,roughnessMap:null,normalMap:null,userData:{noBake:true}})

// The unlit strip at 2:56.25 shows the rounded shoulder catching the window.
// Preserve the old lens midpoint and bounds for the emission-axis lookup.
let lens
function cover(p,m) {
  if(lens)return mesh(p,m,lens,0,-.056,0)
  const side=[[55,36.5],[57,40],[58,46.8],[57.6,52.5],[56.1,58],
    [53.5,62.8],[50,66.6],[45.5,69.5]]
  const profile=side.map(([z,d])=>[-z,d])
  for(let i=-34;i<=34;i++){
    const z=1.2*i
    profile.push([z,75.5-3.9*(i/34)**2-(i%2 ? .24 : 0)])
  }
  profile.push(...side.reverse())
  const arc=[0]
  for(let j=1;j<profile.length;j++){
    const [z,d]=profile[j], [a,b]=profile[j-1]
    arc.push(arc[j-1]+Math.hypot(z-a,d-b))
  }
  const span=[-.6065,-.604,.604,.6065]
  const panel=sheet(p,m,3,profile.length-1,(u,v,i,j)=>{
    const [z,d]=profile[j], x=span[i]
    const tuck=Math.abs(x)>.604 ? (d-36.5)*.035 : 0
    return [x,(56-d+tuck)*.001,z*.001,x/1.213+.5,arc[j]/arc.at(-1)]
  })
  // Keep the two optical facets at each ridge independent.
  lens=panel.geometry=panel.geometry.toNonIndexed()
  lens.computeVertexNormals()
  panel.position.y=-.056
  return panel
}

export function linear(p2,id) {
  mesh(p2,enamel,channel).name='Folded enamel housing'
  const surface=id==='C' ? dark : (id==='D'||id==='B') ? opal.clone() : opal
  if(id==='D'||id==='B')surface.userData.circuit=id==='D'?2:3
  cover(p2,surface).name='Prismatic acrylic diffuser'
  for(const end of [-1,1]){
    mesh(p2,nylon,cap,end*.6105).name='Snap-on end cap'
    for(const side of [-1,1])
      box(p2,nylon,end*.596,-.021,side*.0679,.022,.009,.002,.0008,1).name='Cap latch'
  }
  for(const [x,z,s] of [[-.489,.066,.86],[-.481,.0666,.37],[.574,-.064,.6]]){
    const nick=mesh(p2,0xa19f95,chip,x,-.04412,z)
    nick.name='Chipped edge of enamel'
    nick.scale.setScalar(s)
  }
}
