import { DoubleSide, Float32BufferAttribute } from 'three'
import { block, box, group, mat } from '../kit.js'
import { sheet } from '../common/forms.js'
import { levels } from '../layout.js'

const { PI, sin, cos } = Math
const board = .0036
const tapeThickness = .00028

// The free corner of an adhesive patch lifts a little off the stock.
function patch(p,x,y,z,w,h,skew,color=0xeeeae0) {
  const paper = mat('paper',{color,side:DoubleSide})
  const label = sheet(p,paper,4,3,(u,v)=>[
    (u-.5)*w,(v-.5)*h,.00032+.0021*(u*v)**7+.00012*sin(9*u+v)
  ],w,h)
  label.position.set(x,y,z)
  label.rotation.z = skew
}

// Cross section from the score, around the exposed cut edge and back down
// the inner liner. Narrow the fold and leave a dark fibre core at the tip.
function flap(p,color,width,length,tilt) {
  const r = board/2
  const rows = [
    [-.0008,.0011,.64],[.001,.00125,.78],[.003,r,1],[length*.53,r,1],
    [length-.0007,r,1],[length,r-.0004,1.14],[length,r-.0007,.44],
    [length,-r+.0007,.44],[length,-r+.0004,1.10],[length-.0007,-r,1],
    [length*.53,-r,1],[.003,-r,1],[.001,-.00125,.78],[-.0008,-.0011,.64]
  ]
  const end = rows.length-1, tint = []
  function point(u,j) {
    const [y,z] = rows[j], s = u-.5, t = Math.max(0,y/length)
    const warp = .0028*sin(4*s+tilt)+.0012*cos(9*s-tilt)
    return [s*(width-.002*t),y+.0016*s*t,z+warp*t*t]
  }
  p.rotation.x = tilt
  const m = mat('cardboard',{color,vertexColors:true})
  const liner = sheet(p,m,6,end,(u,v,i,j)=>{
    const [y,z,tone] = rows[j]
    tint.push(tone,tone,tone)
    return [...point(u,j),width*u,j<=6 ? y+r-z : 2*length-y+r-z]
  })
  liner.geometry.setAttribute('color',new Float32BufferAttribute(tint,3))
  const cut = mat('cardboard',{color:0x99744d})
  for (const side of [0,1]) {
    sheet(p,cut,1,5,(u,v,i,j)=>point(side,i===side ? end-j : j),board,length)
  }
}

// Local front is +Z. Each entry gives a flap length and angle from vertical.
function openBox(p,color,w,h,d,folds) {
  const m = mat('cardboard',{color}), t = board
  box(p,m,0,t/2,0,w-t*2,t,d-t*2,.0005,1)
  for (let i=0; i<4; i++) {
    const a = i*PI/2, span = i%2 ? d-2*t : w
    const offset = ((i%2 ? w : d)-t)/2
    const face = group(p,'Scored panel',sin(a)*offset,0,cos(a)*offset,a)
    box(face,m,0,h/2,0,span,h,t,.00085,1)
    if (folds[i]) {
      const [length,tilt,stock=color] = folds[i]
      flap(group(face,'Turned flap',0,h),stock,span-.002,length,tilt)
    }
  }
}

function fabricBin(p,height) {
  const bin = group(p,'Grey fabric storage cube',-.003,0,-.006,-.012)
  const cloth = mat('linen',{color:0x777676})
  const binding = mat('linen',{color:0x666567})
  box(bin,cloth,0,height/2,0,.225,height,.462,.009,3)
  for (const y of [.011,height-.011])
    box(bin,binding,0,y,0,.228,.021,.465,.004)
  const face = group(bin,'Bound handhold',0,height-.072,.231)
  box(face,binding,0,0,0,.126,.043,.004,.0019)
  box(face,mat('denim',{color:0x202936}),0,0,.001,.116,.031,.006,.0028)
  box(face,cloth,0,-.016,.003,.118,.005,.006,.002)
  patch(face,0,-.074,.0002,.081,.028,-.027,0xd8d3c9)
}

function flatPack(p,base,height) {
  const parcel = group(p,'Long taped carton',0,base,-.011,.007)
  const w = .24, d = .509, h = height-.004
  const kraft = mat('cardboard',{color:0xcaa577})
  box(parcel,kraft,0,h/2,0,w,h,d,.0026)
  for (const side of [-1,1])
    box(parcel,kraft,side*(w/4+.0005),h+.002,0,w/2-.001,.004,d,.00095,1)

  // A continuous 48 mm gloss strip turns both corners of the parcel.
  const z = d/2, top = height+tapeThickness
  const path = [[height-.078,z+.0003],[height-.002,z+.0003],[top-.0004,z],
    [top,z-.0014],[top,-z+.0014],[top-.0004,-z],[height-.002,-z-.0003],
    [height-.055,-z-.0003]]
  const tape = mat('vinyl',{color:0xb78d58,roughness:.32})
  const along = [0]
  for (let j=1; j<path.length; j++) {
    const [y,z] = path[j-1]
    along.push(along[j-1]+Math.hypot(path[j][0]-y,path[j][1]-z))
  }
  sheet(parcel,tape,8,path.length-1,(u,v,i,j)=>{
    const [y,z] = path[j], torn = j===0 || j===path.length-1
    return [(u-.5)*.048+.011*z,y+(torn ? .0016*sin(i*4)+.003*u : 0),z,.048*u,along[j]]
  })
}

function shippingBox(p,base) {
  // The rear carton tucks under the soffit. Only its near flap is upright.
  const parcel = group(p,'Opened shipping carton',.002,base,-.056)
  const w = .224, d = .388, h = .384
  openBox(parcel,0xae895b,w,h,d,[[.154,.023],null,null,null])
  const lid = mat('cardboard',{color:0xc09a66})
  for (const side of [-1,1])
    box(parcel,lid,side*.0545,h-.0025,0,.107,.0038,d-.008,.0007,1)

  const face = d/2
  patch(parcel,.072,.226,face,.055,.146,.019)
  patch(parcel,.072,.333,face,.054,.044,.019,0xe4e0d5)
  patch(parcel,.013,.292,face,.055,.101,-.026,0xcaa238)
  patch(parcel,.013,.194,face,.058,.064,.042)
  patch(parcel,.008,.051,face,.022,.056,-.014)
  const side = group(parcel,'Blank packing slip',w/2,0,-.058,PI/2)
  patch(side,0,.221,0,.107,.144,.032)
  const tape = mat('vinyl',{color:0x87633f,roughness:.42})
  sheet(parcel,tape,6,2,(u,v)=>[
    -.095+.184*u,.086+v*.034+.006*u+.001*sin(u*13),face+.00022
  ],.184,.034)
}

function narrowBoxes(p,base) {
  const file = group(p,'Grey lidded box',-.058,base,.195)
  box(file,mat('paper',{color:0x91908e}),0,.151,0,.121,.302,.096,.003)
  box(file,mat('paper',{color:0xd9d5cb}),0,.302,0,.128,.025,.102,.0025)
  const sleeve = group(file,'Standing kraft sleeve',-.004,.3145,-.001,-.024)
  openBox(sleeve,0xc09d7b,.109,.317,.081,
    [[.159,.033],[.044,.21],[.145,.048],[.042,-.16]])
}

function shelfBox(p) {
  const carton = group(p,'Bottom cubby · open carton',5.244,3.662,1.428,PI/2-.032)
  carton.scale.set(1.39,1.28,1.32)
  const w = .236, d = .199, h = .145
  openBox(carton,0xdabe83,w,h,d,[[.098,.533],[.097,.113],[.095,-1.435,0xe7e0d4],[.094,.092]])
  patch(carton,0,.074,d/2,.176,.122,.009)
  patch(carton,.1,.076,d/2,.013,.115,.009,0x6587ad)

  // Three individually folded white packets in the rear compartment.
  const paper = mat('paper',{color:0xf1efe9})
  box(carton,'cardboard',0,.071,.047,.228,.134,.003,.00065,1)
  for (let i=0; i<3; i++) {
    const packet = group(carton,'Paper packet',.075*(i-1),board,-.019,[.021,-.016,.012][i])
    const height = [.136,.139,.135][i]
    box(packet,paper,0,height/2,0,.071,height,.122,.007,3)
    box(packet,paper,0,height,.006,.066,.005,.1,.0018)
    const fold = group(packet,'Tucked end',0,height-.002,.043)
    sheet(fold,mat('paper',{color:0xe3e1da,side:DoubleSide}),4,3,(u,v)=>[
      (u-.5)*(.059-.023*v),.0059-.007*v*v+.0014*sin(PI*u),.018-.019*v
    ],.059,.019)
  }
}

export function cartons(parent) {
  const p = group(parent,'Storage · cartons')
  const stack = group(p,'North wall stack',5.233,levels.ef,-.451)
  stack.scale.set(1.05,1.092,1)
  const base = .423, height = .21
  fabricBin(stack,base)
  flatPack(stack,base,height)
  shippingBox(stack,base+height+tapeThickness)
  narrowBoxes(stack,base+height+tapeThickness)
  block(stack,0,.509,-.01,.244,1.018,.513)
  shelfBox(p)
  return p
}
