import * as T from 'three'
import {mergeVertices, toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {group, mat} from '../kit.js'
import {sheet, seeded, tau} from '../common/forms.js'

const {abs, sin, cos, exp, min, max} = Math
const bell = t => exp(-t*t)

// Flat artwork in millimetres. No lettering. The two narrow panels fold
// into the gussets and the last few millimetres curl onto the front.
let stock
function printedFilm() {
  if(stock)return stock
  const width=720, height=448, pixels=new Uint32Array(width*height)
  const random=seeded(8104)
  const ivory=0xf8eaca, green=0x55883e, pine=0x244732, olive=0x91aa50
  const orange=0xe56832, gold=0xf5b558, brown=0x51352a, ink=0x363027
  function rect(x,y,w,h,c) {
    for(let j=y*2;j<(y+h)*2;j++)pixels.fill(c,width*j+2*x,width*j+2*(x+w))
  }
  function oval(x,y,rx,ry,c,angle=0) {
    const radius=max(rx,ry), a=cos(angle), b=sin(angle)
    const x0=max(0,Math.floor(2*(x-radius))), x1=min(width,2*(x+radius))
    for(let j=max(0,Math.floor(2*(y-radius)));j<min(height,2*(y+radius));j++) {
      for(let i=x0;i<x1;i++) {
        const dx=i*.5-x, dy=j*.5-y
        if(((dx*a+dy*b)/rx)**2+((dy*a-dx*b)/ry)**2<=1)pixels[j*width+i]=c
      }
    }
  }
  function bean(x,y,r,a) {
    oval(x,y,r,.69*r,brown,a)
    oval(x+.08*r,y+.1*r,.86*r,.54*r,ink,a)
    oval(x,y,.82*r,.1*r,0xbc8358,a-.1)
    oval(x-.05*r,y+.25*r,.44*r,.08*r,0x856249,a)
  }
  pixels.fill(ivory)
  rect(0,0,360,34,orange)
  rect(0,3,360,1,0xb74420)
  rect(0,30,360,3,0xbf4b24)
  rect(0,34,360,1,gold)
  rect(0,126,360,98,green)
  rect(0,182,360,42,0x406c34)
  rect(0,195,360,29,pine)
  for(let i=0;i<360;i+=2)rect(i,201,1,20,0x396039)
  for(const y of [199,216,220])rect(0,y,360,1,olive)
  for(const x of [55,235]) {
    oval(x,128,55,7,green)
    // Sun, rays and a small cream cartouche with a green sprout.
    for(let k=0;k<20;k++) {
      const a=tau*k/20
      oval(x+24*cos(a),156+23*sin(a),k%2?3:6,.62,olive,a)
    }
    rect(x-15,142,30,28,pine)
    rect(x-14,143,28,27,ivory)
    oval(x,162,5,5,gold)
    oval(x-4,155,6,2.8,green,-.6)
    oval(x+4,155,6,2.8,green,.6)
    rect(x-1,148,2,6,pine)
    oval(x,136,15,1.6,pine)
    for(let k=-2;k<=2;k++)oval(x+8*k,15,3.2,1.5,ivory,.1*k)
  }
  // Fruiting branch descending from the green shoulder, with a small
  // cluster of roasted beans on the cream field below.
  oval(86,106,32,1.2,brown,1.04)
  for(let i=0;i<5;i++) {
    const x=74+5*i, y=85+8*i, side=i%2?-1:1, a=side>0?.49:2.6
    oval(x+11*cos(a),y+6,15,5.2,i%2?green:pine,a)
    oval(x+11*cos(a),y+6,13,.48,olive,a)
    oval(x-3*side,y-1,3,3.7,0xb94c29)
    oval(x-3*side+.7,y+.4,1.6,2,orange)
  }
  for(const p of [[82,68,10,-.37],[69,61,9,-.84],[90,58,9,.77],[76,54,7,.22]])bean(...p)
  for(let j=0;j<3;j++) {
    const n=[5,6,4][j]
    for(let i=0;i<n;i++)oval(35+7*(i-(n-1)/2),105-10*j+sin(i),3,3.7,ink,.38*i-.6)
  }
  rect(13,55,42,10,orange)
  for(let i=0;i<6;i++)oval(19+6*i,60,2,1,ivory,.4)
  for(const x of [145,325]) {
    for(let j=0;j<3;j++) {
      const y=57+24*j
      oval(x,y,9,9,green)
      oval(x,y,8,8,ivory)
      bean(x,y,5,.4*j)
    }
    for(let j=0;j<5;j++)oval(x,134+10*j,6,2,olive,j%2?.54:-.54)
  }
  // Reverse panel with a border, fine rules and scattered beans.
  rect(194,46,82,66,green)
  rect(195,47,80,64,ivory)
  for(let j=0;j<9;j++)rect(202,58+5*j,23+Math.floor(18*random()),1,0x998562)
  for(let i=0;i<6;i++)bean(249+12*(i%2),64+15*Math.floor(i/2),5,random()*tau)
  const data=new Uint8ClampedArray(pixels.length*4)
  for(let i=0;i<pixels.length;i++) {
    const c=pixels[i], grain=6*(random()+random()-1)
    data[i*4]=(c>>16)+grain
    data[i*4+1]=((c>>8)&255)+grain
    data[i*4+2]=(c&255)+grain
    data[i*4+3]=255
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),width,height)
  map.name='Tangerine stripe and coffee branch'
  map.repeat.set(1/.36,1/.224)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  stock=mat('vinyl',{color:0xffffff,map,roughness:.42,metalness:0,userData:{bakeColor:0xcaab86}})
  return stock
}

// Sections in mm, from the flat bottom through the turn of the folded lip.
// Height, half width, half depth, fore/aft offset, rotation of the film.
const rows = [
  [0,46,41,0], [1.2,49,44,0], [2.7,50,45,0], [4.2,49,44,0],
  [8,49,45,0], [15,49,46,0], [25,49,47,0], [37,48,46,0],
  [49,47,45,1], [62,48,46,1], [77,48,47,1], [90,47,45,1],
  [104,46,43,2], [117,46,42,1], [129,45,39,1], [140,43,36,0],
  [152,42,32,-1], [163,40,28,-2], [174,39,22,-3], [182,38,16,-3],
  [189,38,10,-4], [194,38,5,-4], [198,39,1.6,-4], [200,39,1,-4],
  [203,39,1,-4], [205.8,39,1,-2.8,45], [207,39,1,0,90],
  [205.8,39,1,2.8,135], [203,39,1,4,180], [200,39,1.2,4,180],
  [198.4,39,.85,4,180], [197.5,39,.54,3.6,205]
]
const across = [-1,-.96,-.89,-.79,-.66,-.54,-.39,-.25,-.11,0,.13,.28,.42,.56,.7,.81,.9,.965,1]
const gusset = [-1,-.88,-.65,-.23,0,.23,.65,.88,1]

function point(s,r,j) {
  const [h,w,d,offset,degrees=0]=rows[j]
  const a=degrees*tau/360, edge=s**6
  // The lean is in the stock above the base. Keep the full foot on the shelf.
  const t=min(h,195)/195, free=min(1,h/22,max(0,(d-3)/26))
  const ripple=sin(8*s+7*t)+.64*cos(16*s-11*t)+.31*sin(23*s+19*t)
  const pleat=sin(9*r+12*t+2*s)+.57*sin(17*r-15*t)
  // Pairs of raised and recessed folds radiate from the tucked corners.
  const fold=(y,b)=>bell((h-y)/b)-.68*bell((h-y-b*1.3)/b)
  const dent=6*fold(26+39*(s+1),10)*bell((s+.83)/.52)
    +7*fold(148-51*(1-s),10)*bell((s-.76)/.51)
    +5*bell((s+.4+.17*sin(7*t))/.115)*bell((h-159)/42)
  const tuck=(1-abs(r))**1.6*(8+11*bell((h-161)/49))
  const corner=2.2*(1-r**6)*min(1,max(0,(d-3)/37))
  const x=s*(w+corner+free*edge*(1.55*pleat-tuck))-.031*min(h,195)
  const y=h+min(1,h/14)*(1.68*ripple+1.9*s*t)+free*(1.41*pleat*edge+1.15*sin(24*t-5*s))
  const z=offset+1.8*t*ripple+2.1*t*t*sin(5*s+.6)
  const depth=r*(d*(1-.16*edge)+free*(1-.8*edge)*
    (1.45*ripple+1.32*sin(25*t-6*s+2*r)+.85*sin(13*s+19*t+4*r)-dent))
  return [x,y-depth*sin(a),z+depth*cos(a)]
}

export function greenPouch(g) {
  const bag=group(g,'Rolled green pouch',.465,0,.016,.1)
  const film=printedFilm(), n=across.length-1, k=gusset.length-1, last=rows.length-1
  // A single strip wraps around all four faces. Measure the print along
  // the turn so its crimp lines remain continuous over the rolled edge.
  const height=[0]
  for(let j=1;j<=last;j++) {
    const [h,,,z]=rows[j], [y,,,p]=rows[j-1]
    height.push(height[j-1]+Math.hypot(h-y,z-p))
  }
  const perimeter=[]
  for(const side of [1,-1]) {
    const start=side>0?0:180
    for(let i=0;i<n;i++)perimeter.push([across[side>0?i:n-i],side,start+110*i/n])
    for(let i=0;i<k;i++)perimeter.push([side,gusset[side>0?k-i:i],start+110+70*i/k])
  }
  perimeter.push([-1,1,360])
  const wrap=sheet(bag,film,perimeter.length-1,last,(u,v,i,j)=>{
    const [s,r,x]=perimeter[i]
    return [...point(s,r,j),x*.001,height[j]*.001]
  })
  wrap.name='Printed wrap and tucked sides'
  // Split normals at sharp folds before converting from mm so the position
  // hash keeps the two sides of the thin cut edge separate.
  wrap.geometry=mergeVertices(toCreasedNormals(wrap.geometry,1.2),1e-6)
  for(const top of [false,true]) {
    sheet(bag,film,n,k,(u,v,i,j)=>[
      ...point(across[i],gusset[top?k-j:j],top?last:0),
      .11*u,top?(height[last]+v)*.001:.003*v
    ]).name=top?'Cut edge':'Pressed base'
  }
  for(const part of bag.children)part.geometry.scale(.001,.001,.001)
  return bag
}
