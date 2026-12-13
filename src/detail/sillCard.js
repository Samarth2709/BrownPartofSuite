import * as T from 'three'
import {box, group, mat, mesh} from '../kit.js'
import {seeded, sheet} from '../common/forms.js'

const {sin, cos, min, max, exp, hypot} = Math
const bell = (x, r) => exp(-((x/r)**2))
const mix = (a,b,t) => a+(b-a)*t

// Z, height and the two ends of each crosswise fold in millimetres.
// Follow the fabric out along the sill, twice around the low front lip,
// up into the pointed corner at the sash, then back over the loose pile.
const folds = [
  [-61,2,32,169],[-34,0,24,196],[10,0,13,209],[44,0,8,212],
  [68,1,15,201],[80,4,21,188],[85,9,23,177],[81,15,21,172],
  [61,17,17,169],[42,14,11,177],[24,14,8,181],[18,18,6,183],
  [25,23,5,186],[49,25,7,194],[66,29,13,191],[72,36,17,183],
  [68,43,19,176],[55,48,17,173],[43,45,14,171],[30,38,12,172],
  [12,35,10,183],[-9,33,9,188],[-31,30,11,196],[-54,36,16,209],
  [-71,55,21,218],[-84,78,28,226],[-91,92,34,227],[-90,98,37,225],
  [-84,96,38,221],[-77,84,33,209],[-65,65,27,199],[-52,58,22,193],
  [-40,68,17,188],[-33,88,12,182],[-24,103,8,175],[-13,106,6,168],
  [-5,95,9,168],[4,74,13,172],[16,61,18,173],[33,62,22,169],
  [43,71,26,165],[43,80,29,163],[36,86,31,160],[23,87,37,151]
]

function drape(u,j) {
  const [depth,h,l,r]=folds[j]
  const x=mix(l,r,u)+1.8*sin(.064*depth+.066*h+5*u)
  // The bunched end is pulled towards the pumpkin. The other end flattens
  // out at the front, leaving a single stiff corner turned up at the back.
  const z=depth*(.9+.072*sin(.035*x+.6)) + 4*sin(.064*x+.031*h)
    + 2*cos(.12*x-.046*h) - 24*bell(x-196,51)*bell(depth+90,30)
  const pinch=x-86+.28*z+6*sin(.046*z)
  const valley=bell(pinch,11.5), crest=bell(pinch-15,13)
  const tuck=bell(x-142-.36*z,11)*bell(z-32,51)
  const loft=.60+.5*bell(x-52,70)+.48*bell(z+89,34)*bell(x-186,51)
    +.20*crest-.29*valley-.16*tuck+.16*bell(x-42-.32*z,11)
    +.11*sin(.093*x-.066*z)+.034*cos(.146*x+.074*z)
  const edge=min(u,1-u)
  const y=max(h*loft,1.56-edge*79, j===0 ? 1.56 : 0)
  const shade=1-.23*valley-.17*tuck-.21*bell(h-18,9)-.12*bell(edge-.024,.014)
  return {p:new T.Vector3(x*.001,y*.001,z*.001),shade}
}

function fabric(p) {
  const g=group(p,'Gathered high-visibility fabric',2.056)
  const cloth=mat('cotton',{color:0xe5fa19,roughness:.84,emissive:0xcfe300,emissiveIntensity:.065,vertexColors:true,side:T.DoubleSide})
  const tape=mat('linen',{color:0xc5c6ba,roughness:.49,metalness:.18,vertexColors:true,side:T.DoubleSide})
  const n=42, last=folds.length-1
  const rows=folds.map((_,j)=>Array.from({length:n+1},(_,i)=>drape(i/n,j)))
  // Measure down the cut before dividing at the two edges of the silver
  // insert. All three panels share the same stations along the seam.
  const distance=Array(n+1).fill(0)
  for(let j=0;j<=last;j++)for(let i=0;i<=n;i++){
    const a=rows[j][i]
    if(j)distance[i]+=a.p.distanceTo(rows[j-1][i].p)
    a.v=distance[i]
  }
  for(const [left,right,m] of [[0,4,cloth],[4,13,tape],[13,n,cloth]]){
    const colors=[]
    const panel=sheet(g,m,right-left,last,(u,v,i,j)=>{
      const k=i+left, {p,shade,v:arc}=rows[j][k]
      const tone=shade*(k===4||k===13 ? .78 : 1)
      colors.push(tone,tone,tone)
      return [p.x,p.y,p.z,k*.005,arc]
    })
    panel.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    panel.name=m===tape?'Silver woven insert':'Lemon yellow shell'
  }

  // Bound cut edge, with a real rolled profile even at the turned corners.
  const edge=[]
  for(let i=0;i<n;i++)edge.push(rows[0][i].p)
  for(let j=0;j<last;j++)edge.push(rows[j][n].p)
  for(let i=n;i>0;i--)edge.push(rows[last][i].p)
  for(let j=last;j>0;j--)edge.push(rows[j][0].p)
  // Align each section with a cloth vertex, even through the tight returns.
  const path=new T.Curve()
  const point=i=>edge[(i+edge.length)%edge.length]
  path.getPointAt=(t,out=new T.Vector3())=>out.copy(point(Math.round(t*edge.length)))
  path.getTangentAt=(t,out=new T.Vector3())=>{
    const i=Math.round(t*edge.length)
    const before=point(i).clone().sub(point(i-1)).normalize()
    return out.subVectors(point(i+1),point(i)).normalize().add(before).normalize()
  }
  const cord=new T.TubeGeometry(path,edge.length,.00145,5,true)
  const uv=cord.attributes.uv
  let arc=0
  for(let i=0;i<=edge.length;i++){
    if(i)arc+=point(i-1).distanceTo(point(i))
    for(let j=0;j<=5;j++)uv.setXY(i*6+j,arc,.0091*j/5)
  }
  mesh(g,mat('cotton',{color:0xd1df26}),cord).name='Turned binding'
}

const width=.206, height=.264
let paint
function gouache() {
  if(paint)return paint
  const w=360,h=460,rand=seeded(817)
  const rgba=new Uint8ClampedArray(w*h*4).fill(255)
  // A small original study of a seedling. The broad dry ultramarine
  // pass leaves the ivory ground visible at the upper left.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h,k=4*(x+y*w)
    const grain=rand()+rand()-1
    const rag=.006*sin(47*u)+.003*cos(113*u)+.002*sin(225*u)+.005*grain
    const low=.305+.435*u-.029*sin(5.8*u)+rag
    const high=.66+.54*u+.45*u*u-.6*rag
    const stroke=v-low
    const bristle=4*sin(213*stroke+3*u)+2*sin(731*stroke)+2*cos(1017*stroke-6*u)
    const wash=6*sin(9*u-5*v)+3*cos(21*u+8*v)+3*sin(42*u+17*v)
    const pigment=wash+bristle+13*grain
    if(v>high){
      rgba[k]=219+pigment;rgba[k+1]=193+pigment;rgba[k+2]=135+pigment
    }else if(stroke>0){
      const pool=bell(stroke-.033,.065)
      rgba[k]=24+pigment*.62
      rgba[k+1]=46+pigment*.9+16*pool
      rgba[k+2]=80+pigment+15*pool
    }else{
      rgba[k]=231+pigment
      rgba[k+1]=185+pigment+12*bell(u-.27,.36)
      rgba[k+2]=54+pigment+12*cos(4*u+3*v)
    }
  }

  // Pull a pointed brush along the stem, then press and lift for each leaf.
  function dab(u,v,r,c) {
    const x=u*w,y=v*h
    for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++){
      if(i<0||j<0||i>=w||j>=h)continue
      const a=min(1,r-hypot(x-i,y-j)+rand()*.65)
      if(a<=0)continue
      const k=4*(i+j*w)
      for(let b=0;b<3;b++)rgba[k+b]=mix(rgba[k+b],c[b]+rand()*9,a)
    }
  }
  const ink=[34,33,30]
  const stem=t=>[.192+.55*t,.166+.37*t+.045*sin(4*t)]
  for(let i=0;i<=400;i++)dab(...stem(i/400),2.9-.005*i,ink)
  for(const [t,du,dv,r] of [[.12,-.011,.12,6],[.21,.121,.005,7],[.33,-.042,.132,8],
    [.43,.15,-.034,6],[.53,-.017,.112,7],[.63,.12,-.045,7],[.74,.03,.105,6],
    [.83,.119,-.018,5],[.97,.077,.086,5]]){
    const [u,v]=stem(t)
    for(let j=0;j<=80;j++){
      const a=j/80,s=sin(Math.PI*a)
      dab(u+a*du+.012*s,v+a*dv+.009*s,.32+r*s*s,ink)
    }
  }
  for(let i=0;i<34;i++)dab(.15+.73*rand(),.22+.28*rand(),rand()**3*2.4,[131,79,29])
  const map=new T.DataTexture(new Uint8Array(rgba.buffer),w,h)
  map.name='Seedling · gouache on warm card'
  map.colorSpace=T.SRGBColorSpace
  map.repeat.set(1/width,1/height)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  paint=mat('paper',{color:0xffffff,map,roughness:.83,userData:{bakeColor:0xb4984c}})
  return paint
}

function card(p) {
  // A tent fold stands on top of the black lower rail. The leaves meet
  // at the crown and both lower edges carry weight, clear of the glazing.
  const g=group(p,'Painted folding card',2.228,.0425,-.134)
  const lean=.048,d=.0024,r=.00032
  const y=height*.5*cos(lean)+(d*.5-r)*sin(lean)
  const z=(height*.5-r)*sin(lean)+d*.5*cos(lean)
  const stock=mat('paper',{color:0xeae0c8})
  for(const s of [-1,1]){
    const leaf=group(g,s>0?'Painted leaf':'Backing leaf',0,y,s*z)
    leaf.rotation.x=-s*lean
    const board=box(leaf,stock,0,0,0,width,height,d,r,1)
    if(s<0)continue
    // Replace just the flat front, leaving the bevel and the cached
    // stock geometry intact. No second surface behind the paint.
    const face=board.geometry=board.geometry.clone()
    const ids=face.index.array, normal=face.attributes.normal, rest=[]
    for(let i=0;i<ids.length;i+=3){
      const a=ids[i],b=ids[i+1],c=ids[i+2]
      if(normal.getZ(a)+normal.getZ(b)+normal.getZ(c)<3)rest.push(a,b,c)
    }
    face.setIndex(rest)
    sheet(leaf,gouache(),1,1,(u,v)=>[
      (u-.5)*(width-2*r),(v-.5)*(height-2*r),d*.5
    ],width,height).name='Ochre and ultramarine'
  }
}

export function sillCard(g) {
  const p=group(g,'Yellow fabric and painted card')
  fabric(p)
  card(p)
  return p
}
