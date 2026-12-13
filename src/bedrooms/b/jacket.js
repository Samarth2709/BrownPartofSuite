import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, ShapeUtils, Vector2, Vector3 } from 'three'
import { ball, box, group, mat, mesh, pipe, rod } from '../../kit.js'
import { sheet, tau } from '../../common/forms.js'
import { cloth } from './finishes.js'

const { sin, cos, hypot } = Math

// The hooks stay on the end panel when a garment moves. Author all the
// sections in room space, then put each pivot in the middle of the fabric.
function hang(p, name, x, y, z, build) {
  const g = group(p, name, x, y, z)
  build(g)
  for (const part of g.children) part.position.sub(g.position)
}

function hook(p, x, y) {
  const g = group(p, 'Satin nickel coat hook', x, y, .960)
  box(g, 'steel', 0, -.012, .002, .021, .049, .004, .0018, 2)
  pipe(g, 'steel', [[0,-.026,.002],[0,-.034,.025],[0,-.030,.052],[0,0,.059]], .0045, 9, 8)
  ball(g, 'steel', 0, 0, .059, .006, .007, .006, 8)
}

// Closed transverse patterns run clockwise in XZ. Y is the extra length
// of each fold at the hem. Use the same cut all the way up to the shoulder.
function pattern(points) {
  const curve = new CatmullRomCurve3(points.map(a => new Vector3(...a)), true)
  return u => curve.getPoint(u)
}

function closeCut(p, name, fabric, row, flip, uv = row.map(([x,,z]) => [x,z])) {
  const g = new BufferGeometry()
  const outline = uv.map(([u,v]) => new Vector2(u,v))
  const faces = ShapeUtils.triangulateShape(outline, [])
  if (flip) for (const f of faces) f.reverse()
  g.setIndex(faces.flat())
  g.setAttribute('position', new Float32BufferAttribute(row.flat(), 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv.flat(), 2))
  g.computeVertexNormals()
  mesh(p, fabric, g).name = name
}

// Section rows are [height, centre X, centre Z, X radius, Z radius].
// Roll the cut edge under and extend a short way up inside the garment.
function drape(p, name, fabric, n, sections, cut, turn = .003) {
  const rows = sections.map(([y,x,z,w,d], j) => Array.from({length:n}, (_,i) => {
    const {x:a, y:b, z:c} = cut(i/n, j/(sections.length-1))
    return [x+w*a, y+b, z+d*c]
  }))
  const [base] = rows
  const uv = [0]
  for (let i=0; i<n; i++) {
    const [x,,z] = base[i], [a,,b] = base[(i+1)%n]
    uv.push(uv[i]+hypot(x-a,z-b))
  }
  const hem = [[1,8],[1,0],[.55,-.54],[.14,-.37]].map(([inset,lift]) =>
    base.map(([x,y,z],i) => {
      const [a,,b] = base[(i+n-1)%n], [c,,d] = base[(i+1)%n]
      const k = turn*inset/hypot(c-a,d-b)
      return [x+k*(d-b),y+lift*turn,z-k*(c-a)]
    }))
  const rings = [...hem, ...rows]
  const height = [0]
  for (let j=1; j<rings.length; j++) {
    const [a,b,c] = rings[j-1][0], [x,y,z] = rings[j][0]
    height.push(height[j-1]+hypot(x-a,y-b,z-c))
  }
  sheet(p, fabric, n, rings.length-1, (_,__,i,j) =>
    [...rings[j][i%n],uv[i],height[j]], 1,1,true).name = name
  closeCut(p, 'Recessed lining', cloth(0x191a20), hem[0], false)
  closeCut(p, 'Gathered top', fabric, rows.at(-1), true)
  return rows
}

function seam(p, fabric, rows, i, radius = .0013) {
  pipe(p, fabric, rows.map(row => row[i]), radius, rows.length*2, 5).name = 'Raised panel seam'
}

function button(p, row, i, r) {
  const [x,y,z] = row[i]
  const tangent = new Vector3(...row[i+1]).sub(new Vector3(...row[i-1]))
  const {x:a,z:b} = new Vector3(-tangent.z,0,tangent.x).normalize()
  rod(p,'blackMetal',x-.001*a,y,z-.001*b,x+.003*a,y,z+.003*b,r,r*.88,12).name = 'Button'
}

// A strip that arches over the nape, then curls back under itself.
function collar(p, fabric, x, y, z, spread) {
  const curl = [[-.033,-.012],[-.029,0],[.001,.006],[.032,.006],
    [.051,.003],[.056,0],[.054,-.005],[.039,-.007],[.003,-.008],[-.033,-.012]]
  function point(u,[depth,roll]) {
    const a = (u*1.44-.22)*Math.PI
    const tip = Math.max(0,-sin(a))
    const w = spread+roll+.043*tip*tip+.005*sin(4*a)
    return [x+w*cos(a), y+(.079+roll)*sin(a)-.065*tip*tip-.011*cos(a),
      z+depth+(.028+.078*tip)*cos(a)**2-.009*sin(3*a)]
  }
  sheet(p, fabric, 26, curl.length-1, (u,v,i,j) => point(u,curl[j]),
    .44,.19).name = 'Turned collar with swept points'
  const edge = curl.slice(0,-1)
  for (const u of [0,1]) closeCut(p,'Bound collar point',fabric,
    edge.map(pair => point(u,pair)),u===1,edge.map(([d,r]) => [r,d]))
}

function sleeve(u,v) {
  const a = tau*u+.16*sin(4*v)
  const r = 1+.075*cos(3*a+v*2)+.034*sin(5*a-v*6)+.024*cos(8*a+v*3)
  return new Vector3(r*sin(a),(.012*sin(a)-.006*cos(a)+.003*cos(3*a))*(1-v),r*cos(a))
}

function coat(p) {
  const wool = cloth(0x25272d,'knit'), trim = cloth(0x303138,'knit')
  // Deep pleats at the front. The short, flatter return lies against the
  // maple, with a longer free fold between the sleeve and the button band.
  const folds = pattern([
    [-.86,.012,-.86],[-.98,.006,-.24],[-.82,.017,.27],[-.91,.030,.65],
    [-.60,.023,.78],[-.27,.009,.41],[-.12,.004,.73],[.10,-.004,.78],
    [.27,-.010,.49],[.58,-.012,.69],[.78,-.019,.58],[.85,-.022,.36],
    [.61,-.014,.04],[.90,.004,-.36],[.99,.002,-.91],[.69,.002,-.96],
    [.32,.009,-.80],[-.01,.016,-.95],[-.35,.023,-.73],[-.60,.019,-.95]
  ])
  const body = drape(p, 'Black wool overcoat · gathered skirts', wool, 60, [
    [.729,.682,1.102,.133,.144],[.739,.682,1.102,.134,.145],
    [.770,.681,1.102,.132,.143],[.844,.679,1.100,.130,.142],
    [.932,.677,1.098,.128,.139],[1.023,.676,1.098,.124,.138],
    [1.112,.680,1.096,.120,.136],[1.206,.684,1.098,.120,.135],
    [1.272,.686,1.096,.116,.134],[1.328,.687,1.093,.117,.131],
    [1.389,.686,1.091,.119,.129],[1.454,.687,1.087,.118,.123],
    [1.504,.690,1.079,.118,.115],[1.544,.691,1.070,.116,.106],
    [1.577,.695,1.063,.107,.094],[1.612,.700,1.054,.091,.085],
    [1.648,.708,1.044,.072,.075],[1.683,.715,1.035,.059,.060],
    [1.728,.719,1.023,.049,.052],[1.762,.720,1.018,.035,.036],
    [1.788,.721,1.015,.019,.021]
  ], (u,v) => {
    const q = folds(u), a = tau*u
    q.y *= (1-v)**2
    q.x += .038*sin(2*a+5*v)*sin(Math.PI*v)
    q.z += (.036*sin(4*a-6*v)+.019*sin(8*a+12*v))*sin(Math.PI*v)
    return q
  }, .004)
  seam(p, trim, body, 11, .0018)
  seam(p, wool, body, 31)
  for (const j of [4,6,8,10,12]) button(p,body[j],13,.009)
  const arm = drape(p, 'Relaxed sleeve and open cuff', wool, 28, [
    [.946,.791,1.054,.031,.048],[.951,.791,1.054,.032,.049],
    [.967,.790,1.054,.032,.048],[1.002,.789,1.056,.033,.050],
    [1.084,.785,1.060,.036,.055],[1.161,.783,1.064,.037,.057],
    [1.230,.782,1.068,.037,.059],[1.256,.782,1.069,.039,.060],
    [1.276,.781,1.067,.037,.057],[1.294,.780,1.069,.040,.060],
    [1.339,.779,1.072,.041,.063],[1.410,.779,1.071,.042,.066],
    [1.479,.776,1.067,.045,.065],[1.524,.772,1.063,.046,.060],
    [1.561,.764,1.058,.042,.053],[1.591,.755,1.053,.038,.046],
    [1.620,.740,1.048,.028,.037],[1.640,.725,1.046,.016,.024]
  ], sleeve)
  seam(p, trim, arm, 4)
  pipe(p,trim,[...arm[2],arm[2][0]],.001,30,5).name = 'Cuff topstitching'
  drape(p, 'Tucked far sleeve', wool, 18, [
    [.983,.575,1.045,.039,.044],[.992,.575,1.045,.040,.045],
    [1.103,.578,1.046,.045,.056],[1.235,.582,1.051,.047,.057],
    [1.289,.583,1.052,.044,.054],[1.347,.584,1.052,.047,.057],
    [1.463,.591,1.049,.049,.064],[1.548,.610,1.046,.050,.060],
    [1.596,.634,1.043,.048,.049],[1.636,.668,1.040,.029,.033]
  ], sleeve)
  collar(p, wool, .718,1.721,1.009,.061)
}

// The shorter grey layer peeks out behind the black sleeve in profile.
// Its fabric is gathered near the hook and billows out at the elbow.
function grey(p) {
  const shell = cloth(0x66656a,'canvas')
  const edge = cloth(0x4e4f54)
  const body = drape(p, 'Grey shell with snap front', shell, 32, [
    [.775,.406,1.128,.102,.122],[.784,.406,1.128,.103,.123],
    [.867,.404,1.125,.102,.121],[.930,.401,1.121,.101,.124],
    [1.025,.394,1.118,.099,.125],[1.112,.390,1.114,.098,.128],
    [1.169,.390,1.114,.099,.126],[1.225,.389,1.110,.097,.125],
    [1.271,.390,1.109,.096,.123],[1.332,.397,1.096,.089,.120],
    [1.412,.412,1.078,.082,.103],[1.477,.417,1.064,.080,.088],
    [1.518,.417,1.052,.071,.076],[1.545,.418,1.046,.070,.070],
    [1.560,.419,1.045,.076,.075],[1.578,.419,1.043,.072,.074],
    [1.639,.414,1.038,.076,.071],[1.717,.410,1.029,.068,.062],
    [1.765,.414,1.022,.056,.051],[1.792,.415,1.018,.028,.030]
  ], (u,v) => {
    const a = tau*u+.33*sin(4*v-.4)
    const r = .954+.078*sin(3*a+v*5)-.067*sin(5*a-2*v)+.053*cos(7*a+v*5)
    return new Vector3(r*sin(a), .013*sin(2*a+.2)*(1-v)+.006*sin(4*a-v*10), r*cos(a))
  })
  seam(p,edge,body,2,.0017)
  for (const j of [1,3,6,9,12]) button(p,body[j],3,.0065)
  const arm = drape(p, 'Bunched grey sleeve', shell, 18, [
    [.900,.477,1.166,.032,.048],[.907,.477,1.166,.033,.048],
    [.930,.476,1.162,.035,.051],[.945,.479,1.160,.031,.048],
    [.962,.479,1.156,.037,.050],[1.085,.479,1.135,.041,.051],
    [1.230,.481,1.090,.041,.061],[1.360,.483,1.080,.038,.056],
    [1.445,.475,1.076,.043,.050],[1.510,.468,1.068,.046,.054],
    [1.547,.463,1.058,.043,.054],[1.572,.464,1.056,.049,.054],
    [1.627,.462,1.047,.046,.049],[1.704,.450,1.039,.033,.036],
    [1.735,.430,1.030,.021,.025]
  ], sleeve)
  seam(p,edge,arm,4)
  collar(p, shell, .414,1.723,1.010,.059)
}

function bundle(p) {
  const nylon = mat('cotton', {color:0x17171e,roughness:.68})
  const tape = cloth(0x262429,'canvas')
  // Two gathered halves share the little webbing loop above them.
  pipe(p, tape, [[.449,.605,1.054],[.502,.649,1.015],[.535,.663,1.018],
    [.574,.636,1.041],[.591,.604,1.064]], .007, 13, 6).name = 'Hanging loop'
  for (const side of [-1,1]) {
    const x = .525+.068*side, z = 1.069-.018*side
    const sections = [
      [.455,x+.009*side,z,.050,.060],[.467,x+.011*side,z,.063,.074],
      [.484,x+.013*side,z,.068,.076],[.511,x+.011*side,z,.076,.076],
      [.548,x+.012*side,z,.079,.078],[.582,x+.008*side,z,.073,.076],
      [.610,x+.004*side,z-.007,.068,.065],[.623,x,z-.015,.062,.061],
      [.645,x-.014*side,z-.021,.039,.040],[.655,x-.033*side,z-.030,.021,.022]
    ]
    const folds = drape(p,'Pleated black nylon',nylon,22,sections,(u,v) => {
      const a = tau*u+.23*sin(v*4+side)
      const r = .93+.138*sin(6*a+side)+.075*cos(4*a+v*5)+.049*sin(3*a+12*v)
      return new Vector3(r*sin(a),(.017*sin(3*a)+.011*cos(5*a)+side*.008)*(1-v),r*cos(a))
    }, .002)
    seam(p,tape,folds,4,.0025)
    seam(p,tape,folds,9,.0019)
  }
  // Twisted free end, folded back clear of the floor laundry.
  const strap = [[.598,.510,1.099],[.607,.488,1.095],[.611,.460,1.085],
    [.615,.423,1.074],[.617,.398,1.075],[.620,.381,1.082]]
  function ribbon(u,v,i,j) {
    const [x,y,z] = strap[strap.length-1-j], a = 1.82-.57*v
    const w = .009*sin(tau*u), d = .0016*cos(tau*u)
    return [x+w*cos(a)-d*sin(a),y,z+w*sin(a)+d*cos(a)]
  }
  sheet(p,tape,8,strap.length-1,ribbon,.045,.135,true).name = 'Trailing webbing'
  closeCut(p,'Webbing end',tape,Array.from({length:8},(_,i)=>ribbon(i/8,0,i,0)),false)
}

export function jacket(p) {
  const g = group(p, 'Hanging clothes on wardrobe end')
  hook(g,.721,1.777)
  hook(g,.415,1.782)
  hook(g,.535,.661)
  hang(g,'Black wool overcoat',.690,1.26,1.092,coat)
  hang(g,'Folded grey jacket',.423,1.30,1.090,grey)
  hang(g,'Small hanging bundle',.526,.547,1.069,bundle)
  return g
}
