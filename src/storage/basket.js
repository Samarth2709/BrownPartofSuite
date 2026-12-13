import * as T from 'three'
import { block, group, mat, mesh, pipe, uv } from '../kit.js'
import { seeded, sheet, tau } from '../common/forms.js'
import { levels } from '../layout.js'

const { sin, cos, exp, abs, PI } = Math
const bell = t => exp(-t*t)

// Leave the linen and crinkled vinyl relief maps in metre coordinates.
// Only the dyed bands and the pale motif under the cover need new albedo.
let weave, film
function finish(key, size, w, h, mean, shade) {
  const bytes = new Uint8ClampedArray(size*size*4), rand = seeded(4639)
  for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
    const k = (j*size+i)*4
    const [r,g,b] = shade((i+.5)/size,(j+.5)/size)
    const grain = (rand()+rand()-1)*13
    bytes.set([r+grain,g+grain,b+grain,255],k)
  }
  const map = new T.DataTexture(new Uint8Array(bytes.buffer),size,size)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(1/w,1/h)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  const m = mat(key).clone()
  m.color.set(0xffffff)
  m.map = map
  m.userData.bakeColor = mean
  return m
}

const pitch = .028
function bandedLinen() {
  if (weave) return weave
  weave = finish('linen',96,.048,pitch*2,0xcac9c2,(u,v)=>{
    const thread = cos(tau*(u+v))
    const y = (2*v+.013*thread+1)%1
    const crossing = bell((u-(abs(v-.5)<.25?.25:.75))/.048)
    const rib = abs(y-.5)
    const light = rib<.27 ? 238-32*(rib/.27)**4 : 146-28*bell((rib-.29)/.07)+58*crossing
    const l = light+5*thread+4*sin(32*tau*u)*cos(38*tau*v)
    return [l+2,l+1,l-5]
  })
  weave.side = T.DoubleSide
  return weave
}

function clearCover() {
  if (film) return film
  film = finish('vinyl',256,.50,.44,0x77777a,(u,v)=>{
    const a = u-.55, b = v-.52
    const radius = Math.hypot(a,b*.93)+.008*cos(6*Math.atan2(b,a))
    if (radius<.137) return [225,218,213]
    if (radius<.155) return [194,162,157]
    if (abs(u-.165)<.035 && abs(v-.6)<.197 && (v*27)%1>.19)
      return [198,199,195]
    const l = 102+9*sin(19*u+cos(9*v))+7*sin(26*v+4*sin(22*u))+6*cos(42*(u-v))
    return [l,l+1,l+5]
  })
  film.roughness = .225
  film.vertexColors = true
  film.normalScale.setScalar(.48)
  return film
}

// Rounded rectangle, starting at the right end of the near face. Keep
// explicit outward directions for the ridges and binding at the corners.
function outline(x,z,r,steps) {
  const path = []
  for (let k=0; k<4; k++) {
    const sx = k<2?1:-1, sz = k===0 || k===3?1:-1
    for (let i=0; i<steps; i++) {
      const angle = (k+Math.min(1,i/3))*PI/2
      const dx = sin(angle), dz = cos(angle)
      const t = Math.max(0,(i-3)/(steps-3))
      path.push([sx*(x-r)*(k%2?1-2*t:1)+r*dx,
        sz*(z-r)*(k%2?1:1-2*t)+r*dz,dx,dz])
    }
  }
  return path
}

const wall = outline(.26,.222,.059,10)
const rows = 20
function side(i,t,offset=0) {
  const [x,z,nx,nz] = wall[i%wall.length]
  const a = tau*i/wall.length, weight = sin(PI*t)
  // The upper west corner is pulled in under the load. A diagonal tuck
  // crosses two successive hills in the front panel below the open rim.
  const buckle = bell((t-.67-.13*sin(a))/.102)*bell((x+.215)/.096)
  const pleat = .009*sin(6*a+4*t)+.006*cos(9*a-12*t)+.004*sin(3*a+23*t)
  const bulge = offset-.024*(1-t)**4+.009*weight-.048*buckle+pleat*(.3+.7*t)
  const y = .01+t*rows*pitch + t*(.012*sin(3*a+.5)+.011*cos(5*a+2*t))
    + weight*.01*cos(6*a+4*t)-.008*buckle
  return [x+nx*bulge-.007*t, y, z+nz*bulge+.005*t]
}

function hamper(p) {
  const n = wall.length, binding = mat('cotton',{color:0xf0ede2})
  sheet(p,bandedLinen(),n,rows*2,(u,v,i,j)=>{
    const point = side(i,v,j%2?.0022:-.0016)
    return [...point,u*1.824,v*rows*pitch]
  },1,1,true).name = 'Raised white bands and woven grey slots'
  const lip = [[-.004,-.012],[.003,-.012],[.006,-.008],[.006,.001],[.003,.005],[-.003,.005],[-.006,.001],[-.005,-.012]]
  sheet(p,binding,n,lip.length-1,(u,v,i,j)=>{
    const [r,h] = lip[j], [x,y,z] = side(i,1,r)
    return [x,y+h,z]
  },1.824,.046,true).name = 'Bound cotton rim'
  sheet(p,binding,n,3,(u,v,i,j)=>{
    const [x,,z] = side(i,0,[-.016,-.005,.001,-.0016][j])
    return [x,[.002,0,.005,.01][j],z]
  },1.824,.027,true).name = 'Turned bottom edge'
  const foot = wall.map((_,i)=>{
    const [x,,z] = side(i,0,-.016)
    return new T.Vector3(x,.002,z)
  })
  const floor = new T.BufferGeometry().setFromPoints([...foot,new T.Vector3(0,.002,0)])
  floor.setIndex(foot.flatMap((_,i)=>[n,(i+1)%n,i]))
  mesh(p,binding,uv(floor)).name = 'Basket bottom'

  // Two short, flat cotton loops. The one on the wall side folds out,
  // while the other turns in over the laundry beneath the bundle.
  for (const s of [-1,1]) {
    const a = s>0?4:28, b = s>0?8:24
    const anchor = (i,t,r) => new T.Vector3(...side(i,t,r))
    const l = anchor(a,1,.002), r = anchor(b,1,.002)
    const span = (t,h,dx) => l.clone().lerp(r,t).add(new T.Vector3(dx,h,0))
    const cord = new T.CatmullRomCurve3([
      anchor(a,.91,-.002),anchor(a,.96,.003),l,
      span(.15,.041,.008),span(.52,.059,.013),span(.87,.045,.009),
      r,anchor(b,.96,.003),anchor(b,.91,-.002)
    ])
    const tape = [[.0015,.013],[.0025,.012],[.0025,-.012],[.0015,-.013],
      [-.0015,-.013],[-.0025,-.012],[-.0025,.012],[-.0015,.013]]
    sheet(p,binding,tape.length,16,(u,v,i)=>{
      const q = cord.getPointAt(v), d = cord.getTangentAt(v)
      const [dx,w] = tape[i%tape.length]
      return [q.x+dx,q.y-d.z*w,q.z+d.y*w]
    },.057,cord.getLength(),true).name = 'Loop of cotton webbing'
  }
}

// The cross sections run from below a fold, around the stitched edge and
// across the top. Weld the poles as fans to avoid collapsed triangles.
function bundle(p,name,m,path,profile,shape) {
  const n = path.length, k = profile.length-1, colors = []
  const obj = sheet(p,m,n,k,(u,v,i,j)=>{
    const [r,h,tint=1] = profile[j]
    const [x,z] = path[i%n], a = u*tau
    const [px,py,pz,shade=1] = shape(r*x,h,r*z,r,a)
    const c = tint*shade
    colors.push(c,c,c)
    return [px,py,pz,px+.25,-pz+.22+.18*py]
  },1,1,true)
  obj.name = name
  const g = obj.geometry
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const index = [], last = k*(n+1)
  for (let j=0; j<k; j++) for (let i=0; i<n; i++) {
    const a = j*(n+1)+i, b = a+n+1
    if (j===0) index.push(b,0,b+1)
    else if (j===k-1) index.push(a,a+1,last)
    else index.push(a,a+1,b,b,a+1,b+1)
  }
  g.setIndex(index)
  const normal = g.attributes.normal, avg = new T.Vector3(), temp = new T.Vector3()
  for (const start of [0,last]) {
    avg.set(0,0,0)
    for (let i=0; i<n; i++) avg.add(temp.fromBufferAttribute(normal,start+i))
    avg.normalize()
    for (let i=0; i<=n; i++) normal.setXYZ(start+i,avg.x,avg.y,avg.z)
  }
  return obj
}

function laundry(p) {
  const folds = [[.85,-.063],[.96,-.047],[1,-.025],[.975,-.012,.78],
    [.993,-.004],[1,.012],[.98,.024],[.93,.033],[.83,.039],[.62,.046],[.32,.049],[0,.049]]
  // Compress the hidden load into one volume, flaring from the foot up to
  // the two exposed folds. Leave room for the pinch in the west panel.
  const lower = [[0,-.455],[.82,-.455],[.91,-.432],[.98,-.31],[.96,-.235],
    [.88,-.214],[.95,-.187],[.87,-.104],[.83,-.08],...folds]
  const upper = [[0,-.063],...folds]
  for (const top of [false,true]) {
    const fabric = mat(top?'terry':'denim',{color:top?0xd9d7cf:0x505969,vertexColors:true})
    const path = top ? outline(.217,.18,.07,9) : outline(.221,.189,.066,8)
    const towel = bundle(p,top?'Doubled bath towel':'Blue-grey folded laundry',fabric,path,top?upper:lower,
      (x,y,z,r,a)=>{
        const curl = .011*sin(39*x+13*z)+.016*cos(23*x-9*z)+.006*sin(61*x+20*z)
        const slack = Math.min(1,(y+.455)*4)
        const wrinkle = slack*r*(.008*sin(7*a+12*y)+.006*sin(5*a-34*y))
        return [x+sin(a)*wrinkle,y+slack*(curl*(top?.68:1)-.11*z)+wrinkle,
          z+cos(a)*wrinkle,1-.11*r*(1+sin(6*a+29*y))]
      })
    towel.position.set(top?.004:-.002,top?.561:.457,top?-.01:.008)
  }
}

function wrapped(p) {
  const g = group(p,'Zip cover over folded bedding',.006,.656,-.023,-.092)
  g.rotation.x = .147
  g.rotation.z = -.045
  const path = outline(.235,.196,.046,12)
  // Two nearly black welts bracket the shiny, gathered side gusset.
  const profile = [[0,-.049],[.59,-.049],[.86,-.046],[.95,-.039],[.982,-.031,.6],
    [1,-.027,.13],[1,-.021,.14],[.984,-.019,.62],[.979,-.006,1.2],
    [.995,.007,.95],[.989,.014,.42],[1,.016,.12],[1,.024,.13],
    [.987,.026,.7],[.971,.032,1.28],[.93,.036],[.85,.04],
    [.76,.042],[.62,.045],[.46,.046],[.29,.047],[.145,.047],[0,.047]]
  bundle(g,'Creased vinyl and charcoal zipper tapes',clearCover(),path,profile,(x,y,z,r,a)=>{
    const ripple = sin(11*a+48*y)+.55*sin(19*a-76*y)+.5*sin(7*a+53*r)
    const pinch = r**3*(.0028*ripple+.0035*sin(5*a+2))
    const crown = .006*cos(14*x-8*z)+.003*sin(35*x+11*z)+.002*sin(53*z-9*x)
    const shade = 1+.15*r*sin(8*a+11*r)+.23*r**3*ripple
    return [x+sin(a)*pinch,y+crown+pinch,z+cos(a)*pinch,shade]
  })
  const trim = mat('vinyl',{color:0x36363a,roughness:.43})
  for (const z of [-.105,.041]) {
    pipe(g,trim,[[.225,0,z-.04],[.243,.012,z-.03],[.25,.02,z+.004],
      [.242,.011,z+.032],[.225,0,z+.041]],.004,10,6).name = 'Binding loop'
  }
}

export function basket(parent) {
  const p = group(parent,'Storage · striped laundry basket',6.102,levels.ef,-.431)
  // The floor packet and the rim are both visible through the aisle.
  p.scale.set(.74,1.14,.84)
  hamper(p)
  laundry(p)
  wrapped(p)
  block(p,-.0035,.367,.0035,.566,.734,.485)
  return p
}
