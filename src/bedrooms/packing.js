import * as T from 'three'
import { box, group, mat, mesh, uv } from '../kit.js'
import { pi, sheet, signed, tau } from '../common/forms.js'

const { abs, sin, cos, max, min } = Math
const width = .138, board = .0022, score = .332
let printed

// Coated paperboard. The colour blocks and sprigs are drawn in millimetres
// so the ink follows the panel over the crease and onto the raised flap.
function printStock() {
  if (printed) return printed
  const w = 276, h = 828, data = new Uint8Array(w*h*4)
  const bands = [0xaa5138, 0xd99442, 0xe0be69, 0x438681, 0x235d61]
  for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
    // D reflects the room's Z axis. Keep the swatches on the chair side.
    const x = (w-i-.5)/2, y = (j+.5)/2
    let ink = 0xf4f0e6
    if (y < 9 || abs(y-327) < 3) ink = 0x418778
    if (y >= 14 && y < 149) {
      const k = Math.floor((y-14)/27), v = (y-14)%27
      if (v < 1.2) ink = 0xb8b9ac
      else if (x > 91+5*sin(v*.13) && x < 129 && v < 26) ink = bands[k]
      else if ((x-79)**2+(v-13)**2 < 28) ink = bands[k]
      else if (x > 11 && x < 56+10*cos(k*4) && abs(v-13)<4) ink = 0xd7d8c9
    }
    if (y > 164 && y < 294) {
      const t = (y-164)/130, a = x-89+7*sin(6*t), b = (y-164)%26-13
      if (abs(a)<1.1 || (a/13)**2+((b-.43*abs(a))/6)**2 < 1) ink = 0x255649
      if (x > 108 && x < 125 && t>.18 && t<.77 && (x+y*.2)%4 < 2.5) ink = 0x686c61
      if (((x-60)/7)**2+((y-221)/40)**2 < 1) ink = 0x71aea2
      if (x>11 && x<37 && (abs(y-279)<6 || abs(y-181)<3)) ink = 0x9baba3
    }
    if ((x-110)**2+(y-353)**2 < 82) ink = 0x50816a
    const p = 4*(i+j*w)
    data[p] = ink>>16
    data[p+1] = ink>>8&255
    data[p+2] = ink&255
    data[p+3] = 255
  }
  const map = new T.DataTexture(data,w,h)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.repeat.set(1/width,1/.414)
  map.needsUpdate = true
  printed = mat('paper',{map,color:0xffffff,roughness:.55,userData:{bakeColor:0xd8d9c9}})
  return printed
}

function openCarton(parent) {
  const g = group(parent,'Open carton',4.044,0,1.593,-pi/2+.035)
  const kraft = mat('cardboard',{color:0xad8b66})
  const fibre = mat('cardboard',{color:0xd2b891})
  const inner = width-2*board
  box(g,kraft,0,board/2,0,inner,board,inner)
  for (const side of [-1,1])
    box(g,kraft,side*inner/4,board*1.5,0,inner/2-.0006,board,inner,.0004,1)

  // Each face wraps a real hollow interior. The four cuts start just
  // above the score, with a slightly twisted, exposed edge at the mouth.
  const flaps = [[.043,.34,.003],[.065,.15,-.003],[.056,.12,.002],[.077,.21,-.004]]
  flaps.forEach(([length,angle,twist],k)=>{
    const panel = group(g,'Scored flap',0,0,0,k*pi/2)
    const rows = [0,score-.003,score-.001,score,score+.001,score+.004,
      score+.48*length,score+length-.0006,score+length]
    const last = rows.length-1
    function point(u,j,inside) {
      const s = u-.5, rise = max(0,rows[j]-score), t = rise/length
      const cut = min(1,rise/.004)
      const crease = j===3 ? .00043 : j===2 || j===4 || j===last ? .0002 : 0
      const trim = board*(inside+(1-inside)*cut)+.0014*t*t+(1-2*inside)*crease*(1-cut)
      const warp = t*t*(twist*s+.0017*sin(5*s+k))
      const y = min(score,rows[j])+rise*cos(angle)+t*twist*s
      const z = width/2-board*inside+rise*sin(angle)+warp+(inside*2-1)*crease
      return [s*(width-2*trim),y,z]
    }
    for (const inside of [0,1]) {
      const stock = inside ? kraft : k%2 ? 'paper' : printStock()
      sheet(panel,stock,8,last,(u,v,i,j)=>[
        ...point(inside ? 1-u : u,j,inside),width*u,rows[j]
      ])
    }
    sheet(panel,fibre,8,1,(u,v)=>point(u,last,v),width,board)
    for (const side of [0,1])
      sheet(panel,fibre,1,last-3,(u,v,i,j)=>point(side,j+3,side ? u : 1-u),board,length)
  })
}

// A crushed wrapper lying across its gusset. The closed ends pinch into
// scalloped heat seals. The centre buckles into opposing diagonal folds.
function wrapper(parent) {
  const g = group(parent,'Crumpled wrapper',4.046,0,1.454,.048)
  const film = mat('vinyl',{color:0xffffff,roughness:.43,vertexColors:true})
  const pink = new T.Color(0xbc2266), white = new T.Color(0xf5e5da)
  const tint = [], n = 32
  const rows = [0,.018,.05,.068,.082,.1,.14,.2,.26,.31,.35,.39,.44,.5,.55,.61,
    .66,.71,.76,.8,.85,.89,.92,.94,.96,.98,1]
  const body = sheet(g,film,n,rows.length-1,(u,v,i,j)=>{
    const a = tau*u, t = rows[j], end = min(t,1-t)
    const fullness = T.MathUtils.smoothstep(end,.05,.235)
    const s = -cos(a)*(1+.41*(1-fullness)*sin(a)**2)
    const wave = sin(5*a+12*t)+.58*cos(8*a-21*t)+.41*sin(14*a+29*t)
    const pinch = .12*wave+.12*sin(30*t+3*a)-.13*cos(4*a-9*t)
    const x = .141*(t-.5)
    const z = (.035+.002*sin(17*t)-.004*fullness)*s+.003*cos(7*t)
    const mid = .024+.006*sin(7*t)+.003*cos(13*t)+.003*sin(5*s+7*t)
      +.0014*sin(16*s+4*t)*(1-fullness)
    const ry = .001+.031*fullness
    const y = max(0,mid+ry*signed(sin(a),.72)*(1+pinch))
    const dye = t>.939 || (u>.34 && u<.43) ? white : pink
    const shade = (.91+.065*wave)*(end<.08 ? .84+.14*cos(a*14) : 1)
    tint.push(dye.r*shade,dye.g*shade,dye.b*shade)
    return [x,y,z,u*.2,t*.141]
  },1,1,true)
  body.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  // Close each narrow seal across the thickness of the film. Separate
  // normals preserve the cut even where it follows a deep wrinkle.
  const pos = body.geometry.attributes.position
  for (const end of [0,1]) {
    const cut = new T.BufferGeometry(), points = [], index = []
    for (let i=0;i<n;i++) {
      const k = i+end*(n+1)*(rows.length-1)
      points.push(pos.getX(k),pos.getY(k),pos.getZ(k))
    }
    for (let i=0;i<n/2;i++) {
      if (i>0) index.push(i,n-i,i+1)
      if (i+1<n/2) index.push(i+1,(n-i)%n,n-i-1)
    }
    cut.setAttribute('position',new T.Float32BufferAttribute(points,3))
    cut.setIndex(end ? index.reverse() : index)
    mesh(g,mat('vinyl',{color:end ? white : pink}),uv(cut))
  }
}

function wardrobeTop(parent) {
  const g = group(parent,'Wardrobe · papers and blue carton',4.359,2.010,2.048,-pi/2+.021)
  const paper = color => mat('paper',{color,roughness:.68})
  // Exposed edges of three bundles and the dark covers between them.
  let y = 0
  for (const [x,z,w,d,h,yaw,tone] of [
    [.012,.003,.379,.291,.016,-.031,0x65584e],
    [-.009,.006,.353,.282,.011,.065,0x514944],
    [.002,-.002,.366,.274,.017,-.011,0x746658]
  ]) {
    const pack = group(g,'Paper bundle',x,y,z,yaw)
    box(pack,paper(tone),0,h/2,0,w,h,d,.0008,1)
    box(pack,paper(0x363039),0,h+.00075,0,w+.004,.0015,d+.004,.0005,1)
    y += h+.0015
  }
  const carton = group(g,'Blue carton',-.004,y,.009,-.044)
  box(carton,paper(0x28365d),0,.009,0,.343,.018,.248,.0014,1)
  box(carton,paper(0x445b93),0,.034,0,.349,.032,.254,.0018,2)
  box(carton,paper(0x8295b8),.038,.041,.1272,.242,.003,.0004)
  box(carton,paper(0xe6e4d9),-.119,.033,.1274,.057,.023,.0008,.00038,1)
  box(carton,paper(0x8c93a0),-.122,.033,.12798,.036,.008,.00036)
}

export function packing(parent,id) {
  if (id !== 'D') return
  const g = group(parent,'Packing · D')
  openCarton(g)
  wrapper(g)
  wardrobeTop(g)
}
