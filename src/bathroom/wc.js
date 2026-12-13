import * as T from 'three'
import { block, box, group, mat, mesh, rod } from '../kit.js'
import { disc, pi, sheet, tau, turn } from '../common/forms.js'
import { L } from '../layout.js'

const { sin, cos } = Math
const glaze = mat('porcelain', { roughness: .149 })
const resin = mat('plastic', { color: 0xf7f7f3, roughness: .181 })
const chrome = mat('chrome')
const satin = mat('chrome', { color: 0xd0d2d4, roughness: .255, metalness: .87 })
const seal = mat('rubber', { color: 0x383c40 })
const rim = .405
const point = (x,y,z) => new T.Vector3(x,y,z)

// Rings run around the bowl, or around the much smaller section of the seat.
// Average *unit* tangents at each station so long flats don't pull the normals
// away from the little rolled edges. Use the same tangents across the UV cut.
function loft(p, finish, name, rings, caps = [0,rings.length-1]) {
  const n = rings[0].length, end = rings.length-1
  const pos = [], normals = [], tex = [], idx = []
  const direction = (a,b) => new T.Vector3().subVectors(b,a).normalize()
  const tangent = (a,b,c) => direction(a,b).add(direction(b,c))
  let v = 0
  rings.forEach((row,j) => {
    const prev = rings[Math.max(0,j-1)], next = rings[Math.min(end,j+1)]
    for (let k=0; k<n; k++) v += row[k].distanceTo(prev[k])/n
    let u = 0
    for (let i=0; i<=n; i++) {
      const k = i%n, a = row[(k+n-1)%n], b = row[k], c = row[(k+1)%n]
      const normal = tangent(a,b,c).cross(tangent(prev[k],b,next[k])).normalize()
      if (i) u += b.distanceTo(a)
      pos.push(...b.toArray())
      normals.push(...normal.toArray())
      tex.push(u,v)
      if (i<n && j<end) {
        const q = j*(n+1)+i, r = q+n+1
        idx.push(q,q+1,r, r,q+1,r+1)
      }
    }
  })
  for (const j of caps) {
    const center = rings[j].reduce((a,b)=>a.add(b),point(0,0,0)).multiplyScalar(1/n)
    const normal = new T.Vector3()
    const c = pos.length/3, start = j*(n+1)
    for (let i=0; i<n; i++) {
      const a = start+i, b = a+1, k = a*3
      normal.add(point(normals[k],normals[k+1],normals[k+2]))
      if (j) idx.push(c,a,b)
      else idx.push(c,b,a)
    }
    pos.push(...center.toArray())
    normals.push(...normal.normalize().toArray())
    const radius = center.distanceTo(rings[j][0])
    tex.push(tex[start*2+n],tex[start*2+1]+(j?radius:-radius))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setIndex(idx)
  const part = mesh(p,finish,g)
  part.name = name
  return part
}

// Elevation, half width, back, nose, amount of squared shoulder. As the
// pedestal flares out the last half of each oval becomes the flat rear deck.
function outline([y,w,back,nose,deck=0]) {
  const mid = back+(nose-back)*(.5+.132*deck)
  return Array.from({length:56},(_,index) => {
    const i = (index+28)%56 // Keep the UV cut behind the fixture.
    const k = Math.min(i,56-i), a = k*pi/28
    let x = w*sin(a), z = mid+(k<=14?nose-mid:mid-back)*cos(a)
    if (deck && k>=14) {
      const j = k-14, r = .014, width = w-.007
      const angle = pi*.5*T.MathUtils.clamp((j-7)/3,0,1)
      const edge = j<=7 ? w-.007*j/7 : (width-r)*Math.min(1,(14-j)/4)+r*cos(angle)
      const depth = j<=7 ? mid+(back+r-mid)*j/7 : back+r*(1-sin(angle))
      x += deck*(edge-x)
      z += deck*(depth-z)
    }
    return point(i>28?-x:x,y,z)
  })
}

function china(p) {
  // The open floor in 2:02.5 shows a cantilevered bowl. A broad back
  // flange carries the trap to the wall, with a continuous curved underside.
  const waterline = [.254,.102,.294,.553]
  const body = [
    [.087,.047,.020,.349,.22], [.089,.058,.006,.358,.34],
    [.095,.071,.002,.376,.53], [.108,.081,.001,.390,.61],
    [.129,.090,.001,.404,.67], [.155,.096,.001,.430,.62],
    [.178,.103,.001,.473,.54], [.199,.116,.001,.529,.43],
    [.223,.129,.001,.569,.38], [.254,.142,.001,.612,.41],
    [.287,.155,.001,.645,.49], [.316,.165,.001,.668,.57],
    [.333,.170,.002,.679,.73], [.345,.174,.002,.685,.94],
    [.350,.177,.002,.689,1], [.353,.182,.002,.696,1],
    [.358,.185,.002,.701,1], [.365,.186,.002,.704,1],
    [.391,.186,.002,.705,1], [.398,.184,.002,.703,1],
    [.403,.180,.003,.699,1], [rim,.174,.008,.693,1],
    [rim,.150,.254,.677], [.404,.146,.258,.673],
    [.401,.143,.261,.670], [.396,.142,.262,.669],
    [.370,.142,.262,.669], [.367,.143,.261,.670],
    [.363,.148,.256,.675], [.356,.149,.255,.676],
    [.334,.145,.260,.664], [.311,.137,.267,.642],
    [.288,.126,.275,.610], [.268,.113,.285,.577],
    waterline, [.233,.084,.306,.510], [.220,.067,.314,.466],
    [.215,.051,.316,.423], [.212,.041,.311,.393],
    [.206,.035,.303,.375], [.193,.031,.292,.355],
    [.167,.029,.277,.335], [.142,.027,.269,.323],
    [.138,.023,.273,.319]
  ]
  const ceramic = loft(p,glaze,'Vitreous china · integral trap and wash rim',body.map(outline))
  // The flat deck is tangent to both fillets, even at the much longer back.
  const {position,normal} = ceramic.geometry.attributes
  for (let i=0; i<position.count; i++) {
    if (Math.abs(position.getY(i)-rim)<1e-6) normal.setXYZ(i,0,1,0)
  }
  const caulk = mat(0xdddcd3,{roughness:.64})
  box(p,caulk,0,.401,.005,.310,.011,.010,.002,1)
  box(p,caulk,0,.242,.002,.186,.273,.005,.002,1)
  for(const x of [-.092,.092]){
    rod(p,caulk,x,.123,.002,x,.32,.002,.004,.006,12)
    rod(p,resin,x,.272,.038,x,.272,.048,.012,.009,14)
  }

  // Wet glaze remains visible through a clear meniscus, with the edge
  // turning up less than a millimetre where it meets the china.
  const water = mat(0xa8c2c2,{transparent:true,opacity:.19,depthWrite:false,roughness:.065})
  const pool = loft(p,water,'Standing water',[
    [.2548,.103,.293,.555], [.254,.100,.296,.551], [.254,.023,.373,.474]
  ].map(outline), [2])
  pool.userData.noBake = true
}

// Open-front seat at 2:01.75 and 2:02.5. Each pair is one outer and one
// inner rail in plan. The rails turn towards one another at the blunt ends.
function seat(p) {
  const rail = [
    [0,.192,0,.302], [.044,.192,.023,.303], [.077,.193,.044,.308],
    [.091,.196,.056,.314], [.101,.201,.066,.320],
    [.113,.212,.075,.329], [.134,.242,.089,.351],
    [.153,.279,.101,.379], [.170,.324,.109,.411],
    [.181,.366,.113,.445], [.187,.410,.114,.479],
    [.189,.454,.112,.512], [.187,.495,.108,.541],
    [.181,.538,.101,.569], [.171,.577,.091,.593],
    [.157,.613,.079,.613], [.141,.643,.066,.629],
    [.122,.668,.056,.639], [.104,.685,.051,.645],
    [.087,.696,.049,.651], [.074,.700,.048,.656,.96],
    [.063,.699,.048,.661,.91], [.055,.695,.048,.666,.8],
    [.050,.690,.048,.671,.59], [.047,.684,.047,.676,.31]
  ]
  // Lower edge, softly crowned top and the eased return inside the opening.
  const section = [
    [.78,-.012],[.93,-.011],[.99,-.009],[1,-.006],[.99,.001],
    [.95,.006],[.83,.010],[.62,.012],[.25,.013],[-.25,.011],
    [-.69,.006],[-.91,.001],[-.99,-.003],[-1,-.008],[-.95,-.011],[-.84,-.012]
  ]
  const pivot = group(p,'Hinged ring',0,.421,.178)
  const half = sign => rail.map(([a,b,c,d,scale=1]) => section.map(([u,h]) =>
    point(sign*((a+c)+(a-c)*u)/2, .426+h*scale, ((b+d)+(b-d)*u)/2).sub(pivot.position)))
  loft(pivot,resin,'Moulded open-front seat',half(-1).reverse().concat(half(1).slice(1)))
  const pad = mat('rubber',{color:0xd8d6ca,roughness:.61})
  for (const sign of [-1,1]) {
    const x = .070*sign
    // Two bosses with individual pivot bushes and a little daylight under
    // the ring. Each resilient bumper spans the gap to the ceramic rim.
    disc(p,pad,x,rim,.178,.016,.002,12)
    disc(p,resin,x,.407,.178,.015,.015,12,.013)
    rod(p,satin,x-.022,.421,.178,x+.022,.421,.178,.006,.006,12)
    rod(pivot,resin,x-.019,0,0,x+.019,0,0,.010,.010,12)
    box(pivot,resin,x,.001,.015,.032,.014,.029,.004,1)
    for (const [dx,dz,angle] of [[.151,.355,-.22],[.132,.599,.52]]) {
      box(pivot,pad,sign*dx,-.0115,dz-pivot.position.z,.015,.010,.041,.0035,1).rotation.y = -sign*angle
    }
  }
}

function flushometer(p) {
  const z = .083, inlet = .281
  const valve = group(p,'Sensor flushometer',0,rim,z)
  // Spud cover, vacuum breaker tube, coupling and cast valve body.
  disc(valve,seal,0,0,0,.0395,.002,20)
  turn(valve,chrome,0,0,0,[
    [.039,.0015],[.039,.005],[.037,.009],[.031,.014],[.026,.015],
    [.026,.022],[.024,.024],[.021,.024],[.020,.025],[.020,.193],
    [.021,.194],[.025,.194],[.027,.197],[.027,.210],[.026,.212],[.023,.213],
    [.023,.223],[.033,.227],[.035,.232],[.035,.263],
    [.041,.280],[.042,.296],[.041,.300],[.039,.302]
  ],20)
  disc(valve,satin,0,.211,0,.026,.012,8)
  disc(valve,satin,0,.300,0,.041,.006,20)

  // The stop on the right faces forward. A stepped escutcheon seats on the
  // tile, with the supply turning left at the replaceable cap.
  const stop = group(valve,'Wall inlet and control stop',.112,inlet,-z)
  stop.rotation.x = pi/2
  turn(stop,chrome,0,0,0,[
    [.036,0],[.036,.004],[.034,.007],[.027,.011],[.020,.012],
    [.020,.054],[.026,.056],[.029,.060],[.030,.081],
    [.028,.094],[.023,.102],[.027,.105],[.028,.108],[.028,.120],
    [.026,.123],[.023,.124]
  ],16)
  disc(stop,satin,0,.123,0,.023,.002,16)
  rod(valve,chrome,.033,inlet,0,.100,inlet,0,.019,.019,16)
  rod(valve,satin,.047,inlet,0,.060,inlet,0,.026,.026,8)
  rod(valve,chrome,.077,inlet,0,.090,inlet,0,.022,.025,14)

  // Black window, shallow metal override and the small pale registration
  // mark visible in the doorway. The high-touch surface is less polished.
  const shell = mat('black',{color:0x25282c,roughness:.34})
  turn(valve,shell,0,0,0,[
    [.040,.305],[.046,.307],[.049,.311],[.050,.317],[.050,.369],
    [.049,.376],[.045,.381],[.039,.385],[.033,.386],[.026,.386]
  ],24)
  const lens = mat('smoke',{color:0x171c21,roughness:.14,metalness:.05})
  sheet(valve,lens,12,1,(u,v)=>{
    const a=(u-.5)*1.7
    return [.0503*sin(a),.322+v*.042,.0503*cos(a)]
  },.085,.042)
  box(valve,0x838687,0,.355,.0505,.013,.002,.001)
  disc(valve,satin,0,.385,0,.029,.003,24,.028)
  disc(valve,seal,0,.388,.008,.010,.001,16)
  disc(valve,chrome,0,.389,.008,.0085,.002,16,.0075)
}

export function buildWC(parent) {
  const {x0,x1,y,z0} = L.baths.wc
  const wc = group(parent,'WC · flushometer and bowl',(x0+x1)/2,y,z0)
  china(wc)
  seat(wc)
  flushometer(wc)
  // Step in the collision footprint at the nose to leave the sides clear.
  block(wc,0,.22,.287,.378,.44,.574)
  block(wc,0,.22,.607,.348,.44,.066)
  block(wc,0,.22,.660,.288,.44,.040)
  block(wc,0,.22,.6925,.224,.44,.025)
  return wc
}
