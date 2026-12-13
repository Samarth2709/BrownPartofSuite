import * as T from 'three'
import { block, box, group, mat, pipe, rod } from '../kit.js'
import { pi, seeded, sheet, tau } from '../common/forms.js'

const { abs, sin, cos, exp } = Math
const prints = new Map()

// A tile of crossing yarns for the gloss stock, a single impression for the
// kraft sheet. Keep the paper normal and roughness maps in physical units.
function print(plaid) {
  if (prints.has(plaid)) return prints.get(plaid)
  const n = 256, data = new Uint8Array(n*n*4), rand = seeded(314)
  const stripe = i => {
    const d = abs(i - 128)
    if (d < 3) return 0xdaa361
    if (d < 18 || d > 112 && d < 117) return 0x44212a
    if (d < 32 || d > 65 && d < 72) return 0x78222b
    if (d > 42 && d < 46) return 0xd16043
    return 0xb52a2e
  }
  for (let j=0; j<n; j++) for (let i=0; i<n; i++) {
    const x = i/n-.5, y = j/n-.52
    let dye = 0xc1986b
    if (plaid) dye = stripe((i+j)%4 < 2 ? i : j)
    else if (abs(x+.08*y) < .299 && abs(y) < .124) {
      const wave = y+.027*sin(16*x)-.035*x
      dye = wave > .026 ? 0xbd3028 : wave < -.013 ? 0xa21f21 : 0xdb5940
      if (abs(wave+.01) < .007 && abs(x) < .224) dye = 0xedaa79
    }
    const k = (j*n+i)*4, speck = (rand()-.5)*13
    data[k] = (dye>>16)+speck
    data[k+1] = ((dye>>8)&255)+speck
    data[k+2] = (dye&255)+speck
    data[k+3] = 255
  }
  const map = new T.DataTexture(data,n,n)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.repeat.set(plaid ? 11 : 1/.342, plaid ? 11 : 1/.356)
  map.needsUpdate = true
  const m = mat('paper',{map,color:0xffffff,roughness:plaid ? .53 : .88,vertexColors:plaid,
    userData:{bakeColor:plaid ? 0x9f2d2d : 0xbf9064}})
  prints.set(plaid,m)
  return m
}

// Width runs along local X, the side facing the door is +Z. The same
// perimeter is evaluated for each panel so the sharply folded corners meet.
function stock(g, plaid) {
  const h = plaid ? .519 : .356, w = plaid ? .316 : .342, d = plaid ? .176 : .174
  const kraft = mat('cardboard',{color:0xc1986b})
  const lining = mat('paper',{color:plaid ? 0x63262a : 0xb48a63})
  const rim = mat('paper',{color:plaid ? 0xae3831 : 0xd4ae7f})
  // Height and relief at the pressed lower fold.
  const rows = [[0,0],[.025,.002],[.126,.001],[.165,-.003],[.181,-.005],
    [.202,.002],[.33,.001],[.526,0],[.715,0],[.86,0],[.93,0],[.973,0],[1,0]]
  if (plaid) rows.splice(9,0,[.782,0],[.789,0])
  function point(a,b,j,inset=0) {
    const [t,fold] = rows[j], shoulder = t*t, spread = sin(t*pi)
    const mid = 1-a*a, pleat = 1-abs(b)
    const toe = exp(-((a-.04)**2)*51)*(1-t)**9
    const halfW = w/2-(plaid ? .006 : .011)*(1-t)**2
    const halfD = plaid ? .083-.035*shoulder : .069+.022*t+.006*spread
    // The gift bag is pressed nearly shut at its waist. The open kraft
    // bag has a deep re-entrant crease at either end of the mouth.
    const tuck = pleat*(plaid ? .031 : .023)*t*(.88+.12*a)
    const crinkle = .0035*sin(9*a+7*t+2*b)+.002*cos(17*a-13*t)+.002*sin(16*t+4*b)
    const bow = plaid ? -.026*shoulder : .004*spread-.006*shoulder
    const width = halfW-tuck-inset+.003*spread*sin(9*b+5*t)
    const depth = halfD+fold+mid*(bow+crinkle*(spread+.8*t))-.009*toe-inset
    const x = a*width + .002*t*sin(5*t+b)
    const z = b*depth + (plaid ? .039 : -.011)*t + .004*spread*a
    const tilt = plaid ? (.019*(1+b)*a-.009*mid) : .016*a-.005*b
    const lip = .004*sin(7*a+2*b)+.003*sin(13*a-b)+.003*cos(9*b+5*a)
    const y = h*t + (tilt+lip)*shoulder + .004*spread*sin(5*a-4*b+9*t)
      + (plaid ? 0 : .019*toe*Math.max(0,4*b-3)) + inset*(1-t)**4
    return [x,y,z]
  }
  const top = rows.length-1
  for (let face=0; face<4; face++) {
    const side = face%2, sign = face<2 ? 1 : -1
    const n = side ? 8 : 14, span = side ? d : w
    const edge = (u,j,inset=0) => {
      const along = sign*(2*u-1)
      return side ? point(sign,-along,j,inset) : point(along,sign,j,inset)
    }
    const outside = plaid || face===0 ? print(plaid) : kraft
    const panel = sheet(g,outside,n,top,(u,v,i,j)=>[...edge(u,j),u*span,h*rows[j][0]])
    if (plaid) {
      const tint = []
      for (const [t] of rows) for (let i=0; i<=n; i++) {
        if (t<.785) tint.push(.38,.36,.52)
        else tint.push(1,1,1)
      }
      panel.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
    }
    // Reverse winding, preserving the same diagonal across nonplanar quads.
    const inside = sheet(g,lining,n,top,(u,v,i,j)=>{
      const inset = j>=top-2 ? .002 : .00095
      return [...edge(u,j,inset),u*span,h*rows[j][0]]
    }).geometry
    const index = inside.index.array
    for (let i=0; i<index.length; i+=3) {
      const a = index[i]
      index[i] = index[i+1]
      index[i+1] = a
    }
    inside.computeVertexNormals()
    sheet(g,rim,n,2,(u,v)=>{
      const p = edge(u,top,.002*v)
      if (v===.5) p[1]+=.00026
      return [...p,u*span,.003*v]
    })
  }
  sheet(g,lining,14,8,(u,v)=>point(2*u-1,1-2*v,0,.00095),w,d)
  return (a,b,j,inset)=>point(a,b,top-j,inset)
}

function paperHandles(g,edge) {
  const cord = mat('cardboard',{color:0xd7b587})
  const tape = mat('paper',{color:0xbd966c})
  for (const b of [-1,1]) {
    const end = a => edge(a*2/7,b,1,.005)
    const [x,y,z] = end(-1), [r,s,q] = end(1)
    const lift = b===1 ? .087 : .097
    pipe(g,cord,[[x,y,z],[x-.001,y+.024,z-.004*b],[x+.006,y+.064,z-.006*b],
      [-.014,y+lift+.004,z-.006*b],[.017,s+lift-.006,q-.003*b],
      [r-.009,s+.061,q-.004*b],[r,s+.023,q-.004*b],[r,s,q]],.00265,22,6)
    for (const a of [-1,1]) {
      sheet(g,tape,2,2,(u,v,i,j)=>{
        const center = 2*a/7, dir = Math.sign(.5-u)*b
        const inset = j ? .002 : .00095
        const p = edge(center,b,3-j,inset)
        const q = edge(center+dir/7,b,3-j,inset)
        return [p[0]+(q[0]-p[0])*.5,p[1]+(q[1]-p[1])*.5,
          p[2]+(q[2]-p[2])*.5-b*(i===1 ? .0004+.0035*v : .0002)]
      },.024,.041)
    }
  }
}

// Swept flat ribbon. The changing normal exposes both the thin cut edge
// and the satin face as the two handles collapse under their own weight.
function ribbons(g,edge) {
  const green = mat('cotton',{color:0x66ab59,roughness:.43})
  const eye = mat('paper',{color:0x531a1a})
  for (const b of [1,-1]) {
    const anchor = a => {
      const [x,y,z] = edge(a*3/7,b,1)
      rod(g,eye,x,y,z-.003*b,x,y,z+.001*b,.0065,.0065,9)
      return new T.Vector3(x,y,z)
    }
    const left = anchor(-1), right = anchor(1)
    const path = new T.CatmullRomCurve3([
      left, left.clone().add(new T.Vector3(.004,-.011,.016*b)),
      left.clone().add(new T.Vector3(.012,-.064,.027*b)),
      new T.Vector3(-.024,.365,b===1 ? .105 : -.04),
      new T.Vector3(.013,.364,b===1 ? .096 : -.034),
      right.clone().add(new T.Vector3(-.024,-.077,.029*b)),
      right.clone().add(new T.Vector3(-.007,-.016,.018*b)), right
    ])
    const len = path.getLength()
    sheet(g,green,6,40,(u,v)=>{
      const t = path.getTangentAt(v)
      const across = new T.Vector3(t.y,-t.x,0).normalize().applyAxisAngle(t,.68*sin(9*v+b)*sin(pi*v))
      const normal = across.clone().cross(t)
      const p = path.getPointAt(v).addScaledVector(across,.0075*sin(tau*u))
        .addScaledVector(normal,.00125*cos(tau*u))
      return [...p,.029*u,len*v]
    },1,1,true)
  }
}

function contents(g) {
  // A folded purchase supports the crinkled blue wrapping just below the lip.
  box(g,mat('denim',{color:0x32425f}),0,.121975,-.008,.238,.24205,.098,.012,2)
  const blue = mat('vinyl',{color:0xffffff,roughness:.4,vertexColors:true})
  const colors = []
  const pack = sheet(g,blue,16,11,(u,v)=>{
    const a = u*tau, x = 2*v-1
    const end = 1-.98*x**6
    const crease = .009*sin(3*a+13*v)+.005*sin(5*a-22*v)
    const y = Math.max(.243,.29+.011*x+(.045+crease)*end*cos(a))
    const z = (.059+.55*crease)*end*sin(a)-.005
    const color = v>.49 && v<.66 ? 0xe9edf4 : v>.86 ? 0x3269b9 : 0x467edc
    colors.push(...new T.Color(color))
    return [.025+.116*x+.11*z,y,z,.32*u,.232*v]
  },1,1,true)
  pack.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
}

export function bags(parent,id) {
  if (id!=='D') return
  const pair = group(parent,'Shopping bags · D')
  const paper = group(pair,'Open kraft bag',2.516,.015,1.342,-pi/2+.083)
  paperHandles(paper,stock(paper,false))
  contents(paper)
  block(paper,0,.167,-.006,.322,.334,.153)

  const gift = group(pair,'Tartan gift bag',2.757,0,1.189,-pi/2+.138)
  ribbons(gift,stock(gift,true))
  block(gift,0,.232,.011,.302,.464,.149)
}
