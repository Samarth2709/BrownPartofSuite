import * as T from 'three'
import {ball, group, mat, mesh} from '../kit.js'
import {seeded, sheet, tau, turn} from '../common/forms.js'

const {abs, atan2, cos, floor, max, min, sin, sqrt} = Math
const sides = 60, mapWidth = .29

// The cut end of a single wound strip. Evaluate the fluting by distance
// along the spiral so its spacing stays the same all the way to the core.
let kraft
function coiledBoard() {
  if (kraft) return kraft
  const n = 512, random = seeded(3917)
  const field = Float32Array.from({length:4096}, () => random() * 2 - 1)
  function noise(x,y) {
    const i = floor(x), j = floor(y), u = x-i, v = y-j
    const a = i & 63, b = (i+1) & 63, l = (j & 63)*64, h = ((j+1) & 63)*64
    return (1-v)*((1-u)*field[l+a]+u*field[l+b]) + v*((1-u)*field[h+a]+u*field[h+b])
  }
  const color = new Uint8ClampedArray(n*n*4).fill(255)
  const relief = new Float32Array(n*n), normal = new Uint8Array(n*n*4).fill(255)
  const step = 1000*mapWidth/n, pitch = 3.65 // millimetres
  for (let j=0; j<n; j++) for (let i=0; i<n; i++) {
    const k = j*n+i, x = (i+.5-n/2)*step, y = (j+.5-n/2)*step
    const r = sqrt(x*x+y*y), angle = atan2(y,x)/tau
    const warp = noise(x/39,y/39), fleck = noise(x/2,y/2), grain = random()-.5
    const winding = (r+.94*warp+.28*noise(x/9,y/9)+.11*fleck)/pitch
    const coil = floor(winding-angle)+angle+.5, offset = winding-coil
    const wave = tau*Math.PI*pitch*coil*coil/6.4 + warp
    const liner = max(0, 1-(.5-abs(offset))*4.6)
    const flute = max(0, 1-abs(offset-.396*sin(wave))*4.3)
    const paper = max(liner, flute)

    // Crushed patches interrupt the regular cells. The split edges catch
    // light even where the tops of adjacent flutes have been pressed flat.
    const patch = noise(x/24+9,y/21)+.44*noise(x/6,y/7)+.38*fleck
    const wear = min(1,max(0,patch+.09)) * min(1,max(0,(140-r)/24))
    const split = max(0,grain*4+fleck-1.8)*wear
    const lip = paper*(1-.69*wear)+.49*wear
    const tone = 84*lip+22*grain+12*fleck+9*warp+79*split
    color[k*4] = 89+tone
    color[k*4+1] = 68+.88*tone
    color[k*4+2] = 46+.68*tone
    relief[k] = .91*lip+.16*grain+.18*fleck+.72*split
  }
  for (let k=0; k<n*n; k++) {
    const dx=k%n===0 || k%n===n-1 ? 0 : (relief[k-1]-relief[k+1])/(2*step)
    const dy=k<n || k>=n*n-n ? 0 : (relief[k-n]-relief[k+n])/(2*step)
    const scale=127/sqrt(1+dx*dx+dy*dy)
    normal[k*4]=128+dx*scale
    normal[k*4+1]=128+dy*scale
    normal[k*4+2]=128+scale
  }
  function texture(data, name) {
    const t = new T.DataTexture(new Uint8Array(data.buffer), n, n)
    t.name = name
    t.repeat.setScalar(1/mapWidth)
    t.magFilter = T.LinearFilter
    t.minFilter = T.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = 4
    t.needsUpdate = true
    return t
  }
  const map = texture(color,'Kraft · coiled flutes')
  map.colorSpace = T.SRGBColorSpace
  kraft = mat(0xffffff,{map,normalMap:texture(normal,'Kraft · torn lips'),
    roughness:.96,userData:{bakeColor:0x82684a}})
  return kraft
}

function insert(g) {
  // Dish the used centre slightly below the less worn outside edge.
  const pos = [0,.0465,0], uv = [mapWidth/2,mapWidth/2], index = []
  // A narrow shoulder turns the same grain down over the edge of the disc.
  const rings = [[.021],[.041],[.061],[.081],[.101],[.121],[.137],
    [.1397,.0007],[.1399,.003,.141],[.1399,0,.144,.011]]
  for (const [r,drop=0,t=r,base] of rings) {
    const start = pos.length/3
    for (let i=0; i<sides; i++) {
      const a = tau*i/sides, x = r*sin(a), z = r*cos(a)
      const wear = .00072*sin(83*x+34*z)*sin(59*z) + .00041*cos(98*x-55*z)
      const h = .0465+.0032*(r/.14)**2 + wear - drop
      pos.push(x,base ?? h,z)
      uv.push(mapWidth/2+t*sin(a),mapWidth/2-t*cos(a))
      const v = start+i, w = start+(i+1)%sides
      if (start===1) index.push(0,v,w)
      else index.push(v-sides,v,w, v-sides,w,w-sides)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  mesh(g,coiledBoard(),geo).name = 'Worn corrugated insert'
}

export function petTrack(p,x,z) {
  const g = group(p,'Cat scratcher with ball race',x,0,z,.7)
  const shell = mat('plastic',{color:0x48494c,roughness:.245})
  // The return on the rolled lip retains the ball above the wider trough.
  turn(g,shell,0,0,0,[
    [.001,.002],[.188,.002],[.191,.00025],[.196,.00025],[.199,.002],
    [.201,.006],[.2,.019],[.196,.036],[.192,.046],[.1905,.048],
    [.188,.0485],[.1855,.0475],[.1847,.0455],[.1885,.0405],[.192,.0335],
    [.193,.026],[.191,.017],[.187,.01],[.178,.0055],[.172,.0048],
    [.163,.0048],[.157,.0065],[.15,.0115],[.145,.022],[.144,.032],
    [.147,.041],[.147,.046],[.145,.048],[.142,.0475],[.141,.045],
    [.141,.013],[.14,.011],[.001,.011]
  ],sides).name = 'Rolled graphite rim and recessed race'

  // Pierced molded tab facing the console.
  const tab = [[.006,.002],[.012,.002],[.014,.004],[.014,.014],[.013,.017],
    [.011,.018],[.0065,.018],[.0053,.017],[.005,.015],[.005,.003],[.006,.002]]
  const lug = sheet(g,shell,18,tab.length-1,(u,v,i,j)=>{
    const [r,h] = tab[j], span = r+max(0,r-.0065)*1.54
    return [span*sin(tau*u),h,.208+r*cos(tau*u)]
  },.1,.05,true)
  lug.name = 'Pierced mounting tab'
  lug.rotation.y = -1.39
  insert(g)
  const a = 13*tau/sides
  ball(g,mat('plastic',{color:0xf4ebc7,roughness:.34}),
    .168*sin(a),.0278,.168*cos(a),.023,.023,.023,20).name = 'Ivory ball'
  return g
}
