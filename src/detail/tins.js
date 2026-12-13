import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {disc, seeded, sheet, tau, turn} from '../common/forms.js'

const {sin, cos, abs, min, max, round} = Math
const sides=24, mm=.001
const finishes=[
  // Ground, shadow ink, light ink, rotation about the shelf vertical.
  [0xeeeae1,0x8c929b,0xc5c9cf,-.31],
  [0x2e397b,0x182457,0x717fc0,.39],
  [0x4a4184,0x28265d,0x928ac9,-.16],
  [0xf1f1eb,0xa0a9b0,0xd3d7da,.26],
  [0x529f90,0x307369,0x9ed1c3,.64]
]

// One atlas of unlettered enamel prints. U wraps at the back, with a
// continuation of each end colour above and below for the smaller mip levels.
const width=256, height=224, bleed=16, span=height-2*bleed
let enamels
function prints(){
  if(enamels)return enamels
  const rand=seeded(8171), pixels=new Uint8ClampedArray(width*height*finishes.length*4)
  const linear=Array.from({length:256},(_,i)=>new T.Color(i<<16).r)
  const means=finishes.map(([base,ink,tint],id)=>{
    const pale=id===0||id===3, paper=0xf7f6ed
    const art=new Uint32Array(width*span).fill(base)
    // A pair of sweeping, tapered bands, with the light overprint offset.
    for(let y=0;y<span;y++){
      const v=y/span, curve=126+12*sin(v*6+id*.42)+8*cos(v*11)
      const w=sin(v*Math.PI)
      for(let x=0;x<width;x++){
        const u=x-curve
        let c=base
        if(u>12*w && u<31+10*w)c=pale?tint:ink
        if(abs(u+7)<(pale?2:7)*w || abs(u-13*w)<1.3)c=tint
        if(abs(u-4)<(pale?1.35:2.35+1.8*sin(17*v))*w)c=pale?ink:paper
        if(id===4 && u>19*w && u<66+7*sin(8*v))c=paper
        if(abs(y-9)<1 || y===181)c=tint
        if(y===12 || y===183)c=pale?ink:paper
        art[y*width+x]=c
      }
    }
    function rect(x,y,w,h,c){
      for(let j=y;j<y+h;j++)art.fill(c,j*width+x,j*width+x+w)
    }
    // Restrained ruled panels and a scatter of rising bubbles.
    const panel=pale?151:197
    rect(panel,31,33,112,paper)
    rect(panel+2,34,29,106,tint)
    rect(panel+3,35,27,104,paper)
    for(let j=0;j<13;j++)rect(panel+5,42+7*j,23,j%4===0?2:1,j%4===0?ink:tint)
    rect(panel+5,131,23,5,ink)
    for(let i=0;i<48;i++){
      const x=round(83+rand()*(pale?57:84)), y=round(18+rand()*155)
      const r=1+rand()**3*4
      for(let j=-6;j<=6;j++)for(let k=-6;k<=6;k++){
        const d=j*j+k*k
        if(d<r*r && (i%3===0 || d>(r-1.45)**2))
          art[(y+j)*width+x+k]=i%3===0?tint:paper
      }
    }
    // Small breaks in the ink at the spun shoulders expose the silver below.
    for(let i=0;i<38;i++){
      const y=round(rand()**2*10)
      rect(Math.floor(rand()*249),i%2?y:span-1-y,1+Math.floor(rand()**3*6),1,0xc5c6c2)
    }
    const mean=new T.Color(0,0,0)
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const rgb=art[max(0,min(span-1,y-bleed))*width+x]
      const noise=(rand()+rand()-1)*5, k=((id*height+y)*width+x)*4
      pixels[k]=(rgb>>16)+noise
      pixels[k+1]=((rgb>>8)&255)+noise
      pixels[k+2]=(rgb&255)+noise
      pixels[k+3]=255
      if(y>=bleed && y<height-bleed){
        mean.r+=linear[pixels[k]]
        mean.g+=linear[pixels[k+1]]
        mean.b+=linear[pixels[k+2]]
      }
    }
    return mean.multiplyScalar(1/(span*width)).getHex()
  })
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),width,height*finishes.length)
  map.name='Shelf tins · printed enamel'
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  enamels=means.map(bakeColor=>mat(0xffffff,{
    map,roughness:.29,metalness:.14,userData:{bakeColor}
  }))
  return enamels
}

// Both pressed ends share the same angular cut as the painted wall.
function ends(){
  const g=new T.Group()
  g.name='Rolled alloy ends'
  const alloy=mat('aluminum',{roughness:.245,metalness:.79})
  function cap(radius,y,up){
    const face=new T.CircleGeometry(radius,sides).rotateX(-up*Math.PI/2)
    const {uv,position}=face.attributes
    for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i),-up*position.getZ(i))
    mesh(g,alloy,face,0,y,0)
  }
  // Recessed underside, then a flat bearing ring on the shelf.
  cap(.016,.0068,-1)
  turn(g,alloy,0,0,0,[[.016,.0068],[.022,.0038],[.0246,0],[.0259,0],
    [.0269,.0011],[.0274,.0033]],sides)
  turn(g,alloy,0,0,0,[[.027,.1448],[.02758,.1453],[.02763,.14732],
    [.02716,.148],[.0263,.148],[.02593,.14736],[.0243,.14352],
    [.023,.14339],[.0219,.14435]],sides)
  const deck=.14435
  cap(.0219,deck,1)
  // Scored tongue, folded ring pull with a finger opening, and staked rivet.
  const score=mat('aluminum',{color:0x727674,roughness:.32,metalness:.56})
  sheet(g,score,12,1,(u,v)=>{
    const a=tau*u
    return [(.0101-v*.00046)*sin(a),deck+.00007,.011+(.0081-v*.00046)*cos(a)]
  },.057,.00046,true)
  const n=12
  const tab=sheet(g,alloy,n,3,(u,v,i,j)=>{
    const a=tau*u, inside=j>=2
    return [(inside?.0049:.00735)*sin(a),deck+(j===0||j===3?0:.00092),
      inside?-.0106+.0041*cos(a):-.0062+.01125*cos(a)]
  },.055,.009,true)
  // Keep the broad top from flattening the normals of the narrow folded edge.
  const {normal}=tab.geometry.attributes
  for(let j=0;j<4;j++)for(let i=0;i<=n;i++){
    const a=tau*i/n, outside=j<2, shoulder=j===1||j===2
    const x=sin(a), z=cos(a)*(outside?7.35/11.25:4.9/4.1)
    const s=(outside?1:-1)*(shoulder?.5:1)/Math.hypot(x,z)
    normal.setXYZ(j*(n+1)+i,s*x,shoulder?Math.sqrt(.75):0,s*z)
  }
  disc(g,alloy,0,deck+.00078,0,.00245,.00093,8,.00215)
  return g
}

const wall=[[27.4,3.3],[30.55,6.75],[31,9],[31,76],[31,136.4],
  [30.62,138.25],[27.05,143.55],[27,144.8]]

export function tins(shelves,top){
  const hardware=ends(), coats=prints()
  for(const [id,finish] of finishes.entries()){
    const tin=group(shelves,'Enamel tin',.442+id*.068,top,.188,finish[3])
    tin.add(hardware.clone())
    sheet(tin,coats[id],sides,wall.length-1,(u,v,i,j)=>{
      const [radius,y]=wall[j], a=tau*(u-.5)
      const dent=j===3?(.16+.09*id)*Math.exp(24*(cos(a+1.6*id-.7)-1)):0
      const r=mm*(radius-dent)
      const row=id*height+bleed+span*(y-3.3)/141.5
      return [r*sin(a),mm*y,r*cos(a),u,row/(height*finishes.length)]
    },1,1,true).name='Drawn wall · satin print'
  }
}
