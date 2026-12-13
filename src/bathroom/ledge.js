import * as T from 'three'
import { box, group, mat, rod } from '../kit.js'
import { disc, pi, sheet, slab, tau, turn } from '../common/forms.js'

const white = mat(0xf5f4ef, { roughness:.31 })
const blue = mat(0x283f94, { roughness:.28 })
const navy = mat(0x193056, { roughness:.32 })
const graphite = mat(0x191b1d, { roughness:.34 })
const satin = mat('steel', { roughness:.32, metalness:.72 })

// The mirror sees the backs, too. Give each package two panels of invented
// print on one shared wrap. Coordinates in each strip run from the bottom up.
let print
function packaging() {
  if (print) return print
  const pixels = new Uint8Array(512*1024*4)
  const stock = 0xf4f3ed, ink = 0x293956, cobalt = 0x223f99, wine = 0x763647
  let strip = 0
  function rect(color,x,y,w,h) {
    for (let j=0; j<h; j++) {
      let k = 4*((strip*256+y+j)*512+x)
      for (let i=0; i<w; i++) {
        pixels[k++]=color>>16; pixels[k++]=color>>8; pixels[k++]=color; pixels[k++]=255
      }
    }
  }
  function ellipse(color,x,y,rx,ry) {
    for (let j=1-ry; j<ry; j++) {
      const r = Math.round(rx*Math.sqrt(1-(j/ry)**2))
      rect(color,x-r,y+j,2*r,1)
    }
  }
  function lines(color,x,y,w,n) {
    for (let i=0; i<n; i++) rect(color,x,y+i*5,w-((i*7+5)%17),2)
  }
  function marks(color,x,y,w,h) {
    for (let i=0; i<w; i+=10) {
      const a = (i%3)*Math.floor(h/6)
      rect(color,x+i,y,3,h-a)
      rect(color,x+i+3,y+a,5,3)
      rect(color,x+i+6,y+a,2,h-a)
    }
  }
  for (strip=0; strip<4; strip++) {
    rect(strip===3?0xd4d6d6:stock,0,0,512,256)
    if (strip===1) {
      rect(cobalt,0,18,512,112)
      rect(0x7495c1,0,122,512,4)
      rect(stock,319,24,130,198)
    }
    const w = strip===1?110:154
    const x = 384-w/2
    rect(ink,x,204,w,5)
    lines(0x676877,x,130,w,14)
    lines(0x70727a,x,87,w,7)
    for (let j=0; j<53; j+=4) rect(ink,x+j,42,1+j%3,32)
    lines(ink,x+60,46,w-60,5)
  }
  strip=0
  for (let i=0; i<117; i++) rect(cobalt,215-i,94+i,1+i,1)
  rect(wine,41,199,53,10)
  marks(ink,41,163,100,26)
  marks(stock,146,163,60,24)
  for (const [y,w] of [[151,68],[134,80],[121,97],[110,48]]) rect(ink,42,y,w,5)
  rect(wine,42,85,175,14)
  lines(0x6e6e73,42,59,144,4)
  rect(ink,42,33,54,5)
  strip=1
  marks(ink,67,172,124,20)
  rect(ink,79,154,98,4)
  lines(0xb1c6e6,71,68,124,7)
  rect(stock,103,42,51,5)
  strip=2
  ellipse(0xc71c37,128,225,126,31)
  rect(0xd51931,0,221,256,22)
  marks(stock,68,212,124,17)
  ellipse(0xa04f81,138,147,73,34)
  ellipse(0xdaa766,115,149,64,34)
  ellipse(stock,122,151,62,30)
  marks(0x484854,78,144,95,14)
  rect(0x74717e,87,97,82,4)
  ellipse(0xb8c0c8,128,44,44,25)
  ellipse(stock,128,52,44,26)
  lines(0x797785,97,48,65,3)
  strip=3
  rect(ink,26,207,208,9)
  lines(0x61616c,30,88,124,20)
  rect(ink,170,98,50,44)
  lines(ink,30,40,178,6)
  const map = new T.DataTexture(pixels,512,1024)
  map.name='Vanity · two-sided packaging'
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4
  map.generateMipmaps=true
  map.needsUpdate=true
  print=[0xe5e5e4,0xb0bad7,0xefe3dc,0xb1b3b6].map((bakeColor,i)=>{
    const m=new T.MeshStandardMaterial({map,roughness:i===3?.46:.33,metalness:i===3?.3:0})
    m.userData.bakeColor=bakeColor
    return m
  })
  return print
}

// Mould sections in mm [height, X radius, Z radius, X offset, Z offset].
// Project the print across the flat panels, around the arc on the round tub.
function body(p,material,rows,n=16,power=2,wrap=-1) {
  const bottom=rows[0][0], top=rows.at(-1)[0]
  const cap=([y,,,x,z])=>[y,.15,.15,x,z]
  const rings=[cap(rows[0]),...rows,cap(rows.at(-1))]
  const width=tau*.001*Math.max(...rows.map(([,w,d=w])=>(w+d)/2))
  return sheet(p,material,n,rings.length-1,(u,v,i,j)=>{
    const [y,w,d=w,x=0,z=0]=rings[j]
    const a=(u-.25)*tau, s=Math.sin(a), c=Math.cos(a)
    const k=(Math.abs(s)**power+Math.abs(c)**power)**(-1/power)
    const t=wrap===1 ? u : u<=.5 ? .25+.25*s*k : .75-.25*s*k
    const end=j===0 ? -1 : j===rings.length-1 ? 1 : 0
    const uv=wrap<0
      ? [u*width,(y+end*rings[j-end][1])*.001]
      : [t,(wrap+.03125+.9375*(y-bottom)/(top-bottom)+end*.01)*.25]
    return [(x+w*s*k)*.001,y*.001,(z+d*c*k)*.001,...uv]
  },1,1,true)
}

function lotion(p) {
  const g=group(p,'Lotion pump',7.266,0,-.212,-.08)
  body(g,packaging()[0],[
    [0,42,23],[1,45,25],[4,47,27],[10,48,28],[125,48,28],
    [131,47,27],[136,44,25],[140,38,21],[142,22,16],[143,15,14]
  ],24,4.6,0)
  turn(g,blue,0,.142,0,[
    [.014,0],[.018,.001],[.018,.004],[.0175,.005],[.018,.006],
    [.018,.019],[.016,.021],[.010,.0215],[.009,.023],[.006,.023]
  ],18)
  disc(g,white,0,.164,0,.0075,.014,12,.007)
  const pump=group(g,'Thumb press and outlet',0,.18,0,1.19)
  const arm=body(pump,white,[
    [-12,5,2],[-10,11,4],[-4,13,5],[4,12,5],[14,9,3.5,0,-1],
    [26,6,3,0,-2],[34,5,3],[37,4,2]
  ],12,3)
  arm.rotation.x=pi/2
  disc(pump,white,0,-.006,.033,.0032,.005,10,.004)
  disc(pump,0x898482,0,-.0062,.033,.0017,.0004,8)
}

function cream(p) {
  const g=group(p,'Cobalt lid cream jar',7.66,0,-.198,.26)
  body(g,packaging()[1],[
    [0,40],[1,43],[4,45],[10,45.5],[82,46],[87,45.5],[90,43],[93,42]
  ],28,2,1)
  turn(g,blue,0,.091,0,[
    [.042,0],[.046,.0003],[.047,.0015],[.047,.014],[.0465,.016],
    [.044,.017],[.041,.017],[.040,.0163],[.038,.016],[0,.016]
  ],28)
}

function tissue(p,full) {
  const g=group(p,full?'Spare tissue roll':'Partly used tissue roll',
    full?7.524:7.425,0,full?-.192:-.219)
  const r=full?.054:.030, h=.103
  const paper=mat('paper',{color:0xf7f6ef})
  // Shallow ridges across the cut edge catch the vanity light. Keep the
  // centre circular to seat the paper against the outside of the core.
  const layers=full?[.047,.038,.032,.026]:[.026,.023]
  const rings=[[.020,0],[r-.002,0],[r,.001],[r,h-.001],[r-.001,h],
    ...layers.flatMap(q=>[[q,h],[q-.00045,h-.00018],[q-.001,h]]),[.020,h],[.0198,h-.001]]
  sheet(g,paper,28,rings.length-1,(u,v,i,j)=>{
    const a=tau*u,[radius,y]=rings[j]
    const weight=Math.max(0,(radius-.020)/(r-.020))
    const q=radius+weight*(.0006*Math.cos(2*a)+.00035*Math.sin(5*a))
    const ripple=y>.05?weight*.00045*Math.cos(3*a):0
    return [q*Math.sin(a),y+ripple,q*Math.cos(a),u*tau*r,y+r-radius]
  },tau*r,h,true)
  turn(g,mat('cardboard',{color:0xa4917d}),0,0,0,[
    [.021,h-.0015],[.020,h-.0003],[.0183,h-.0005],[.0183,0],[.020,0]
  ],28)
  // A short leaf curls away from the nearly bare core, toward the foil packet.
  if (!full) {
    const edge=[[-17,24],[-24,19.4],[-29,13],[-34,10],[-42,11],[-52,16]]
    sheet(g,mat('paper',{color:0xf7f6ef,side:T.DoubleSide}),5,7,(u,v,i)=>{
      const [x,z]=edge[i]
      return [(x+u*(3*Math.sin(v*8)+8*v))*.001,.001+v*(h-.002),
        (z+u*(3*Math.cos(8*v)+6*(1-v)))*.001]
    },.04,h)
  }
}

// Local +Y runs from the handle to the nose, +X toward the tufts.
function brush(p,standing) {
  const g=group(p,'Toothbrush')
  body(g,white,[
    [0,4,4],[2,7,7],[8,9,9],[27,11,10],[70,11,10],[105,9,9],
    [121,8,8],[129,6,6,-1],[137,4.5,4.5,-3],[154,3,3,-6],
    [164,2.5,3,-7],[169,2.3,4.6,-8],[189,2.2,4.7,-8],
    [193,2,3.2,-8],[194,1,1,-8]
  ],12)
  if (standing) {
    g.scale.set(.67,.97,.75)
    body(g,navy,[
      [27,1,3,10],[40,2.4,7,9.8],[76,2.5,6,9.5],[111,2.2,5,8],[120,.8,3,7.5]
    ],10)
    box(g,navy,-.0095,.180,0,.0022,.021,.008,.001,1)
  }
  const ice=mat(0x91b4c8,{roughness:.58})
  for (let i=0; i<7; i++) for (const side of [-1,1]) {
    const y=.171+i*.0032
    const tint=i===0||i>=5?navy:i===3?ice:standing?white:blue
    rod(g,tint,-.0065,y,.00165*side,.0035+Math.abs(i-3)*.00055,
      y+.00036*(i-3),.0021*side,.00142,.00165,5)
  }
  return g
}

function tumbler(p) {
  const g=group(p,'Brushed tumbler',8.012,0,-.204)
  turn(g,satin,0,0,0,[
    [0,0],[.032,0],[.035,.001],[.036,.005],[.043,.083],
    [.042,.088],[.040,.088],[.033,.007],[.032,.005],[0,.005]
  ],24)
  turn(g,'aluminum',0,0,0,[
    [.042,.082],[.044,.0825],[.044,.098],[.0435,.100],[.042,.1005],
    [.041,.1],[.0408,.098],[.040,.086]
  ],24)
  const tilt=group(g,'Brush resting against rim',.013,.00554,.011)
  tilt.rotation.z=-.2029
  brush(tilt,true).rotation.y=-2.82
  // Folded foil points down into the cup. The white cap tilts toward the brush.
  const tube=group(g,'Rolled-up tube',-.017,.006045,.008,.45)
  tube.rotation.z=.0871
  body(tube,mat('foil',{color:0xe4e4e0,metalness:.29,roughness:.47}),[
    [0,12,1],[28,10,3,2],[68,13,4,1],[85,12,6,-1],[104,14,7],
    [117,15,12,5],[127,14,13,9],[130,11,10,10]
  ],16,2.4)
  const neck=group(tube,'White cap',.01,.129,0)
  neck.rotation.z=-.31
  disc(neck,white,0,0,0,.014,.006,16,.012)
  disc(neck,white,0,.0055,0,.0115,.021,16,.0125)
  disc(neck,white,0,.026,0,.0135,.002,16)
  const packet=group(g,'Dark refill',.002,.004579,-.016,-.22)
  packet.rotation.x=-.14935
  box(packet,graphite,0,.068,0,.036,.134,.012,.005,2)
  box(packet,0xe3c591,0,.124,.006,.033,.005,.0006)
}

function toothpaste(p) {
  const g=group(p,'Standing toothpaste',8.209,0,-.213,-.064)
  turn(g,white,0,0,0,[
    [0,0],[.013,0],[.014,.001],[.0145,.004],[.014,.006],
    [.0145,.0065],[.015,.022],[.014,.024],[.012,.024]
  ],18)
  body(g,packaging()[2],[
    [23,12],[27,15],[34,16.5],[53,17.5,17],[93,20,16],
    [126,23,13],[150,25,9],[168,28,4],[175,29,1],[178,29,.9]
  ],20,2.25,2)
  box(g,0xb6162d,0,.177,0,.059,.005,.0022,.0008,1)
  box(g,0xe6d7c5,0,.180,0,.058,.0014,.0017)
  box(g,navy,-.007,.180,.0009,.003,.0014,.0002)
}

function shaver(p) {
  const g=group(p,'Cordless foil shaver',8.345,0,-.22,-.15)
  body(g,graphite,[
    [0,14,13],[1,16,15],[4,17,16],[13,17.5,16.5],[60,16,15],
    [96,15,15,0,1],[125,16,16,0,2],[140,19,17,0,2],[146,18,16,0,2],
    [149,16,15,0,2]
  ],20,2.8)
  body(g,'rubber',[
    [19,6,2,0,14],[30,10,3,0,14],[73,9,3,0,13],[118,10,3,0,15],
    [131,9,3,0,16],[136,6,2,0,16]
  ],16)
  rod(g,'blackMetal',0,.104,.016,0,.104,.0185,.0065,.006,14)
  rod(g,satin,0,.077,.015,0,.077,.0167,.0022,.0022,10)
  const head=group(g,'Pivoting cutter block',0,.146,.002)
  head.rotation.x=.29
  box(head,'black',0,.008,0,.045,.024,.038,.007,2)
  for (const side of [-1,1]) {
    rod(head,graphite,.021*side,.003,0,.024*side,.003,0,.007,.006,12)
    box(head,graphite,side*.021,.017,0,.004,.017,.035,.0018,1)
  }
  // Two dark metal foils with a narrow brighter comb between them.
  for (const z of [-.009,.009]) {
    sheet(head,mat('steel',{color:0x565859,roughness:.46}),1,10,(u,v)=>{
      const a=v*pi
      return [(u-.5)*.039,.018+.008*Math.sin(a),z+.008*Math.cos(a)]
    },.039,.025)
  }
  box(head,satin,0,.022,0,.039,.004,.004,.001,1)
  for (let i=-8; i<=8; i++) box(head,graphite,i*.0022,.024,0,.0009,.0004,.0038)
  const guard=group(p,'Clip-on guard',8.401,0,-.204,-.24)
  slab(guard,'black',0,.003,0,.047,.006,.035,.007,.001,2)
  for (let i=-5; i<=5; i++)
    box(guard,0x47484a,i*.0037,.008,0,.0017,.009,.027,.0007,1).rotation.x=.19
}

function grooming(p) {
  const g=group(p,'Silver razor',7.994,0,-.155,-.092)
  const grip=group(g,'Tapered handle',0,.013733,0)
  grip.rotation.z=-pi/2-.08
  body(grip,'aluminum',[
    [2,4],[8,5],[13,4],[16,5],[28,5.5],[71,6],[97,6],[100,5.7],[101,5]
  ],12)
  const head=group(g,'Razor head',0,.019492,0)
  head.rotation.z=-.11
  box(head,satin,0,0,0,.006,.039,.017,.002,1)
  box(head,'blackMetal',-.003,0,0,.002,.035,.013,.0008,1)
  for (let i=-1; i<=1; i++) box(head,'chrome',-.004,0,i*.003,.0005,.034,.0016)
  const floss=group(p,'Floss compact',8.107,0,-.194,-.42)
  slab(floss,white,0,.005,0,.059,.010,.041,.007,.0015,2)
  slab(floss,white,0,.012,0,.059,.0045,.041,.007,.001,2)
  box(floss,0xbfc2c0,0,.010,.020,.015,.002,.001)
  const clip=group(p,'Nail clipper',8.159,0,-.188,-.25)
  slab(clip,satin,0,.0015,0,.019,.003,.062,.007,.0006,2)
  slab(clip,'chrome',0,.005,0,.018,.002,.059,.006,.0005,2).rotation.x=-.094
  disc(clip,satin,0,.001,.022,.0035,.011,10)
  slab(clip,'aluminum',0,.010,-.002,.016,.002,.053,.005,.0006,2).rotation.x=-.046
}

export function buildLedgeItems(parent) {
  const p=group(parent,'Vanity shelf contents',0,1.163,0)
  lotion(p)
  const foil=group(p,'Foil sachet',7.344,0,-.231,-.26)
  body(foil,packaging()[3],[[0,25,3],[4,25,6],[43,25,5],[52,25,1]],12,5,3)
  const flat=group(p,'Brush beside lotion',7.405,.011,-.157,.058)
  brush(flat,false).rotation.z=pi/2
  tissue(p,false)
  tissue(p,true)
  cream(p)
  tumbler(p)
  grooming(p)
  toothpaste(p)
  shaver(p)
  return p
}
