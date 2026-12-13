import * as T from 'three'
import {group, mat, mesh, uv} from '../kit.js'
import {seeded, sheet, pi} from '../common/forms.js'

const {sin,cos,abs,min,max,round}=Math
const finishes=new Map()

// One continuous print around the four panels. The front starts at local
// -X, +Z. The sink carton shows both the white panel and the ochre artwork
// in the narrow gap to the left of the cupboard divider.
function print(open,color,accent){
  const key=[open,color,accent].join('/')
  if(finishes.has(key))return finishes.get(key)
  const w=640,h=256,ink=new Uint32Array(w*h).fill(color)
  const random=seeded(open?571:982),cream=0xf8e9c9,gold=0xeeb82e,wine=0x81261b
  function rect(x,y,a,b,c){
    for(let j=y;j<y+b;j++)ink.fill(c,w*j+x,w*j+x+a)
  }
  function oval(x,y,a,b,slope,c){
    for(let i=-a;i<=a;i++){
      const r=b*Math.sqrt(1-(i/a)**2),center=y+i*slope
      for(let j=Math.ceil(center-r);j<=center+r;j++)ink[j*w+x+i]=c
    }
  }
  function rules(x,y,width,count,c){
    for(let j=0;j<count;j++)for(let i=0;i<width;){
      const len=min(width-i,3+round(15*random()))
      rect(x+i,y+5*j,len,1,c)
      i+=len+2+round(random()*3)
    }
  }
  // Interrupted rows and uneven hatching give the density of small print
  // without letters, digits or a product code.
  function panel(x,y,a){
    rect(x,y,a,103,0xeee9d9)
    for(let j=0;j<5;j++){
      rect(x+3,y+5+18*j,a-6,1,0x62564b)
      rules(x+4,y+10+18*j,a-8,2,0x998e81)
    }
    rect(x+3,y+95,a-6,4,0x504339)
    rect(x,y-50,a,38,cream)
    for(let i=5;i<a-5;i+=3)rect(x+i,y-45,1+round(random()),25+i%4,0x584942)
  }
  if(open){
    // Raised red lid above two narrow yellow stripes, a rust-coloured
    // frieze and a small dark circular seal low on the front.
    rect(0,137,224,77,0xc74b24)
    rect(0,205,206,9,accent)
    rect(0,203,173,3,gold)
    rect(0,122,174,20,wine)
    rect(8,127,145,10,gold)
    rect(19,119,128,2,accent)
    for(let i=0;i<9;i++){
      const y=166+9*sin(i*.42)
      oval(15+16*i,y,8,13,-.58,0x983620)
      oval(13+16*i,y+4,6,11,-.58,accent)
      oval(11+16*i,y+8,2,5,-.58,gold)
    }
    rules(25,92,110,3,0x80261b)
    rules(37,77,86,2,accent)
    oval(78,41,17,17,0,accent)
    oval(78,42,14,14,0,0x4a3125)
    oval(76,38,10,3,.12,cream)
    oval(81,47,5,3,.55,gold)
    rect(0,8,160,6,wine)
    panel(201,83,85)
    rect(481,2,49,250,0x29666a)
    for(let i=0;i<11;i++){
      const r=10+round(random()*18)
      oval(556+i*5,37+i*15,r,r,.18,i%3===0?wine:i%3===1?accent:gold)
    }
    rules(537,219,92,4,cream)
  }else{
    panel(10,85,52)
    rules(13,203,46,4,accent)
    rect(67,233,249,15,gold)
    rect(67,231,248,2,0x8d381c)
    rules(91,238,172,1,wine)
    // A cream fan and curling gold shapes spread onto the return face.
    oval(146,129,78,38,.26,wine)
    oval(149,132,73,34,.26,color)
    for(let i=-3;i<=3;i++){
      const x=142+i*16,y=140+4*i-2*i*i
      oval(x,y,7,18,i*.45,cream)
      oval(x+2,y-5,4,12,i*.45,color)
    }
    oval(134,110,54,4,.25,cream)
    oval(142,182,19,16,.1,0x674329)
    oval(142,182,16,13,.1,wine)
    oval(142,182,9,4,-.12,accent)
    oval(136,35,59,15,-.07,wine)
    for(const [x,y,a] of [[105,54,.32],[133,41,-.3],[162,62,.12]]){
      oval(x,y,28,22,a,0xb65822)
      oval(x,y+4,27,20,a,accent)
      oval(x-3,y+5,22,17,a,gold)
      oval(x+5,y+10,20,13,a,0xb66527)
      oval(x+4,y+12,17,10,a,0xdc8525)
      oval(x-6,y-7,13,2,a,0xf9cb77)
    }
    rules(218,73,79,16,accent)
    rules(225,165,65,3,cream)
    panel(515,74,89)
  }
  rect(340,200,118,5,accent)
  rules(341,145,116,9,accent)
  rules(341,69,116,13,0xdf8b62)
  rect(469,1,3,254,wine)

  // Broken ink exposes fibres along the scores. Average the worn print
  // in linear light for the offline diffuse bounce.
  const data=new Uint8ClampedArray(ink.length*4),mean=new T.Color(0,0,0)
  const linear=Array.from({length:256},(_,i)=>new T.Color(i<<16).r)
  for(let i=0;i<ink.length;i++){
    const x=i%160,y=Math.floor(i/w),k=i*4,c=ink[i]
    const edge=min(x,159-x,y,h-1-y)
    const wear=max(0,1-edge/4)*random()**4
    const grain=(random()+random()-1)*9
    data[k]=(c>>16)+grain+wear*51
    data[k+1]=((c>>8)&255)+grain+wear*114
    data[k+2]=(c&255)+grain+wear*95
    data[k+3]=255
    mean.r+=linear[data[k]]
    mean.g+=linear[data[k+1]]
    mean.b+=linear[data[k+2]]
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),w,h)
  map.name=open?'Vermilion frieze':'Ochre curls'
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  map.repeat.set(1/.48,1/.18)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  map.generateMipmaps=true
  map.needsUpdate=true
  const bakeColor=mean.multiplyScalar(1/ink.length).getHex()
  const finish=mat('paper',{color:0xffffff,map:null,roughness:.59,userData:{bakeColor}}).clone()
  finish.map=map
  finishes.set(key,finish)
  return finish
}

// Each side runs left to right as seen from outside. Three more intervals
// carry the print around the rolled corner to the start of the next face.
const spans=[-1,-.84,-.42,0,.42,.84,1], n=spans.length-1, pitch=n+3
const mm=.001, r=1.65*mm, stock=.55*mm
function rotate(f,x,y,z){
  if(f===0)return [x,y,z]
  if(f===1)return [z,y,-x]
  if(f===2)return [-x,y,-z]
  return [-z,y,x]
}

// Preserve the outer skin's diagonals across the dent. Reversing the row
// order instead would let the two skins cross on non-planar quads.
function lining(part){
  const {index,attributes}=part.geometry
  index.array.reverse()
  const normals=attributes.normal.array
  for(let i=0;i<normals.length;i++)normals[i]*=-1
  return part
}

export function carton(p,x,y,z,w,h,d,color,accent,yaw=0){
  const g=group(p,'Pantry carton',x,y,z,yaw)
  const open=d>w, height=open?h*.68:h
  const sides=[w,d,w,d]
  const hinge=[height-1.5*mm,height-4.7*mm,height-3.1*mm,height-4.7*mm]
  const inside=mat('cardboard',{color:0xb79a79})
  const edge=mat('paper',{color:0xd6bb95})
  const dyed=mat('paper',{color,roughness:.61})
  const rows=[.056,.25,.54,.78,.93],last=rows.length+3
  function ring(i,j,inner){
    const panel=Math.floor(i/pitch),f=panel%4,k=i%pitch,next=(f+1)%4
    const a=sides[f]/2-r,b=sides[next]/2-r
    const u=spans[min(k,n)],t=max(0,k-n)/3,angle=t*pi/2
    const top=hinge[f]+(hinge[next]-hinge[f])*t
    const bevel=j<3?pi*j/4:pi/2
    const fillet=1.1*mm-(inner?stock:0)
    const y=j<3?1.1*mm-fillet*cos(bevel):j===last?top:rows[j-3]*height
    const radius=r-1.1*mm+fillet*sin(bevel)
    const [x0,py,z0]=rotate(f,u*a+radius*sin(angle),y,b+radius*cos(angle))
    // Pinch the board locally near the handled corner. Both skins get
    // the same bow, fading to the square ends at the base and lid.
    const v=y/top, bend=4*v*(1-v)*mm
    const px=x0+bend*(.5*sin(6*v)+1.6*x0/w*(1-(2*z0/d)**2))
    const pz=z0+bend*(2*z0/d*(1-(2*x0/w)**2)-.37*cos(8*v)
      -(open&&f===0&&k===n-1&&j===6?2.3:0))
    const s=panel+.5+u*a/sides[f]+t*(r/sides[f]+r/sides[next])
    return [px,py,pz,.12*s,.18*v]
  }
  sheet(g,print(open,color,accent),4*pitch,last,(u,v,i,j)=>ring(i,j,false),1,1,true)
    .name='Printed sleeve · rolled heel and corners'
  lining(sheet(g,inside,4*pitch,last,(u,v,i,j)=>ring(i,j,true),1,1,true))
    .name='Uncoated lining'
  // Close both faces of the bearing panel on the exact heel perimeter.
  for(const inner of [false,true]){
    const base=new T.BufferGeometry(),pos=[0,inner?stock:0,0],indices=[]
    for(let i=0;i<4*pitch;i++){
      pos.push(...ring(i,0,inner).slice(0,3))
      const next=(i+1)%(4*pitch)+1
      if(inner)indices.push(0,i+1,next)
      else indices.push(0,next,i+1)
    }
    base.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    base.setIndex(indices)
    mesh(g,inner?inside:dyed,uv(base)).name='Bottom fold'
  }

  // The short dust flaps fold first, then the rear leaf, then the front.
  // Offset the score heights so the layers clear each other. Each folded
  // strip is cut from the same two edges as the sleeve below it.
  for(let f=0;f<4;f++){
    sheet(g,edge,3,1,(u,v,i)=>[
      ...ring(f*pitch+n+i,last,!!v).slice(0,3),u*pi*r/2,v*stock
    ]).name='Cut corner'
    const raised=open&&f===0,side=f%2===1
    const a=sides[f]/2-r,depth=sides[(f+1)%4]
    const radius=1.16*mm,angle=raised?.67:pi/2
    const reach=raised?(h-hinge[f]-radius*sin(angle))/cos(angle):
      depth*(side?.425:f===2?.56:.58)
    const lengths=[0,0,0,.3,.76,.92,1],end=lengths.length-1
    function leaf(i,j,inner){
      const u=spans[i],v=lengths[j],theta=angle*min(1,j/2)
      const rad=radius-(inner?stock:0)
      const clip=max(0,abs(u)-.84)/.16
      const length=v*reach-clip*max(0,(v-.55)/.45)*(side?.011:.003)
      const width=a-v*(side?.004:.001)-v*v*.001
      const curl=raised?mm*v*(2.1*(1-u*u)-5*v**4):0
      const lift=raised?-mm*v*(.65+.65*u+.45*u*u):mm*v*(.24*u+.10*sin(5*u+f))
      const y=hinge[f]+rad*sin(theta)+length*cos(theta)+lift
      const z=depth/2-radius+rad*cos(theta)-length*sin(theta)+curl
      return [...rotate(f,width*u,y,z),a*u,length+radius*theta]
    }
    sheet(g,dyed,n,end,(u,v,i,j)=>leaf(i,j,false)).name=raised?'Raised lid':'Folded flap'
    lining(sheet(g,inside,n,end,(u,v,i,j)=>leaf(i,j,true))).name='Flap lining'
    sheet(g,edge,2*end+n,1,(u,v,i)=>{
      const col=min(n,max(0,i-end)),row=min(i,end,2*end+n-i)
      return [...leaf(col,row,!!v).slice(0,3),u*(reach*2+2*a),v*stock]
    }).name='Exposed paperboard edge'
  }
  return g
}
