import * as T from 'three'
import {box, group, mat, mesh} from '../kit.js'
import {seeded, tau} from '../common/forms.js'

const {sin,cos,abs,max,min,hypot}=Math
const finishes=new Map()
function dye(m) {
  const finish=mat(m)
  return finish.userData.bakeColor ?? finish.color.getHex()
}

// The cut in the sleeve is on the back. X=256 faces local +Z, and the
// vertical coordinate includes the unprinted heel and the curved shoulder.
function wrap(style,body,ink) {
  const key=[style,body,ink].join('/')
  if(finishes.has(key))return finishes.get(key)
  const w=512,h=224, paper=0xf4f2eb, dark=0x48474b
  const rand=seeded(206+style.length)
  const print=new Uint32Array(w*h).fill(body)
  function rect(x,y,width,height,c) {
    for(let j=y;j<y+height;j++)print.fill(c,j*w+x,j*w+x+width)
  }
  function spot(x,y,a,b,c,slope=0) {
    for(let dx=-a;dx<=a;dx++) {
      const r=b*Math.sqrt(1-(dx/a)**2), cy=y+dx*slope
      for(let j=Math.ceil(cy-r);j<=cy+r;j++)print[j*w+x+dx]=c
    }
  }
  // Broken rules and a field of unequal strokes give the density of fine
  // printing without copying any lettering or encoding a product number.
  function rules(x,y,width,rows,pitch,c) {
    for(let i=0;i<rows;i++){
      const end=x+width*(i%4===3?.65:1)
      for(let a=x;a<end;){
        const l=min(Math.floor(end-a),2+Math.floor(rand()*13))
        rect(a,y+pitch*i,l,1,c)
        a+=l+1+Math.floor(rand()*3)
      }
    }
  }
  function stripes(x,y,width,height) {
    rect(x-3,y-4,width+6,height+8,paper)
    for(let i=0;i<width-2;){
      const t=1+Math.floor(rand()*3)
      rect(x+i,y,t,height-(i%3),dark)
      i+=t+1+Math.floor(rand()*2)
    }
  }
  if(style==='Powder tub') {
    // A continuous shrink sleeve, with a warm brown sweep below the slate.
    rect(0,4,w,199,0xeceae4)
    rect(214,4,228,199,ink)
    rect(211,4,3,199,0xb7b6ae)
    for(let i=214;i<442;i++){
      const t=Math.round(28+6*cos(i*.039)+3*sin(i*.083))
      rect(i,4,1,t,0x73503d)
      rect(i,t+4,1,2,0x956b53)
    }
    for(let i=0;i<42;i++){
      spot(220+Math.floor(rand()*40),12+Math.floor(rand()*25),2+i%5,1+i%3,
        [0xae8165,0x52382d,0x916449,0xceb298][i%4],sin(i)*.63)
    }
    // Irregular cuts across the pale side, separated from the front panel.
    for(let i=0;i<3;i++)spot(164+i*14,110+(i%2)*10,12,5,0xad4544,.46-i*.51)
    rect(143,87,55,2,0x8d8c87)
    rules(142,74,59,3,3,0xa49d92)
    for(let i=0;i<11;i++){
      const x=222+i*8, height=30-2*(i%3)
      rect(x,101,6,height,i<5?paper:0xb7c3c9)
      if(i>=5)rect(x+2,103,2,height-4,ink)
    }
    rules(222,89,86,2,4,0xc4d0d5)
    rect(222,68,79,4,0xc9d1d1)
    rect(222,60,48,3,0xe9e3d8)
    rules(222,48,46,2,4,0xa8afb1)
    for(let i=0;i<6;i++)rect(223+i*14,158+i%2*3,10,6,0xdde0dd)
    rules(338,94,82,16,4,0xbdc6cd)
    rules(33,66,68,16,5,0x888783)
    stripes(48,26,41,22)
  } else if(style==='Spread jar') {
    // Amber contents visible through the clear margin next to the blue film.
    for(let i=0;i<1400;i++){
      spot(3+Math.floor(rand()*505),5+Math.floor(rand()*182),1+i%2,1,
        [0xb88d55,0xc69f66,0x93703e][i%3],.32*sin(i))
    }
    rect(18,51,296,121,ink)
    rect(18,52,296,2,0x41377d)
    rect(18,167,296,2,0xada6cd)
    spot(117,111,62,44,0x464281,.08)
    spot(117,111,56,39,0xd8b772,.08)
    for(let i=0;i<5;i++)spot(83+i*16,100+(i%2)*19,7,15,0xf5e1ac,.72*sin(i))
    rect(199,66,48,91,0x49447f)
    rect(203,146,40,6,paper)
    for(let i=0;i<12;i++)rect(203,75+i*6,40,1,0xc6c4df)
    rules(252,114,54,11,4,0xe9e4eb)
    rect(254,105,45,3,0xd6cee4)
    stripes(263,67,39,28)
    rules(322,77,46,14,5,0x79502e)
  } else {
    // On the return shelf the back of the white canister faces the room.
    rect(0,9,w,183,0xf5f3ee)
    rect(0,10,w,2,ink)
    rect(0,187,w,2,ink)
    rect(259,177,84,3,0x7f8082)
    rules(259,106,85,17,4,0x787a7b)
    rules(259,54,62,4,4,0x676768)
    stripes(262,24,55,21)
    for(let i=0;i<12;i++)spot(359+i*5,77+i*6,7,4,i%2?0x795335:0xbe8b57,.56)
    rect(54,28,101,137,ink)
    for(let i=0;i<4;i++)spot(103,66+i*18,34,5,0x65817c,sin(i)*.38)
  }
  // Scuff the rolled edges more than the flat panel. The mean is in linear
  // light so the offline bounce colour agrees with the filtered live print.
  const bytes=new Uint8ClampedArray(4*w*h), mean=new T.Color(0,0,0)
  const linear=Array.from({length:256},(_,i)=>new T.Color(i<<16).r)
  for(let i=0;i<print.length;i++){
    const y=Math.floor(i/w), c=print[i], k=4*i
    const edge=style==='Spread jar'?min(abs(y-51),abs(y-172)):abs(y-8)
    const wear=(rand()+rand()-1)*7+max(0,1-edge/5)*rand()**4*40
    bytes[k]=(c>>16)+wear
    bytes[k+1]=(c>>8&255)+wear
    bytes[k+2]=(c&255)+wear
    bytes[k+3]=255
    mean.r+=linear[bytes[k]];mean.g+=linear[bytes[k+1]];mean.b+=linear[bytes[k+2]]
  }
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),w,h)
  map.name=style+' · unlettered wrap'
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  const finish=mat('plastic',{map,color:0xffffff,
    roughness:style==='Powder tub'?.32:style==='Spread jar'?.27:.52,
    userData:{bakeColor:mean.multiplyScalar(1/print.length).getHex()}})
  finishes.set(key,finish)
  return finish
}

// Profiles are fractions of the outside radius and the full standing height.
// Only the two rings forming the grip need extra samples. Join them to the
// coarser rolled lips at the closest angles, without a second shell or gaps.
function spun(g,name,finish,r,h,n,profile,printed=false) {
  const pos=[],normal=[],uv=[],index=[],tints=[]
  const rows=profile.map(([a,b,teeth=0])=>[a*r,b*h,teeth])
  const arc=[0], tangent=[]
  for(let j=1;j<rows.length;j++){
    const dx=rows[j][0]-rows[j-1][0],dy=rows[j][1]-rows[j-1][1],l=hypot(dx,dy)
    arc.push(arc[j-1]+l)
    tangent.push([dy/l,-dx/l])
  }
  // The base turns back underneath the vessel. Use distance around the
  // heel up to the first bevel so that the print never runs backwards.
  const heel=printed?rows[4][1]/arc[4]:0
  let start=0,prev=0
  for(let j=0;j<rows.length;j++){
    const [radius,y,teeth]=rows[j], m=radius?n*(teeth?3*teeth:1):0
    const first=pos.length/3
    const a=tangent[max(0,j-1)], b=tangent[min(j,tangent.length-1)]
    const scale=hypot(a[0]+b[0],a[1]+b[1])
    const radial=(a[0]+b[0])/scale,up=(a[1]+b[1])/scale
    for(let i=0;i<=m;i++){
      const u=m?i/m:.5, angle=tau*(u-.5),s=sin(angle),c=cos(angle)
      const rib=teeth?i%3:0
      const q=radius+(rib?.00043:0)
      const side=rib===1?-.32:rib===2?.32:0, len=hypot(1,side)
      pos.push(q*s,y,q*c)
      normal.push((radial*s+side*c)/len,up/len,(radial*c-side*s)/len)
      if(printed)uv.push(u,(j<4?heel*arc[j]:y)/h)
      else uv.push(u*tau*r,arc[j])
      if(finish.vertexColors){
        const rub=.13*max(0,cos(angle*5+j*.31))**8
        const t=teeth?(rib?.99+rub:.91):1+rub*.4
        tints.push(t,t,t)
      }
    }
    if(j){
      let i=0,k=0
      while(i<prev||k<m){
        if(k===m||(i<prev&&(i+.5)*m<=(k+.5)*prev)){
          index.push(start+i,start+i+1,first+k)
          i++
        } else {
          index.push(start+i,first+k+1,first+k)
          k++
        }
      }
    }
    start=first;prev=m
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(tints.length)geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  geo.setIndex(index)
  mesh(g,finish,geo).name=name
}

export function jar(p,x,y,z,r,h,color,lid,label,offset=0) {
  const shaker=label==null, tub=!shaker&&r>.075, spread=!shaker&&!tub&&h<3.25*r
  const style=shaker?'Loop shaker':tub?'Powder tub':spread?'Spread jar':'Shelf canister'
  const g=group(p,style,x,y,z,offset)
  const n=tub?32:spread?28:24
  const body=shaker?mat('plastic',{color:dye(color),roughness:.48}):wrap(style,dye(color),dye(label))
  const cap=mat('plastic',{color:dye(lid),roughness:shaker?.36:spread?.33:.42,vertexColors:true})
  const foot=[[0,.011],[.67,.011],[.78,0],[.89,0],[.962,.01],[.993,.027],[1,.046]]
  let sides,cover
  if(tub){
    sides=[...foot,[1,.708],[.998,.742],[.983,.779],[.943,.813],
      [.859,.849],[.702,.889],[.635,.9],[.625,.915]]
    cover=[[.681,.915],[.696,.922],[.696,.931],[.687,.936],
      [.687,.943,2],[.687,.983,2],[.684,.991],[.668,.999],[.644,1],
      [.624,.999],[.613,.993],[.596,.992],[0,.992]]
  } else if(spread){
    sides=[...foot,[1,.19],[.991,.208],[.991,.224],[1,.23],[1,.772],
      [.988,.78],[.99,.807],[.976,.83],[.926,.851],[.891,.856],[.891,.866]]
    cover=[[.956,.866],[.973,.872],[.973,.881],[.963,.888],
      [.963,.895,2],[.963,.981,2],[.954,.992],[.928,1],[.862,1],[.834,.993],[0,.993]]
  } else if(!shaker){
    sides=[...foot,[1,.84],[.998,.857],[.979,.869],[.919,.881],[.912,.894]]
    cover=[[.974,.894],[.995,.899],[.995,.908],[.986,.913,2],[.986,.98,2],
      [.977,.993],[.944,1],[.902,1],[.878,.995],[0,.995]]
  } else {
    sides=[[0,.014],[.6,.014],[.666,0],[.744,0],[.79,.012],[.806,.03],
      [.81,.061],[.922,.651],[.936,.686],[.973,.732],[.98,.76],[.958,.781],[.925,.791]]
    cover=[[.981,.791],[1,.798],[1,.828],[.985,.836],[.949,.842],[.938,.854,1],
      [.923,.927,1],[.91,.942],[.863,.955],[.753,.971],[.605,.983],[0,.983]]
    // The carry loop is already attached by shelfware at x=±17 mm.
    const tab=mat('plastic',{color:dye(lid),roughness:.36})
    box(g,tab,-r*.596,h*.972,r*.206,r*.51,h*.056,r*.43,.002,1).name='Flip tab'
  }
  spun(g,'Recessed foot and shoulder',body,r,h,n,sides,!shaker)
  spun(g,'Fluted lid and stacking lip',cap,r,h,n,[sides.at(-1),...cover])
  return g
}
