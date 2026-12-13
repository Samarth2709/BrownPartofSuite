import * as T from 'three'
import {box, group, mat, mesh, uv} from '../kit.js'
import {pi, tau, seeded, sheet, turn} from '../common/forms.js'

const {abs, cos, sin} = Math
const cream = 0xf5f0df, ink = 0x26252a, mint = 0xcee3e0

// One sheet of original package artwork. The bottom two rows unwrap the
// bags from their rear seams. All marks follow the film through the folds.
let artwork
function print() {
  if (artwork) return artwork
  const w = 512, h = 1024, data = new Uint8Array(w*h*4), rand = seeded(371)
  let row = 0
  function fill(x,y,width,height,color,slope=0) {
    for (let j=0; j<height; j++) {
      let k = ((row+y+j)*w + x + Math.round(slope*j))*4
      for (let i=0; i<width; i++, k+=4) {
        data[k] = color>>16
        data[k+1] = (color>>8)&255
        data[k+2] = color&255
        data[k+3] = 255
      }
    }
  }
  function oval(x,y,a,b,color) {
    for (let j=-b; j<=b; j++) {
      const r = Math.round(a*Math.sqrt(1-j*j/(b*b)))
      fill(x-r,y+j,r*2+1,1,color)
    }
  }
  function rules(x,y,width,n,color) {
    for (let i=0;i<n;i++) fill(x,y+5*i,Math.round(width*(.55+.45*rand())),2,color)
  }
  // Cobalt side folds, cocoa ribbon and tall broken ivory strokes.
  fill(0,0,w,256,0x2068af)
  fill(0,0,w,28,0x21477c)
  fill(0,219,w,37,0x1f4070)
  fill(161,55,190,197,0x191f29)
  for (let j=0;j<18;j++) fill(162,54+j*2,32+9*j,2,0x714131)
  for (let x of [184,203,290,314,334]) {
    oval(x,66,15,9,0x542f25)
    oval(x-2,69,12,6,0xa56946)
    oval(x-3,71,9,2,0xc89164)
  }
  for (const x of [189,209,224,239,263,280,304]) fill(x,115,9,50,cream,-.12)
  for (const [x,y] of [[188,115],[221,136],[257,158],[260,136],[263,115],[288,158]]) fill(x,y,22,7,cream)
  fill(187,103,134,2,0x88accd)
  fill(213,187,65,6,cream)
  rules(228,77,60,3,cream)
  oval(303,194,18,19,0x4e91c4)
  oval(303,194,13,14,0x203952)
  fill(292,192,20,4,cream)
  oval(185,29,12,17,cream)
  oval(185,29,10,14,0x40703c)
  fill(182,23,3,15,cream,.4)
  fill(303,20,32,6,cream)
  // Plum bag with a light folded back, scattered kernels and a low band.
  row += 256
  fill(0,0,w,256,0x452861)
  fill(0,0,w,24,0x361e48)
  fill(0,29,w,6,0xa0809f)
  fill(0,42,w,8,0x795277)
  fill(0,190,w,48,0xb7abc1)
  oval(248,171,83,31,0x452861)
  for (let i=0;i<12;i++) fill(193+10*i,65,8,10+Math.floor(rand()*8),cream,.15)
  rules(212,53,66,2,cream)
  rules(217,209,89,5,0x664b73)
  for (let i=0;i<16;i++) {
    const x=99+Math.floor(rand()*57), y=70+Math.floor(rand()*102)
    oval(x,y,7,4,0x995e38)
    oval(x-1,y+1,5,3,0xc79252)
  }
  // Dark tub wrap, outlined roundel, stacked chevrons and side panels.
  row += 256
  fill(0,0,w,256,0x29282a)
  fill(0,13,w,3,0xaab2b3)
  fill(0,234,w,3,0x81878c)
  for (const [r,c] of [[39,cream],[34,ink],[25,cream],[20,ink]]) oval(256,171,r,r,c)
  fill(248,157,8,28,cream,.32)
  for (let i=0;i<9;i++) fill(213+i*10,87,7,26,cream,.08)
  rules(224,62,78,4,cream)
  for (let i=0;i<3;i++) fill(131+7*i,24+12*i,51-14*i,8,cream)
  for (const x of [18,397]) {
    fill(x,94,78,112,cream)
    fill(x+6,187,61,10,ink)
    rules(x+6,104,68,16,ink)
    rules(x,35,79,8,cream)
  }
  // Left carton end and pale open carton. The white motif is a cat mask.
  row += 256
  fill(0,0,w,256,cream)
  fill(0,0,128,256,0xf1cf35)
  oval(64,156,38,37,0xe9ad23)
  fill(41,150,46,11,ink)
  fill(130,175,124,46,0x8faabd)
  rules(143,65,97,17,0x635c52)
  fill(256,0,256,256,mint)
  fill(256,0,256,38,0xe5ddc7)
  fill(256,214,256,28,cream)
  for (let i=0;i<39;i++) {
    fill(279,144+i,40-i,1,cream)
    fill(321+i,144+i,40-i,1,cream)
  }
  oval(320,135,41,35,cream)
  for (let x of [302,337]) oval(x,139,4,5,0x39575a)
  oval(319,127,5,3,0xba8984)
  for (let i=0;i<8;i++) fill(368+15*i,152,10,15+i%3*4,0x78543e,.33)
  rules(391,81,81,11,0x7c766f)
  oval(462,52,30,15,0x856574)
  for (row=0;row<512;row+=256) {
    fill(12,78,66,100,cream)
    rules(16,83,59,16,ink)
    fill(17,165,49,8,ink)
    rules(432,81,63,19,cream)
  }
  artwork = new T.DataTexture(data,w,h)
  artwork.name = 'Pantry · printed wraps'
  artwork.colorSpace = T.SRGBColorSpace
  artwork.magFilter = T.LinearFilter
  artwork.minFilter = T.LinearMipmapLinearFilter
  artwork.generateMipmaps = true
  artwork.anisotropy = 4
  artwork.needsUpdate = true
  return artwork
}

function printed(stock,bakeColor,roughness) {
  return mat(stock,{color:0xffffff,map:print(),roughness,userData:{bakeColor}})
}

// Avoid smoothing across a tight fold when a much larger neighbouring
// triangle would bend the lighting normal through the plastic.
function creases(geo) {
  const {position,normal}=geo.attributes, index=geo.index.array
  const tri=new T.Triangle(), face=new T.Vector3(), smooth=new T.Vector3()
  const split=[], normals=[]
  for (let i=0;i<index.length;i+=3) {
    tri.setFromAttributeAndIndices(position,index[i],index[i+1],index[i+2]).getNormal(face)
    for (let j=i;j<i+3;j++) {
      if (smooth.fromBufferAttribute(normal,index[j]).dot(face)>.46) continue
      split.push(index[j])
      normals.push(...face)
      index[j]=position.count+split.length-1
    }
  }
  for (const [key,attr] of Object.entries(geo.attributes)) {
    const extended=new T.BufferAttribute(new Float32Array((attr.count+split.length)*attr.itemSize),attr.itemSize)
    extended.array.set(attr.array)
    if (key==='normal') extended.array.set(normals,attr.array.length)
    else split.forEach((v,i)=>extended.copyAt(attr.count+i,attr,v))
    geo.setAttribute(key,extended)
  }
}

// The two wide faces share a bowed centre line. The narrow sides tuck
// inward along a crease, then spread at the foot and at the crimp.
function packageBag(u,blue) {
  const g = blue ? group(u,'Cobalt pouch · chocolate ribbon',.207,0,.534,1.54)
                 : group(u,'Plum pouch · folded shoulders',.037,0,.533,-.06)
  const [w,d,h,phase] = blue ? [.244,.137,.312,2.9] : [.154,.189,.31,.2]
  const wrap = printed('vinyl',blue?0x274d75:0x553764,.415)
  const rows = [
    [0,.69],[.014,.87],[.04,.96],[.085,1],[.14,.96],[.21,.98],[.26,1],
    [.33,.96],[.37,.91],[.42,.97],[.48,.93],[.56,.88],[.63,.9],[.69,.81],
    [.74,.8],[.788,.7],[.81,.73],[.85,.6],[.888,.44],[.92,.24],[.946,.05],
    [.958,.022],[.974,.022],[.985,.021],[1,.018]
  ]
  const n=48
  const body = sheet(g,wrap,n,rows.length-1,(s,t,i,j)=>{
    const [v,full]=rows[j]
    const x=i<=8?-i/8:i<=16?-1:i<=32?(i-24)/8:i<=40?1:(48-i)/8
    const z=i<=8?-1:i<=16?(i-12)/4:i<=32?1:i<=40?(36-i)/4:-1
    const pull = sin(pi*v), a = 4*x+phase, lip = v**5
    const tuck = (1-abs(z))*.15*pull-.026*(1-z*z)
    const breadth = .89+.065*cos(6*v+phase)*pull+.082*lip
    const dx = x*w*.5*(breadth-tuck+.032*pull*sin(27*v+2*x+phase))
    const drape = .008*sin(a+12*v)+.004*cos(2*a-15*v)
    const edge = blue ? .008*x+.003*sin(6*x) : .038*x*x-.023+.008*cos(8*x+1)
    const dy = h*v + pull*drape + edge*lip
    const dent = abs(sin(a+.9*sin(12*v+phase)+4*v))-.55
    const ripple = .13*dent+.042*sin(34*v+5*x)+.044*cos(9*x-9*v+phase)
    const centre = (blue?-.034:.008)*v*v + pull*drape*.52 + lip*(.008*sin(a)+.004*cos(3*a))
    const dz = centre + z*d*.5*full*(1-.2*x*x+ripple*pull)
    return [dx,dy,dz,(2+s*508)/512,((blue?0:256)+2+252*v)/1024]
  },1,1,true)
  creases(body.geometry)
  // Seal both ends using the actual edge vertices, including the small
  // triangular wings at either end of each gusset.
  const {position} = body.geometry.attributes
  for (const top of [false,true]) {
    const base = top ? (rows.length-1)*(n+1) : 0
    const pos=[], uv=[], index=[]
    for (let i=0;i<n;i++) {
      const v=new T.Vector3().fromBufferAttribute(position,base+i)
      pos.push(...v)
      uv.push(v.x,v.z)
    }
    for (let i=16;i<32;i++) {
      const k=(24+n-i)%n
      index.push(i,i+1,k,k,i+1,(k+n-1)%n)
    }
    for (const start of [8,32]) {
      for (let i=1;i<8;i++) index.push(start,start+i,start+i+1)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(top?index:index.reverse())
    geo.computeVertexNormals()
    mesh(g,mat('vinyl',{color:blue?0x21477c:0x402449,roughness:.42}),geo)
  }
}

// Project both broad panels into the artwork, keeping the cut edges plain.
function cartons(u) {
  const lemon = group(u,'Yellow carton · folded end',-.313,0,.587,-.052)
  const pale = group(u,'Aqua carton · opened flaps',-.17,0,.563,.05)
  const board = mat('cardboard',{color:0xb08b66})
  const label = printed('paper',0xd8d9ca,.62)
  function panel(p,x,z,w,h,d,front,side) {
    const face=box(p,label,x,h/2,z,w,h,d,.00065,1)
    face.geometry=face.geometry.clone()
    const {position:v,normal,uv}=face.geometry.attributes
    for (let i=0;i<v.count;i++) {
      const atSide=normal.getX(i)>.9, atFront=normal.getZ(i)>.9
      const area=atSide?side:atFront?front:null
      if (!area) {
        // Keep the bevels inside the unprinted margin of the mint panel.
        uv.setXY(i,.72+.2*uv.getX(i),.993+.038*uv.getY(i))
        continue
      }
      const [offset,width]=area, t=.5+(atSide?-v.getZ(i)/d:v.getX(i)/w)
      uv.setXY(i,(offset+2+t*(width-4))/512,(770+252*(.5+v.getY(i)/h))/1024)
    }
  }
  const end=[0,128], facts=[128,128], broad=[256,256]
  panel(lemon,0,0,.079,.183,.143,end,facts)
  box(lemon,'paper',0,.18365,.018,.077,.0013,.106,.0005,1)
  box(lemon,0xe2c447,0,.18365,-.0535,.077,.0013,.036,.0005,1)
  box(lemon,'paper',0,.1923,-.034,.05,.016,.001,.0004,1)
  const h=.184
  panel(pale,0,.084,.166,h,.002,broad,null)
  panel(pale,.084,0,.002,h,.17,null,broad)
  box(pale,board,-.084,h/2,0,.002,h,.17,.0006,1)
  box(pale,board,0,h/2,-.084,.166,h,.002,.0006,1)
  box(pale,board,0,.001,0,.166,.002,.166)
  // The opened flap rises behind the yellow carton from the front view.
  const flap=group(pale,'Raised side flap',-.08365,h,0)
  flap.rotation.z=.19
  const cut=new T.Shape([[-.081,0],[.081,0],[.081,.078],[.071,.087],
    [-.066,.087],[-.081,.079]].map(([x,y])=>new T.Vector2(x,y)))
  const leaf=new T.ExtrudeGeometry(cut,{depth:.0014,bevelSize:.0002,
    bevelThickness:.0002,bevelSegments:1})
  leaf.translate(0,0,-.0007).rotateY(pi/2)
  mesh(flap,board,uv(leaf))
  flap.position.y+=.00033 // seat the lower bevel on the carton wall
  box(pale,board,0,h+.001,.058,.161,.002,.054,.0006,1)
  box(pale,board,0,h+.001,-.055,.161,.002,.06,.0006,1)
  box(pale,'paper',.073,h+.003,0,.024,.002,.162,.0006,1)
}

// Close a spun profile or cinched wrap across the remaining centre ring.
function seal(g,object,n,top,material) {
  const {position}=object.geometry.attributes
  const start=top?position.count-n-1:0
  const pos=[], index=[], center=new T.Vector3()
  for (let i=0;i<n;i++) {
    const v=new T.Vector3().fromBufferAttribute(position,start+i)
    pos.push(...v)
    center.add(v)
    index.push(n,i,(i+1)%n)
  }
  pos.push(...center.divideScalar(n))
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(top?index:index.reverse())
  mesh(g,material,uv(geo))
}

function canister(u,x,z,yaw) {
  const g=group(u,'Charcoal tub · screw lid',x,0,z,yaw)
  const label=printed('paper',0x474646,.54)
  const shell=turn(g,label,0,0,0,[
    [.05,0],[.061,0],[.065,.001],[.067,.004],[.067,.009],
    [.067,.128],[.066,.134],[.061,.14],[.06,.144]
  ],24)
  const {uv}=shell.geometry.attributes
  const height=uv.getY(uv.count-1)
  for(let i=0;i<uv.count;i++) {
    const s=i%25/24
    uv.setXY(i,(2+508*s)/512,(514+252*uv.getY(i)/height)/1024)
  }
  seal(g,shell,24,false,ink)
  const lid=mat('plastic',{color:0xedece6,roughness:.39})
  const cap=turn(g,lid,0,0,0,[
    [.06,.144],[.066,.144],[.067,.145],[.067,.149],[.066,.15],
    [.068,.151],[.068,.174],[.067,.176],[.064,.177],[.06,.176],[.053,.176]
  ],24)
  seal(g,cap,24,true,lid)
}

function bundle(u) {
  const g=group(u,'Gathered tangerine film',.33,0,.485,-.24)
  // A squat loose wrap, gathered up to one side and double folded under
  // its rim. The bottom rings lie flat while the thin upper folds splay.
  const rings=[
    [.001,0],[.036,0],[.05,.004],[.054,.013],[.053,.022],[.051,.032],
    [.047,.043],[.042,.052],[.034,.059],[.026,.063],[.019,.068],
    [.014,.071],[.013,.074],[.018,.079],[.023,.084],[.027,.091],
    [.023,.091],[.019,.084],[.014,.079],[.009,.074],[.002,.072]
  ]
  const colors=[]
  const film=mat('vinyl',{color:0xec7c22,roughness:.335,vertexColors:true})
  const skin=sheet(g,film,36,rings.length-1,(s,t,i,j)=>{
    const a=tau*s, [r,y]=rings[j], f=Math.min(.78,y/.093)
    const pinch=abs(sin(5*a+2*f+.63*sin(3*a+7*f)))-.58
    const crease=sin(3*a+4*f)+.45*cos(11*a+4*f)
    const radius=r*(1+(.16+.42*f)*pinch+.062*crease)
    const dy=j===rings.length-1?y:y+f*(.006*sin(4*a+4*f)+.004*crease)
    const shade=(j>15?.6:.94)+.24*pinch+.06*crease
    colors.push(shade,shade,shade)
    return [.91*radius*sin(a)-.013*f,dy,radius*1.11*cos(a)+.009*f]
  },.346,.125,true)
  skin.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  seal(g,skin,36,false,0xc5692b)
  seal(g,skin,36,true,0x93481a)
  creases(skin.geometry)
}

// u is centred on the appliance at fridgeH, with z measured from the wall.
// The rolled cabinet top ends at z=.681, short of the hinges and door.
export function fridgeTop(u) {
  cartons(u)
  packageBag(u,false)
  packageBag(u,true)
  canister(u,.311,.302,1.46+pi)
  canister(u,.164,.274,.53+pi)
  bundle(u)
  const end=group(u,'Dark folded carton',.327,0,.171,-.08)
  box(end,'black',0,.059,0,.112,.118,.076,.0015,1)
  box(end,ink,0,.119,.009,.11,.002,.058,.0006,1)
  return u
}
