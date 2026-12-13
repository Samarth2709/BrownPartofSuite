import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { seeded, sheet, tau } from '../common/forms.js'

const { cos, sin, min, max, exp, hypot } = Math
const bell = t => exp(-t*t)

// Both long piles use the same cut yarn. Lay down small, curving bundles of
// strands on a seamless 42 cm square. Density controls both the shadow in
// the hollows and the normals of the raised ends. Linear data throughout.
let yarn
function spunYarn() {
  const n = 512, rand = seeded(20641), field = new Float32Array(n*n)
  const at = (x,y) => (x & (n-1)) + (y & (n-1))*n
  for (let lock=0; lock<12600; lock++) {
    const x = rand()*n, y = rand()*n, a = tau*x/n, b = tau*y/n
    const angle = 1.4*sin(5*a+3*b) + 1.2*cos(3*a-6*b) + .65*sin(a-12*b) + 1.7*(rand()-.5)
    const dx = cos(angle), dy = sin(angle), bend = 6*(rand()-.5)
    for (let k=0; k<4; k++) {
      const len = 6 + Math.floor(rand()*16), curl = 4*(rand()-.5)
      const offset = (k-1.5)*1.36 + rand(), gain = .55 + rand()
      for (let i=0; i<len; i++) {
        const t = i/len, s = offset + t*(curl + 4*(1-t)*bend)
        const u = x + i*dx - s*dy, v = y + i*dy + s*dx
        const ix = Math.floor(u), iy = Math.floor(v), f = u-ix, g = v-iy
        const w = gain*(.32 + .71*t)
        field[at(ix,iy)] += w*(1-f)*(1-g)
        field[at(ix+1,iy)] += w*f*(1-g)
        field[at(ix,iy+1)] += w*(1-f)*g
        field[at(ix+1,iy+1)] += w*f*g
      }
    }
  }
  const dye = new Uint8Array(4*n*n), relief = new Uint8Array(dye.length)
  let sum = 0
  for (let i=0; i<field.length; i++) {
    const value = 51 + Math.round(204*field[i]/(field[i]+1.25))
    dye[4*i] = dye[4*i+1] = dye[4*i+2] = value
    dye[4*i+3] = 255
    sum += value
  }
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const i = 4*at(x,y)
    const dx = (dye[4*at(x-1,y)] - dye[4*at(x+1,y)])*.0048
    const dy = (dye[4*at(x,y-1)] - dye[4*at(x,y+1)])*.0048
    const s = 127 / Math.sqrt(1+dx*dx+dy*dy)
    relief[i] = 128+s*dx
    relief[i+1] = 128+s*dy
    relief[i+2] = 128+s
    relief[i+3] = 255
  }
  function tile(data) {
    const texture = new T.DataTexture(data,n,n)
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.repeat.setScalar(1/.42)
    texture.minFilter = T.LinearMipmapLinearFilter
    texture.magFilter = T.LinearFilter
    texture.generateMipmaps = true
    texture.anisotropy = 8
    texture.needsUpdate = true
    return texture
  }
  return { map:tile(dye), normalMap:tile(relief), mean:sum/(255*n*n) }
}

function shag(color,navy) {
  const base = mat('terry',{color,vertexColors:true})
  if (!base.map) return base
  // Keep the cloth roughness and bake colour. Clone before replacing the
  // maps so the material cache never has to serialize two pixel buffers.
  // The nearly black, open pile traps grazing light. Keep the
  // fibres diffuse instead of reflecting a continuous glossy surface.
  const finish = navy ? new T.MeshPhysicalMaterial({
    vertexColors:true,roughness:1,roughnessMap:base.roughnessMap,
    ior:1.17, userData:{bakeColor:color}
  }) : base.clone()
  finish.normalScale.copy(base.normalScale)
  const {map, normalMap, mean} = yarn ??= spunYarn()
  finish.map = map
  finish.normalMap = normalMap
  finish.color.set(color).multiplyScalar(1/mean)
  return finish
}

// The cut ends lean across the binding. Neighbouring tufts share their
// roots along the actual top edge so the silhouette follows its ripples.
function ends(p, rim, finish, rand, pitch, silver) {
  const pos = [], uv = [], colors = [], index = []
  function vertex(x,y,z,u,v,value) {
    pos.push(x,y,z)
    uv.push(u,v)
    colors.push(value,value,value)
    return pos.length/3-1
  }
  for (let i=0; i<rim.length; i++) {
    const a = rim[i], b = rim[(i+1)%rim.length]
    const len = hypot(b.x-a.x,b.z-a.z), count = Math.ceil(len/pitch)
    const dx = (b.x-a.x)/len, dz = (b.z-a.z)/len
    let prev
    for (let j=0; j<=count; j++) {
      const t = j===0 || j===count ? j/count : (j+.48*(rand()-.5))/count
      const x = a.x+t*(b.x-a.x), y = a.y+t*(b.y-a.y), z = a.z+t*(b.z-a.z)
      const u = a.u+t*(b.u-a.u), v = a.v+t*(b.v-a.v)
      const value = a.value+t*(b.value-a.value)
      const root = vertex(x,y,z,u,v,value)
      if (j) {
        // Only the uncompressed locks overhang the bound edge. Fade
        // back to the short nap underneath the bedpost and the bear.
        const free = min(1,max(0,(y-.007)*205)), along = a.s+t*len
        const curl = (.0024+free*.005)*sin(187*along) + .007*(rand()-.5)
        // The woven strap on D's floor bag bends the pile back over the hem.
        const strap = silver && dz < .2 && dx < 0 ?
          bell((x+p.position.x-2.138)/.024)*bell((z+p.position.z-1.78)/.04) : 0
        // Clusters lean past the edge of the thick navy rug. Thin the
        // fringe where the dresser leaves little room above the floor.
        const fringe = silver ? 0 : free*(.008+.006*cos(103*along)+.003*sin(421*along))
        const reach = min(!silver && dx<-.3 ? .023 : .036,
          (.004 + (.006 + free*(.013+.004*sin(143*along))+fringe)*rand())*(1-.75*strap))
        const ox = dz*reach+dx*curl, oz = -dx*reach+dz*curl
        const tip = vertex(x+ox,max(.0006,y+(.0026-.0106*rand())*reach/.022),z+oz,
          u+ox,v-oz,value*(.76+.57*rand()))
        index.push(prev,root,tip)
      }
      prev = root
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  mesh(p,finish,geo).name = 'Loose yarn over the binding'
}

// The stitched channel, round cord, rolled side and floor contact.
// Offsets are measured outwards from the last full row of pile.
const edge = [
  [0,1,1], [.0032,.60,.62], [.0058,.67,.93], [.009,.69,1],
  [.012,.46,.91], [.012,.16,.77], [.010,0,.61]
]

function carpet(parent, name, bounds, nx, nz, color, kind) {
  const [x0,x1,z0,z1] = bounds
  const p = group(parent,name,x0,0,z0)
  const w = x1-x0, d = z1-z0, desk = kind==='desk', navy = kind==='navy'
  const rand = seeded(desk ? 113 : navy ? 131 : 311)
  const finish = desk ? mat('rug',{color,vertexColors:true,roughness:1}) : shag(color,navy)
  const rows = Array.from({length:nz+1},()=>[]), shades = []
  // Concentrate samples at the selvedge and let the four corners turn
  // around a 24 mm radius. All lateral slack is inside the measured outline.
  function axis(i,n,size) {
    if (i===0) return .012
    if (i===n) return size-.012
    return .024+(size-.048)*(i-1)/(n-2)
  }
  const top = sheet(p,finish,nx,nz,(u,v,i,j)=>{
    const k = nz-j, sx = i===0 ? -1 : i===nx ? 1 : 0, sz = k===0 ? -1 : k===nz ? 1 : 0
    const corner = sx && sz, f = corner ? Math.SQRT1_2 : 1
    let x = axis(i,nx,w), z = axis(k,nz,d)
    const wave = sin(17*x+10*z)+.47*cos(42*z-27*x)+.21*sin(59*x+63*z)
    const slack = .012*(1-f) + (desk ? .0005 : navy ? .0031 : .00165)*max(0,.55+wave)
    x -= sx*slack
    z -= sz*slack
    const dist = min(x,w-x,z,d-z)
    const roll = bell((dist-.012)/.047)
    const sweep = sin(9*x+4*z+1.4*sin(8*z-2*x))
    const patch = cos(15*z-6*x+1.7*sin(9*x+z))
    const grain = rand()-.5
    let y, value
    if (desk) {
      // The caster sweep and the desk and wardrobe glides all sit at 9 mm.
      y = sx || sz ? .009 - .0007*(1+.28*wave) : .009
      value = 1+.045*sweep+.06*patch+.08*grain
    } else {
      const nap = .45*sweep+.3*patch+.18*wave+.48*grain
      const underBear = navy ? 0 : bell((x+x0-1.50)/.19)*bell(z/.080)
      y = min(.015, .01445+.00115*nap) - roll*(.0019+.00045*wave) - .003*underBear
      // The rug tucks under the front leg of C's footboard.
      if(navy){
        const swept=.55*cos(21*x-7*z+1.22*sin(17*z))+.21*sin(43*x+32*z)+.24*wave
        const pile=.0065+.003*swept+.002*nap+.006*grain
        y+=pile*(.78+.22*roll)
        const r=hypot(x+x0-2.464,z+z0-.98)
        const u=max(0,min(1,(r-.1)/.043))
        y=.0026+(y-.0026)*u*u*(3-2*u)
      }
      // Nap swept by the feet in front of the chest catches the window.
      const scuff=navy ? .78*bell((x-.87-.1*sin(14*z))/.22)*bell((z-.38)/.32) : 0
      value = max(.218,1+(navy ? 1.14 : .22)*nap-.077*roll+scuff)
    }
    const a = x+.013*patch+.004*wave, b = -z+.016*sweep
    rows[k][i] = {x,y,z,u:a,v:b,value,dx:sx*f,dz:sz*f}
    shades.push(value,value,value)
    return [x,y,z,a,b]
  })
  top.name = desk ? 'Mottled low pile' : 'Brushed shag'
  top.geometry.setAttribute('color',new T.Float32BufferAttribute(shades,3))

  const rim = []
  for (let i=0; i<nx; i++) rim.push(rows[0][i])
  for (let k=0; k<nz; k++) rim.push(rows[k][nx])
  for (let i=nx; i>0; i--) rim.push(rows[nz][i])
  for (let k=nz; k>0; k--) rim.push(rows[k][0])
  let length = 0
  for (let i=0; i<rim.length; i++) {
    const a = rim[i], b = rim[(i+1)%rim.length]
    a.s = length
    length += hypot(a.x-b.x,a.z-b.z)
  }
  const band = mat('cotton',{color,roughness:1,vertexColors:true})
  const yarnColors = []
  const hem = sheet(p,band,rim.length,edge.length-1,(u,v,i,j)=>{
    const {x,y,z,dx,dz,s} = rim[i%rim.length], [out,h,tint] = edge[j]
    yarnColors.push(tint,tint,tint)
    return [x+out*dx,y*h,z+out*dz,i===rim.length ? length : s,j*.004]
  },1,1,true)
  hem.geometry.setAttribute('color',new T.Float32BufferAttribute(yarnColors,3))
  hem.name = 'Overcast binding and stitch channel'
  if (!desk) ends(p,rim,finish,rand,navy ? .00123 : .00132,!navy)
}

export function runners(parent,id) {
  if (id==='D') {
    carpet(parent,'Silver wool runner · D',[.848,2.604,1.117,1.792],54,23,0xb6bfc4,'silver')
  } else if (id==='C') {
    carpet(parent,'Navy shag · C',[.657,2.53,.893,2.126],81,57,0x04112c,'navy')
    carpet(parent,'Desk carpet · C',[2.756,4.482,.27,2.33],22,28,0x959fae,'desk')
  }
}
