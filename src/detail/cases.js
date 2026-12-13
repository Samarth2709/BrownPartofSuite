import * as T from 'three'
import {box, group, mat, mesh} from '../kit.js'
import {disc, pi, seeded, sheet, turn} from '../common/forms.js'

const {abs, sin, cos, hypot, max, min} = Math

// Original ink shapes for the two upper jackets. The exposed part of the
// blue one has a cream sweep, olive outlines and a small yellow oval.
function orchard(u,v) {
  const ink=0x303b35
  const line=.47+.21*cos(8*u)-.1*sin(13*u)
  let c=v>line ? 0x58655a : 0xa8b598
  if(abs(v-line)<.014)c=ink
  if(u<.29-.21*v+.015*sin(22*v))c=0xefe7d6
  if(v<.21-.33*u)c=0x41555a
  for(let i=0;i<4;i++){
    const x=u-.30-.057*i, y=v-.05-.145*i
    const r=hypot((x-.45*y)/.085,y/.044)
    if(r<1.16)c=r>1 ? ink : i%2 ? 0x94a483 : 0xbfc6a1
  }
  const arch=hypot((u-.823-.035*v)/.216,(v-.275)/.54)
  if(arch<1)c=arch>.95 ? ink : 0x9eaa8d
  if(abs(v-.12-.4*(u-.8))<.01 && arch<.97)c=0x566251
  const oval=hypot((u-.526+.038*v)/.083,(v-.215)/.235)
  if(oval<1.1)c=oval>1 ? ink : 0xe4cf79
  if(v<.08 && u>.61 && u<.72)c=0xead684
  if(u>.84 && v<.145)c=0xece9dc
  return c
}

function blossom(u,v) {
  let c=0xd6e6e8
  const x=u-.77, y=(v-.45)*.66
  for(let i=0;i<7;i++){
    const a=i*.74-2.73
    const dx=x*cos(a)+y*sin(a),dy=y*cos(a)-x*sin(a)
    if((dx/.048)**2+((dy-.07)/.104)**2<1)
      c=i<2 ? 0x597db1 : i<4 ? 0xa85793 : i<6 ? 0xda4772 : 0xf06c78
  }
  // Fine blue-grey rulework, without reproducing the cover lettering.
  if(u>.08 && u<.43 && v>.18 && v<.81){
    const i=Math.floor((u-.08)*16)
    if((u-.08)*16-i<.29 && v<.75-.13*(i%3) && v>.24+.05*(i%2))c=0x849da7
  }
  if(u>.034 && u<.041)c=0x9db5bf
  return c
}

// One mipmapped print sheet. Each half has a lower spine, an upper spine
// and a cover. Local UVs stay in metres for the paper fibre and gloss maps.
let print
function jackets() {
  if(print)return print
  const w=320,h=512, rand=seeded(253)
  const rgba=new Uint8ClampedArray(4*w*h).fill(255)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=(i+.5)/w, y=j%256, right=j>=256
    let c
    if(y<44){
      c=right ? 0xd33324 : 0xefe9dc
      if(right && abs(u-.53)<.017 && abs(y-20)<6)c=0xe48c53
      if(!right && u<.27-.002*y)c=0x53627d
    }else if(y<97){
      c=right ? 0xd6e6e8 : 0x80b7d0
      if(!right && (u>.83 || abs(u-.414+.0024*(y-70))<.034))c=0xf6f2e3
      if(!right && u>.87 && u<.949 && abs(y-70)<2)c=0x909b99
      if(right && u>.07 && u<.46 && abs(y-72)<1.6)c=0x87a7b5
    }else{
      const v=max(0,min(1,(y-100)/150))
      c=right ? blossom(u,v) : orchard(u,v)
    }
    const k=4*(i+j*w), grain=12*(rand()+rand()-1)
    rgba[k]=(c>>16)+grain
    rgba[k+1]=((c>>8)&255)+grain
    rgba[k+2]=(c&255)+grain
  }
  print=new T.DataTexture(new Uint8Array(rgba.buffer),w,h)
  print.name='Illustrated jackets · sage and rose'
  print.colorSpace=T.SRGBColorSpace
  print.repeat.set(1/.21,1/.336)
  print.magFilter=T.LinearFilter
  print.minFilter=T.LinearMipmapLinearFilter
  print.generateMipmaps=true
  print.anisotropy=4
  print.needsUpdate=true
  return print
}

// Cross section through both boards and the rolled spine. The little grooves
// above and below the binding separate the flat faces from the hinge.
function volume(p,name,x,y,z,yaw,w,d,h,upper,right,bakeColor) {
  const book=group(p,name,x,y,z,yaw)
  const b=d/2, t=.0021, bevel=.00043
  const section=new T.Shape()
  section.moveTo(-b+bevel,bevel)
  for(const [s,a] of [
    [.011,0],[.009,.00055],[.007,0],[.003,0],
    [.0012,.0006],[.00035,.002],[0,h*.5],
    [.00035,h-.002],[.0012,h-.0006],[.003,h],
    [.007,h],[.009,h-.00055],[.011,h]
  ])section.lineTo(b-s-bevel,bevel+a*(1-2*bevel/h))
  section.lineTo(-b+bevel,h-bevel)
  section.lineTo(-b+bevel,h-t+bevel)
  section.lineTo(b-.0038,h-t+bevel)
  section.lineTo(b-.0027,h-t-.0012)
  section.lineTo(b-.0027,t+.0012)
  section.lineTo(b-.0038,t-bevel)
  section.lineTo(-b+bevel,t-bevel)
  section.closePath()
  const geo=new T.ExtrudeGeometry(section,{depth:w-2*bevel,
    bevelThickness:bevel,bevelSize:bevel,bevelSegments:1})
  geo.translate(0,0,bevel-w/2).rotateY(-pi/2)
  const {position:q,uv}=geo.attributes
  for(let i=0;i<q.count;i++){
    const u=q.getX(i)/w+.5, v=(b-q.getZ(i))/d, rise=q.getY(i)/h
    const row=upper ? 49+46*rise+(rise>.8 ? 155*v : 0) : 4+33*rise
    uv.setXY(i,.21*u,.336*((right?256:0)+row)/512)
  }
  const cover=mat('paper',{color:0xffffff,map:jackets(),roughness:.52,userData:{bakeColor}})
  mesh(book,cover,geo).name='Rolled spine and folded jacket'
  const stock=mat('paper',{color:upper?0xe2ddce:0xeae4d7,roughness:.84})
  const pages=box(book,stock,0,h/2,-.0045,w-.0048,h-2*t,d-.013,.00055,2)
  pages.name='Recessed page block'
  // Stretch the grain along the cut ends of the leaves.
  pages.geometry=pages.geometry.clone()
  const a=pages.geometry.attributes
  for(let i=0;i<a.uv.count;i++)if(abs(a.normal.getY(i))<.9)
    a.uv.setY(i,a.uv.getY(i)*8)
  box(book,mat('cotton',{color:0xb8ac93}),0,h/2,b-.0071,w-.006,h-.006,.0078,.0008,1)
    .name='Binding tape'
}

function cylinder(p) {
  const g=group(p,'Dark woven cylinder',.402,0,-.082,-.39)
  const rim=mat('rubber',{color:0x24242a,roughness:.57})
  const cloth=mat('navy',{color:0x28272c,roughness:.81})
  const wrap=turn(g,cloth,0,0,0,[
    [.0314,.011],[.0335,.012],[.0343,.0165],[.0348,.041],
    [.0348,.12],[.0343,.1445],[.0335,.149],[.0314,.15]
  ],32)
  wrap.name='Woven barrel'
  const uv=wrap.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,3*uv.getX(i),3*uv.getY(i))
  // Twin elastomer bumpers with a step down to the recessed end diaphragm.
  const end=[
    [.0314,.15],[.033,.1503],[.0336,.151],[.0336,.1578],
    [.0332,.1593],[.0319,.1606],[.0304,.161],[.0265,.161],
    [.0255,.1605],[.0243,.158],[.023,.157],[.020,.1565]
  ]
  turn(g,rim,0,0,0,end,32).name='Rolled upper lip'
  turn(g,rim,0,0,0,end.slice().reverse().map(([r,h])=>[r,.161-h]),32)
    .name='Rubber foot'
  turn(g,'black',0,0,0,[
    [.020,.1565],[.0193,.1557],[.0185,.1557],[.0177,.1563]
  ],32).name='Diaphragm surround'
  disc(g,mat('blackMetal',{color:0x292a2d,roughness:.49}),0,.155,0,.0177,.0013,32)
    .name='Inset end cap'
  disc(g,'black',0,.0045,0,.020,.0015,32)
  // The edge of the badge turns back into the weave. Each raised rib curves
  // around the same axis, with a narrow return into the rubber at both ends.
  function patch(m,r,h,a,y,depth) {
    return sheet(g,m,10,3,(u,v,i,j)=>{
      const s=i===0?0:i===10?1:.014+.972*(i-1)/8
      const t=[0,.00032,h-.00032,h][j]
      const radius=r-(i===0 || i===10 || j===0 || j===3 ? depth : 0)
      const angle=(s-.5)*a
      return [radius*sin(angle),y+t-h/2,radius*cos(angle),s*r*a,t]
    })
  }
  patch(mat('rubber',{color:0x463634}),.0352,.041,.91,.0805,.0007).name='Inset patch'
  const copper=mat('brass',{color:0xb37e50,metalness:.47,roughness:.41})
  for(let i=-2;i<=2;i++)
    patch(copper,.0356,.0034,.71-.036*abs(i),.0805+i*.0069,.00055).name='Bronze rib'
}

export function cases(g,y) {
  const p=group(g,'Illustrated cases beside the pedestal',0,y)
  volume(p,'Ivory base',-.320,0,-.159,.018,.211,.143,.023,false,false,0xe6e0d5)
  volume(p,'Blue spine',-.320,.023,-.169,-.038,.203,.137,.036,true,false,0x98a99b)
  volume(p,'Vermilion base',.308,0,-.190,-.026,.190,.133,.034,false,true,0xcf392b)
  volume(p,'Pale blue cover',.311,.034,-.190,.029,.180,.119,.022,true,true,0xd3dbe1)
  cylinder(p)
  return p
}
