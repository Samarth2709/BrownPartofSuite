import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, mat, block, box, pipe, rod } from '../kit.js'
import { sheet, slab, turn, tau } from '../common/forms.js'
import { L } from '../layout.js'

const { sin, cos, abs, exp } = Math
const bell = x => exp(-x*x)

// Walk a rounded rectangle from the left end of the front face. The film
// needs samples along the flats as well as at the four moulded corners.
function perimeter(w,d,r,across,along) {
  const a=w/2-r, b=d/2-r, path=[]
  for(let side=0;side<4;side++) {
    const x=side<2?a:-a, z=side===0||side===3?b:-b
    const n=side%2?along:across
    for(let i=0;i<n+4;i++) {
      const f=2*Math.min(i/n,1)-1
      const angle=tau/4*(side+Math.max(0,i-n)/4)
      path.push([side%2?x:f*x,side%2?f*z:z,sin(angle),cos(angle)])
    }
  }
  return path
}

function basket(p) {
  const shell=mat('plastic',{color:0x1d1c1e,roughness:.52})
  // Recessed foot, small heel radius, tapered body and the rolled lip.
  const profile=[
    [0,.154,.098],[.003,.159,.103],[.009,.163,.107],[.017,.164,.108],
    [.447,.195,.130],[.451,.196,.131],[.454,.203,.138],[.459,.205,.140],
    [.469,.205,.140],[.473,.202,.137],[.473,.194,.129],[.466,.192,.127]
  ]
  const rings=profile.map(([,a,b])=>perimeter(2*a,2*b,.036,2,2))
  const n=rings[0].length
  sheet(p,shell,n,profile.length-1,(u,v,i,j)=>{
    const [x,z,nx,nz]=rings[j][i%n]
    return [x+.036*nx,profile[j][0],z+.036*nz]
  },1.29,.5,true).name='Tapered moulded basket'
  block(p,0,.2365,0,.41,.473,.28)
}

function liner(p) {
  const film=mat('vinyl',{color:0x16171a,roughness:.31,metalness:0,side:T.DoubleSide})
  const path=perimeter(.410,.280,.036,22,12)
  // Start under the loose edge, turn back up, wrap over the rim, then
  // descend into the basket. Each row sets height, offset and fold depth.
  const rows=[
    [.344,-.010,.38],[.331,-.003,.73],[.328,.006,1],[.336,.012,1],
    [.348,.010,1],[.362,.003,.94],[.381,.005,.92],[.404,.004,.85],
    [.428,.003,.76],[.451,.006,.54],[.466,.005,.33],[.474,.003,.22],
    [.479,-.004,.20],[.478,-.015,.24],[.470,-.023,.29],
    [.437,-.026,.55],[.376,-.030,.60],[.298,-.033,.52]
  ]
  const length=[0]
  for(let j=1;j<rows.length;j++)
    length.push(length[j-1]+Math.hypot(rows[j][0]-rows[j-1][0],rows[j][1]-rows[j-1][1]))
  sheet(p,film,path.length,rows.length-1,(u,v,i,j)=>{
    const [cx,cz,nx,nz]=path[i%path.length]
    const [h,offset,amp]=rows[j], a=tau*u
    const x=cx+.036*nx, f=(h-.328)/.15
    // The slack hangs low at left and gathers into a diagonal tuck at
    // the right front. The return against the wall is pressed flatter.
    const front=Math.max(nz,0), slack=1+.72*Math.min(0,nz)-.25*abs(nx)
    const sag=.013*sin(3*a-.9)+.008*cos(7*a)+.005*sin(11*a+.5)
      +front*(.024*bell((x-.116)/.068)-.021*bell((x+.09)/.11))
    const y=h+(j<11?sag*(1-f):0)+.0024*sin(13*a+f)+.0015*cos(23*a-3*f)
    const crease=(x-.015-.102*f)/.023
    const tuck=front*(.013*bell(crease+1)-.010*bell(crease)+.008*bell(crease-1.3))
    const flare=.009*abs(nx)*bell((f-.13)/.17)
    const wrinkle=.005*sin(9*a+5*f)+.004*cos(17*a-4*f)
      +.0027*sin(31*a+7*f)+.004*sin(5*a+14*f+sin(7*a))
    const dr=offset+amp*slack*(wrinkle+tuck+flare)
    // Keep a positive bend radius even in the tight inner corners.
    const r=.036+(j<12?Math.max(dr,j<9?-.012:.001):Math.max(-.027,Math.min(dr,-.001)))
    const taper=1-.024*Math.max(0,j-15)
    return [cx*taper+r*nx,y,cz*taper+r*nz,u*1.32,length[j]]
  },1,1,true).name='Black liner · turned cuff and loose hem'
  slab(p,film,0,.306,0,.363,.026,.235,.032,.003,3)
}

// Printed face, pinched accordion sides and uncoated kraft inside. The
// left front panel has buckled inwards, leaving a high point at its fold.
function paperPoint(i,v,inset=0) {
  const back=i>=20, s=back?-1:1, k=i%20, side=k>=14
  const t=side?1:(k/7-1), q=side?1-(k-14)/3:1
  const x=s*t, z=s*q, pleat=side?1-abs(q):0
  const crease=bell((x+.63+.16*(1-v))/.12)*Math.max(0,z)
  const w=.118+.024*v-inset, d=.063-.015*v-inset
  const edge=.008*x+.009*x*x+.031*crease-.004*sin(5*x+z)
  return [
    -.011-.038*v+x*(w-pleat*(.012+.024*v))+.004*sin(8*v+z)*v,
    .319+.265*v+v*v*edge+.004*v*sin(6*x+3*z+v),
    -.031-.041*v+z*d+.004*sin(7*x+4*v)*v-.018*crease*v+.004*z*sin(13*v+3*x)
  ]
}

// Faded gold ink glimpsed above the liner. Use a broken decorative border
// so the print follows the buckled face without adding any lettering.
function printedPaper() {
  const w=256,h=64,data=new Uint8Array(4*w*h)
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const dx=abs(x%15-7), dy=abs(y-31)
    const ink=x>=23 && x<=232 && (dy===12 || (dy<=9 && (dx===5 || abs(dx+dy-7)<1.6)))
    data.set(ink?[198,169,106,255]:[55,110,105,255],(x+w*y)*4)
  }
  const map=new T.DataTexture(data,w,h)
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.repeat.set(1/(.81*14/40),1/.067)
  map.offset.y=.5-.184/.067
  map.needsUpdate=true
  return mat('paper',{color:0xffffff,map,roughness:.77,userData:{bakeColor:0x396e69}})
}
const teal=printedPaper()

function shoppingBag(p) {
  const bag=group(p,'Teal shopping bag · folded kraft paper')
  const kraft=mat('paper',{color:0xb18a61})
  const cord=mat('paper',{color:0xc9a87b,roughness:.86})
  // Use matching diagonals across both layers so the thin paper stays
  // intact where a quad twists. Break the normals at the pressed seams.
  for(const inset of [0,.0008]) {
    const layer=sheet(bag,inset?kraft:teal,40,8,(u,v,i)=>paperPoint(i%40,v,inset),.81,.28,true)
    if(inset) layer.geometry.index.array.reverse()
    layer.geometry=toCreasedNormals(layer.geometry,1.05)
  }
  sheet(bag,teal,40,1,(u,v,i)=>paperPoint(i%40,1,.0008*v),.81,.0008,true)
  sheet(bag,kraft,40,1,(u,v,i)=>{
    const [x,y,z]=paperPoint(i%40,0,.0008)
    const r=1-.999*v, px=(x+.011)*r-.011, pz=(z+.031)*r-.031
    return [px,y+.003*v,pz,px,-pz]
  },1,1,true)
  // Two bowed paper cords. The far one has slumped back against the wall.
  for(const rear of [false,true]) {
    const base=rear?20:0, sign=rear?-1:1
    const end=(i,v=.875)=>{
      const [px,py,pz]=paperPoint(base+i,v)
      return [px,py,pz+sign*(v===1?.0026:.0008)]
    }
    const a=end(5,1), b=end(9,1)
    const x=(a[0]+b[0])/2, z=(a[2]+b[2])/2, h=rear?.639:.683
    pipe(bag,cord,[end(5),a,[a[0]-.004,h-.036,z+.008*sign],
      [x-.020*sign,h-.009,z+.013*sign],[x,h,z+.014*sign],
      [x+.022*sign,h-.012,z+.012*sign],[b[0]-.004,h-.044,z+.005*sign],b,end(9)],
      .00165,18,5)
  }
}

function contents(p) {
  // Small colour breaks visible just inside the lip from the kitchen.
  const g=group(p,'Discarded packaging')
  const blue=mat('plastic',{color:0x528eb4,roughness:.32})
  const bottle=group(g,'Capped bottle',.044,.446,.072)
  bottle.rotation.z=1.63
  turn(bottle,blue,0,0,0,[[.002,-.091],[.030,-.091],[.036,-.084],
    [.036,.058],[.034,.066],[.021,.082],[.015,.085],[.015,.092]],12)
  turn(bottle,'paper',0,0,0,[[.0366,-.066],[.0366,.032]],12)
  rod(bottle,0xdd852d,0,.089,0,0,.106,0,.017,.017,12)
  const carton=group(g,'Navy carton',.139,.395,-.039)
  carton.rotation.x=-.16
  box(carton,0x303453,0,0,0,.058,.140,.119,.004,1)
  box(carton,'paper',0,.0702,.012,.032,.0006,.077)
  // A crumpled paper support fits in the narrow gap in front of the bag.
  const paper=sheet(g,mat('paper',{color:0xdcd2ba,side:T.DoubleSide}),16,7,(u,v,i,j)=>{
    const lift=Math.min(1,i/2,(16-i)/2,j/2,(7-j)/2)
    const folds=.010*sin(u*29+v*8)+.006*cos(37*u-11*v)+.004*sin(13*v)
    return [.013+.294*(u-.5)+.003*sin(9*v+22*u),
      .317+lift*(.101+folds),.105-.065*v+.003*sin(18*u-11*v)]
  },.294,.15)
  paper.geometry=toCreasedNormals(paper.geometry,1.05)
  const tab=group(g,'Folded red wrapper',-.076,.471,.089)
  tab.rotation.z=-.45
  sheet(tab,mat('vinyl',{color:0xb83324,side:T.DoubleSide}),6,5,(u,v)=>
    [(u-.5)*.034,.126*(v-.5)+.002*v*cos(19*u),
      .004*sin(4*u+2*v)+.0018*sin(13*u-3*v)],.034,.126)
  box(tab,'paper',0,.023,0,.033,.016,.0096,.001,1)
}

export function buildLandingBin(parent) {
  const p=group(parent,'Common landing · wastebasket',6.60,0,L.passage.z1+.16)
  basket(p)
  liner(p)
  shoppingBag(p)
  contents(p)
  return p
}
