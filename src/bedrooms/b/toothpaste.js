import { CanvasTexture, Shape, SRGBColorSpace } from 'three'
import { box, group, mat, rod } from '../../kit.js'
import { extrude, sheet, tau, turn } from '../../common/forms.js'

const { sin, cos, abs, exp, PI } = Math
const bell = x => exp(-x*x)
const width = 320, height = 192
let ink

// One original print sheet, laid out in mm. The silver film wraps the tube,
// the blue print is registered to the pouch folds, and the last strip is paper.
function artwork(c) {
  const fill = (color,x,y,w,h) => {
    c.fillStyle = color
    c.fillRect(x,y,w,h)
  }
  function label(word,x,y,size,limit,color,style='bold') {
    c.font = style+' '+size+'px Arial, sans-serif'
    c.textAlign = 'center'
    c.fillStyle = color
    c.fillText(word,x,y,limit)
  }
  function arc(x,y,r,start,end,color,line) {
    c.strokeStyle = color
    c.lineWidth = line
    c.beginPath()
    c.arc(x,y,r,start,end)
    c.stroke()
  }

  const silver = c.createLinearGradient(6,0,126,0)
  for (const [t,color] of [[0,'#eeeff1'],[.18,'#c2cad4'],[.38,'#f5f6f6'],
    [.56,'#fffefd'],[.77,'#d0d6dd'],[1,'#eeeff1']]) silver.addColorStop(t,color)
  fill(silver,0,0,132,height)
  fill('#ffffff85',2,6,128,7)
  for (let x=6;x<126;x+=.85) fill('#a5aab36e',x,6,.32,6.5)
  fill('#b0b4bc',3,12.7,126,.38)
  c.fillStyle = '#d7172c'
  c.beginPath()
  c.roundRect(36,14,60,29,[0,0,8,8])
  c.fill()
  label('Colgate',66,34,14.6,51,'#fff','italic bold')
  for (const [i,color] of ['#c54b51','#d2ae61','#569bab','#8876a2'].entries())
    arc(66,64,13,i*PI/2+.06,(i+1)*PI/2-.06,color,1.7)
  label('Total',66,67.5,11.5,30,'#272937','italic bold')
  label('Toothpaste',66,89,5.1,34,'#364465','normal')
  fill('#294da0',0,164,132,28)
  fill('#8ec9db',0,162,132,1.5)
  fill('#f8fafb',0,170,132,.55)

  const navy = '#152d48'
  fill('#73c8ea',132,0,118,height)
  for (const x of [135,240]) {
    fill('#c5eeff42',x,4,5,178)
    for (let y=7;y<178;y+=1.3) fill('#317c9638',x,y,5,.36)
  }
  for (const y of [21,24,166]) {
    fill('#419ec1',134,y,112,.55)
    fill('#c1efff',134,y+.55,112,.42)
  }
  // A small cluster of tilted lozenges and a muted teal side panel.
  fill('#80c9c3',205,51,23,42)
  label('GUM',216.5,60,6,19,navy)
  for (const [x,y,angle] of [[214,72,-.4],[220,81,.36]]) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.fillStyle = '#d3eeeb'
    c.beginPath()
    c.roundRect(-5,-3.6,10,7.2,2)
    c.fill()
    c.restore()
  }
  label('Neuro',164,54,10.3,35,navy)
  label('Energy',179,111,15,61,navy,'normal')
  label('& Focus',182,128,15,67,navy,'normal')

  // The spray's finer copy is obscured in both views.
  fill('#dedcd4',250,0,70,height)
  for (const y of [12,45]) fill('#878888',255,y,60,.65)
  label('Hair Spray',285,32,8,51,'#303237')
}

function printed(name,bakeColor,roughness,metalness=0) {
  if (!ink && typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = 4*width
    canvas.height = 4*height
    const c = canvas.getContext('2d')
    c.scale(4,4)
    artwork(c)
    ink = new CanvasTexture(canvas)
    ink.colorSpace = SRGBColorSpace
    ink.anisotropy = 8
    ink.name = 'Dresser toiletries · printed film and stock'
  }
  // Keep the canvas out of the kit's serialized material key.
  const stock = mat(0xffffff,{name,roughness,metalness,userData:{bakeColor}})
  if (ink) stock.map = ink
  return stock
}

function tube(p) {
  const g = group(p,'Colgate Total toothpaste',1.696,.655,2.570,1.22)
  const white = mat(0xf6f5ef,{roughness:.32})
  turn(g,white,0,0,0,[
    [0,.001],[.014,.001],[.015,0],[.017,0],[.018,.0013],[.018,.007],
    [.01735,.00745],[.018,.0079],[.0177,.021],[.0167,.022],[.012,.022]
  ],20).name = 'Flip cap · standing rim'
  box(g,white,0,.0075,.0179,.011,.004,.002,.0009,2).name = 'Living hinge'
  box(g,white,0,.008,-.0179,.009,.002,.002,.0008,1).name = 'Thumb catch'

  // From a circular shoulder to a flattened, slightly twisted heat seal.
  // B reflects Z. The front is at u=.5 and the printed U runs opposite u.
  const profile = [
    [21.6,12.8,12.8],[25,13.5,13.5],[28,17,17],[30,18.9,18.9],
    [34,19.1,19.1],[54,19.4,18.7],[79,20,17.6],[100,21,16.8],
    [122,22.6,15],[142,24.8,12],[160,26.6,9],[178,28.3,5],
    [190,29.2,1.9],[193,29.4,.58],[194,29.4,.38],[201,29.4,.38]
  ]
  const film = printed('Pearl toothpaste laminate',0xe5d8db,.33,.13)
  const n = 28
  function surface(u,j) {
    const [y,w,d] = profile[j], a = u*tau, t = y/201
    const s = sin(a), b = cos(a)
    const ripple = (.45*sin(y*.24+3*a)+.54*cos(5*a-9*t))*sin(PI*(y-21.6)/179.4)
    const x = (w*s-1.5*t*t)*.001
    const z = (d*b+ripple-.9*t*t*t*s+1.3*sin(t*PI)*t)*.001
    const flat = u<.25 ? .5-s*.25 : u>.75 ? -.5-s*.25 : s*.25
    const print = (flat*t**3+(.5-u)*(1-t**3))*120+66
    return [x,y*.001,z,print/width,1-(207-y)/height]
  }
  const body = sheet(g,film,n,profile.length-1,(u,v,i,j)=>surface(u,j),1,1,true)
  body.name = 'Colgate Total · tapered tube'
  // Area-weighted normals at the narrow sides would flip from one face to
  // the other as the section flattens. Use the profile tangent there.
  for (let j=0;j<profile.length;j++) for (const side of [-1,1]) {
    const i = side>0 ? n/4 : n*3/4
    const a = surface(i/n,Math.max(0,j-1)), b = surface(i/n,Math.min(j+1,profile.length-1))
    const slope = (b[0]-a[0])/(b[1]-a[1]), x = side/Math.hypot(1,slope)
    body.geometry.attributes.normal.setXYZ(j*(n+1)+i,x,-x*slope,0)
  }
  // Offset the two runs by one vertex so each end closes with a single triangle.
  sheet(g,white,n/2-1,1,(u,v,i)=>
    surface(.75+(v ? -i-1 : i)/n,profile.length-1).slice(0,3)).name = 'Sealed cut edge'
}

// More vertices around the welded sides, the kink under the wordmark and the
// two ridges of the zip. The tear stops partway across the right-hand panel.
const across = [-1,-.94,-.85,-.72,-.59,-.46,-.33,-.22,-.11,0,.10,.14,.26,.39,.54,.69,.84,.94,1]
const up = [0,4,11,22,37,53,69,80,87,93,99,105,114,125,134,141,144,146,148,151,155,164]
const n = across.length-1, k = up.length-1

function packet(i,j,side,inside=false) {
  const s = across[i], h = up[j], t = h/164, open = 1-s*s
  const shoulder = Math.min(1,Math.max(0,(s-.1)/.04))
  const wave = sin(13*s+12*t)+.6*sin(26*s-17*t)+.45*cos(11*s-32*t)
  const weld = inside && !open && j<k ? .9 : 0
  const x = s*(44+7*t+2*sin(PI*t)-weld) + 1.3*sin(9*t+2*s) + .55*wave
  const torn = 15*shoulder+3.4*side*open+1.3*sin(7*s)-.7*cos(17*s)
  const y = h + 7*t + t**5*torn + (1-t)**5*(3.6*s**8+(inside ? .45 : 0))
  // Front and rear panels draw together towards the mouth, but stay open.
  // A diagonal tuck and the alternating ridges to its left catch grazing light.
  const mid = 9*t+4*s*t+1.3*sin(11*t+4*s)+.9*wave
  const crease = -6*bell((h-95+17*s)/8)*bell((s+.48)/.46)
    +3*bell((h-109+19*s)/8)*bell((s+.54)/.38)
    -3.3*bell((s-.38+.17*sin(t*6))/.12)*sin(PI*t)
  const zip = j===16 || j===18 ? 1.25 : 0
  const depth = 13.6-7.8*t + 5*sin(PI*t*1.55) + 4*t**7 + zip
    + (side<0 ? crease : 1.45*cos(14*s+7*t)) + wave*(.7+sin(PI*t))
  const z = mid + side*((inside ? 0 : .32)+depth*open**.69)
  return [x*.001,y*.001,z*.001,(190+55*s)/width,1-(174-h)/height]
}

// Keep both sheets on precisely the same diagonals. Opposite diagonals on
// the non-planar folds can push the metallic lining through the outer film.
function lining(g,foil,n,k,point,w,h) {
  const {geometry} = sheet(g,foil,n,k,point,w,h)
  geometry.index.array.reverse()
  geometry.computeVertexNormals()
}

function tearStrip(g,blue,foil) {
  // A partial tear curls out from the front lip. Position and cross section
  // of each station, in mm relative to the little step in the cut.
  const a = packet(10,k,-1), b = packet(11,k,-1)
  const path = [
    [0,0,0,...b.slice(0,3).map((x,i)=>(x-a[i])*1000)],
    [-3,.5,-4,3,15.4,-1],[-5,-1,-10,4,14.9,-3],[-7,-3,-17,5,14,-5],
    [-8,-6,-24,7,12.7,-6],[-10,-11,-32,9,10.8,-7],[-12,-17,-39,10,9,-8],
    [-14,-24,-46,11,7,-9],[-16,-32,-53,12,6,-9]
  ]
  function end(i,v,inside) {
    const row = path[i], t = i/(path.length-1)
    const offset = [-t,.7*t,1-1.45*t]
    return offset.map((d,j)=>(a[j]+b[j])*.5+
      (row[j]+row[j+3]*(v-.5)+(inside ? .32*d : 0))*.001)
  }
  const m = path.length-1
  sheet(g,blue,m,1,(u,v,i)=>end(i,v,false),.072,.016)
  lining(g,foil,m,1,(u,v,i)=>end(i,v,true),.072,.016)
  for (const edge of [0,1])
    sheet(g,foil,m,1,(u,v,i)=>end(edge ? i : m-i,edge,v),.072,.00032)
  sheet(g,foil,1,1,(u,v)=>end(m,1-u,v),.016,.00032)
}

function gum(p) {
  const g = group(p,'Neuro Energy & Focus gum pouch',1.728,.655,2.518,.19)
  const face = printed('Energy & Focus · printed film',0x70bfde,.42,.055)
  const blue = mat(0x73c8ea,{roughness:.42,metalness:.055})
  const foil = mat(0xc4c9cb,{roughness:.34,metalness:.65})
  for (const side of [-1,1]) {
    sheet(g,side<0 ? face : blue,n,k,(u,v,i,j)=>{
      const point = packet(side<0 ? n-i : i,j,side)
      return side<0 ? point : point.slice(0,3)
    },.11,.164).name = side<0 ? 'Neuro · creased front' : 'Blue backing'
    lining(g,foil,n,k,(u,v,i,j)=>packet(side<0 ? n-i : i,j,side,true).slice(0,3),.11,.164)
    const rim = sheet(g,foil,n,1,(u,v,i)=>packet(side<0 ? n-i : i,k,side,v).slice(0,3),.11,.00032)
    if (side<0) {
      // The strip continues from this section of the cut instead of a rim.
      const indices = Array.from(rim.geometry.index.array)
      indices.splice((n-11)*6,6)
      rim.geometry.setIndex(indices)
    }
    sheet(g,blue,2,k,(u,v,i,j)=>packet(side<0 ? 0 : n,j,side*(1-2*u)).slice(0,3),.00064,.164)
  }
  // The standing gusset folds up between the two contact ridges.
  sheet(g,blue,n,2,(u,v,i)=>{
    const [x,y,z] = packet(i,0,-1)
    const lift = (1-abs(2*v-1))*(1-across[i]**2)*.0036
    return [x,y+lift,z+(packet(i,0,1)[2]-z)*v]
  },.11,.036)
  for (const side of [-1,1]) sheet(g,foil,n-1,1,(u,v,i)=>{
    const index = i+v
    const [x,y,z] = packet(index,0,side,true)
    if (side===1-v*2) return [x,y,z]
    return [x,y+.0036*(1-across[index]**2),(z+packet(index,0,-side,true)[2])*.5]
  },.11,.018)
  tearStrip(g,blue,foil)
}

// Side outlines in (Z,Y) millimetres. The trigger and shroud have different
// thicknesses, with a real finger gap under the projecting nose.
function mould(g,material,outline,thickness,bevel) {
  const shape = new Shape()
  for (const [i,[z,y]] of outline.entries()) {
    if (i) shape.lineTo(z*.001,y*.001)
    else shape.moveTo(z*.001,y*.001)
  }
  shape.closePath()
  const part = extrude(g,material,shape,0,0,0,thickness,bevel)
  part.rotation.set(PI/2,-PI/2,0,'YXZ')
  return part
}

function spray(p) {
  const g = group(p,'Black hair spray bottle',1.767,.655,2.562,-.39)
  const bottle = mat(0x202127,{roughness:.255})
  const black = mat(0x17181c,{roughness:.36})
  turn(g,bottle,0,0,0,[
    [0,.0025],[.018,.0025],[.022,.0002],[.024,0],[.026,.0004],
    [.0276,.002],[.028,.005],[.028,.133],[.0278,.137],[.0268,.141],
    [.024,.145],[.016,.150],[.013,.153],[.013,.159]
  ],24).name = 'Gloss black bottle · inset foot and sloping shoulder'
  const paper = printed('Hair spray · paper slip',0xd3d0cb,.57)
  sheet(g,paper,8,1,(u,v)=>{
    const angle = 1.3+u*1.42
    return [.02815*sin(angle),.043+.027*v,.02815*cos(angle),
      (315-60*u)/width,1-(49-41*v)/height]
  }).name = 'Hair Spray'
  turn(g,black,0,0,0,[
    [.0128,.154],[.015,.154],[.0158,.155],[.0158,.157],[.0151,.1576],
    [.0158,.1584],[.0158,.171],[.0145,.1725],[.0108,.1725],
    [.0108,.181],[.009,.182],[0,.182]
  ],18).name = 'Threaded collar and retaining ring'
  mould(g,black,[
    [8,176],[10,190],[12.5,204],[11.5,211],[7,215],[0,217],
    [-14,218],[-25,217],[-29,215],[-29,204],[-18,203],[-11,198],[-8,177]
  ],.017,.0016).name = 'Rounded pump housing'
  mould(g,bottle,[
    [-12,205],[-19,201],[-20,192],[-25,181],[-32,174],[-31,172],
    [-27,173],[-20,179],[-16,187],[-14,196],[-10,199]
  ],.009,.00075).name = 'Curved trigger'
  rod(g,black,0,.209,-.029,0,.209,-.034,.0066,.0061,16)
  rod(g,bottle,0,.209,-.034,0,.209,-.0347,.0048,.0044,14)
  rod(g,0x090a0c,0,.209,-.0347,0,.209,-.0349,.0011,.0011,8)
  rod(g,bottle,-.0088,.205,-.011,.0088,.205,-.011,.0027,.0027,10).name = 'Trigger pivot'
}

export function toothpaste(p) {
  const items = group(p,'Toothpaste, gum and hair spray')
  tube(items)
  gum(items)
  spray(items)
  return items
}
