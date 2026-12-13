import * as T from 'three'
import { box, group, mat, mesh } from '../../kit.js'
import { seeded } from '../../common/forms.js'

// Plate coordinates run right and down, 800 x 1000. The two contours of
// the whorl and the thin edge of the opening are functions of height.
function curve(points) {
  return new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    .getPoints(12 * points.length)
}

function outline(points) {
  const path = curve(points)
  const values = new Float32Array(1002)
  let j = 1
  for (let i = 0; i < values.length; i++) {
    while (j < path.length - 1 && i > path[j].x) j++
    const a = path[j-1], b = path[j]
    values[i] = a.y + (b.y-a.y)*T.MathUtils.clamp((i-a.x)/(b.x-a.x), 0, 1)
  }
  return values
}

// Each stripe has its own centreline and changing brush radius. Lay down
// the pigment on a dry sheet first, then let it bleed into the paper.
function bands() {
  const strokes = [
    [[380,581,4],[403,530,7],[413,471,3],[409,397,1],[404,372,0]],
    [[388,570,3],[438,473,9],[454,414,7],[447,304,0]],
    [[390,580,2],[445,519,6],[478,458,9],[512,404,18],[507,339,6],[501,302,0]],
    [[403,575,1],[447,549,6],[511,533,10],[553,498,15],[574,464,10],[625,423,19],[659,426,14],[713,470,28]],
    [[448,553,0],[517,508,5],[542,478,0]],
    [[482,588,0],[541,587,4],[612,562,7],[665,571,17],[733,606,41]],
    [[411,600,1],[468,632,7],[516,640,8],[581,617,13],[618,630,17],[653,664,15],[715,678,46]],
    [[548,632,0],[595,641,6],[630,668,1]],
    [[390,608,1],[410,653,5],[451,695,11],[522,722,10],[567,749,20],[591,793,18],[642,818,48]],
    [[362,627,2],[361,689,10],[393,736,8],[453,789,14],[467,825,18],[456,867,22],[502,921,41]],
    [[330,636,1],[308,676,6],[302,720,8],[335,767,12],[353,815,13],[347,852,19],[386,920,49]],
    [[355,859,8],[388,884,13],[420,880,1]],
    [[286,618,1],[258,648,8],[243,692,7],[216,731,13],[242,789,18],[246,840,28],[288,894,38]],
    [[242,814,8],[203,778,26],[181,773,18],[142,800,36]],
    [[242,595,0],[202,606,11],[171,637,13],[128,662,21],[107,713,34],[117,758,41]],
    [[145,652,7],[164,613,3],[183,603,1]],
    [[270,570,0],[230,579,5],[199,569,9],[151,567,11],[108,588,27],[75,630,45]]
  ]
  const ink = new Float32Array(800*1000)
  for (const stroke of strokes) {
    const path = curve(stroke)
    for (let i = 1; i < path.length; i++) {
      const a = path[i-1], b = path[i]
      const dx = b.x-a.x, dy = b.y-a.y, length2 = dx*dx + dy*dy
      const reach = 1.6*Math.max(a.z,b.z)+1
      const left = Math.max(0,Math.floor(Math.min(a.x,b.x)-reach)), right = Math.min(800,Math.max(a.x,b.x)+reach)
      const top = Math.max(0,Math.floor(Math.min(a.y,b.y)-reach)), bottom = Math.min(1000,Math.max(a.y,b.y)+reach)
      for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
        const u = x-a.x, v = y-a.y
        const t = T.MathUtils.clamp((u*dx+v*dy)/length2,0,1)
        const d = Math.sqrt((u-t*dx)**2+(v-t*dy)**2) / (.5+a.z+(b.z-a.z)*t)
        const k = x+800*y
        ink[k] = Math.max(ink[k],1.6-d)
      }
    }
  }
  return ink
}

const sat = x => Math.min(1,Math.max(0,x))
const bell = x => 1/(1+x*x)

function illustration() {
  const left = outline([[105,262],[127,252],[251,212],[368,196],[436,201],[456,205],
    [466,185],[498,141],[547,103],[612,87],[676,99],[745,141],[816,200],
    [856,250],[884,301],[899,355],[902,377],[903,402]])
  const right = outline([[105,262],[112,299],[141,381],[202,493],[271,581],[364,664],
    [453,707],[544,721],[637,704],[728,656],[797,598],[850,541],[882,488],
    [899,439],[902,420],[903,402]])
  const lip = outline([[105,262],[164,277],[248,317],[368,374],[457,397],[527,396],[564,384],[585,356]])
  const hood = outline([[87,606],[123,513],[202,456],[276,436],[350,441],[400,461]])
  const curl = outline([[87,622],[124,593],[151,567],[203,555],[268,551],[309,556],[362,585],[378,588]])
  const ink = bands()
  const random = seeded(20646)
  const grain = Float32Array.from({length:65536}, () => 2*random()-1)
  function wash(x,y) {
    const i = Math.floor(x), j = Math.floor(y)
    let u = x-i, v = y-j
    u *= u*(3-2*u)
    v *= v*(3-2*v)
    const l = i&255, r = (i+1)&255, a = (j&255)*256, b = ((j+1)&255)*256
    return (1-v)*(grain[a+l]*(1-u)+grain[a+r]*u)+v*(grain[b+l]*(1-u)+grain[b+r]*u)
  }
  const size = 1024, data = new Uint8ClampedArray(size*size*4)
  let r, g, b
  function glaze(red,green,blue,weight) {
    const t = sat(weight)
    r += (red-r)*t
    g += (green-g)*t
    b += (blue-b)*t
  }
  for (let j = 0; j < size; j++) {
    const y = (j+.5)*1000/size, v = Math.floor(y)
    const l = left[v]+(y-v)*(left[v+1]-left[v]), h = right[v]+(y-v)*(right[v+1]-right[v])
    const ls = 1/Math.hypot(1,left[v+1]-left[v]), hs = 1/Math.hypot(1,right[v+1]-right[v])
    for (let i = 0; i < size; i++) {
      const x = (i+.5)*800/size, u = Math.round(x)
      const fleck = random()-.5, fine = wash(x/3,y/3), cloud = wash(x/31,y/31)
      const edge = Math.min((x-l)*ls,(h-x)*hs) + .42*fine
      let tooth = 5*fleck + 1.4*cloud + fine
      r = 248; g = 246; b = 242
      if (y >= 105 && y <= 903 && edge > -2) {
        const bloom = wash(x/12,y/10), pool = .5*cloud+.35*bloom+.15*fine
        const radius = Math.sqrt((x-379)**2+(y-583)**2)
        const growth = wash(radius*.51+pool, (x-y)/94)
        const seam = x-lip[v] + .56*fine
        const saddle = y-hood[u] + .85*fine
        const fold = y-curl[u]+2*pool
        const throat = Math.max(seam,fold)+7*sat(1-Math.abs(seam-fold)/28)**2
        const warm = sat((y-415)/460 + (441-x)/390)
        tooth += 6*fleck + 4*fine + 4*growth + 4*pool

        // Thin celadon enamel inside the flared opening and the reflected
        // chestnut of the previous turn, with a small patch of exposed nacre.
        if (throat < 0) {
          glaze(216,217,167,.91)
          glaze(120,117,77,.32*sat((x-224)/161)+.4*bell(saddle/57)+.06*pool)
          glaze(255,253,237, .64*bell((edge-18)/17)+.22*bell((seam+8)/11))
          glaze(146,155,124, .16*bell((edge-40)/4))
          if (saddle > -2 || y > 456) {
            glaze(84,54,55,Math.max(saddle+2,y-456)*.42)
            glaze(47,27,36,.64*bell(throat/29)+.6*bell(saddle/7))
            glaze(188,120,94,.19*bell((saddle-43)/35)+.09*pool)
            const pearl = 1-((x-359)/38)**2-((y-541)/30)**2+.24*pool+.13*fine
            glaze(155,144,130,.48+pearl*3)
            glaze(231,224,215,pearl*1.25+.16*growth+.1*bloom)
          }
          glaze(71,47,41,(.28+.5*sat((y-375)/120))*bell(throat/5)+.5*bell(edge/3))
        } else {
          // Milky body wash, rosy reflected rim, then successive iron-oxide
          // glazes. Irregular capillary edges leave a thin line of dried ink.
          glaze(247,236,230,.85)
          glaze(255,252,247,.64*bell((radius-158)/109))
          glaze(161,81,60,.34*bell(edge/38)+.18*bell(radius/69)+.09*pool)
          glaze(121,59,52,.17*bell(throat/13)+.28*warm*bell(edge/63))
          glaze(255,248,222,.38*bell((seam-6)/4)*sat((580-y)/155))
          const dx = 4.4*bloom+1.6*fine+1.3*growth, dy = 4*wash(x/11+37,y/9)+2*fine
          const wet = ink[Math.round(x+dx)+800*Math.round(y+dy)] + .15*pool+.085*fine
          const tide = bell((wet-.67)*10)
          const load = sat(.58*wet+.24*tide+.27*sat((wet-.48)*4))
          const shade = sat(.72*warm + .25*pool + .3*bell(edge/41))
          const fade = .34+.66*sat((y-378)/197+Math.max(0,x-474)/185)
          glaze(203,106,75,.3*sat(wet*2)*fade+.42*bell(radius/32))
          glaze(224-147*shade,129-94*shade,85-46*shade,
            load*fade*sat(.42+(y-305)/410+.23*warm+.24*pool))
          glaze(82,31,32,(.24+.62*warm)*tide*sat(.51+bloom+.5*fine)*fade)
          glaze(243,167,94,sat(2*pool+.5*fleck-.3)*load*.7)
          glaze(70,26,35,(.11+.49*warm)*bell(edge/10)+.31*load*warm*fade)
          glaze(84,44,40,(.72+.2*growth)*bell(edge/2.8))
          tooth += load*(19*pool+15*fleck+10*fine+7*growth)
        }
        glaze(248,246,242,.32-.6*edge)
      }
      const k = 4*((size-1-j)*size+i)
      data[k] = r+tooth
      data[k+1] = g+tooth
      data[k+2] = b+tooth
      data[k+3] = 255
    }
  }
  const map = new T.DataTexture(new Uint8Array(data.buffer),size,size)
  map.name = 'Nautilus · iron oxide and celadon washes'
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// [Inset from outside, projection from wall] in mm, with linear tint for
// burnished high points and the reddish bole showing through at the fillets.
const section = [
  [2,0],[.5,1],[0,3],[0,48],[.5,50],[2,52],[3,55],[3,58],
  [4,60],[6,61,1.2],[8,60.5],[10,58],[11,55,.72],[12,53,.56],
  [14,52,.8],[18,52],[25,53.5],[37,58],[41,58.7],[43,59,.73],
  [44,62],[45.5,64,1.18],[48,65,1.32],[51,64.5],[53,63],
  [54,61,.82],[54.5,58,.58],[55.5,57,.62],[57,57.5],[59,59,1.14],
  [61,59],[63,57],[64,54],[65,49,.7],[67,45,.76],[70,41,.9],
  [74,38],[80,35],[90,32],[101,30],[107,29.6],[110,29.8],
  [112,31,.77],[113,33.2],[115,34,1.22],[117,33],[118,31,.63],
  [119,30,.64],[120,30.5],[121.5,32.5,1.2],[123.5,33],[125,32],
  [126,30],[126,20,.68],[124,19],[117,19],[117,2],[115,0],[2,0]
]

function giltFrame() {
  const pos = [], uv = [], color = [], normals = [], indices = []
  // Sweep the same profile around all four mitres. Unroll the brass
  // texture over the hollows, retaining a fine V joint at the ends.
  for (const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    const width = dx ? 412.5 : 490, height = dx ? 490 : 412.5
    let arc = 0
    for (let j = 0; j < section.length; j++) {
      const [s,d,tone=1] = section[j]
      const [a,b] = section[j-1] ?? section.at(-2)
      const [c,e] = section[j+1] ?? section[1]
      const before = Math.hypot(s-a,d-b), after = Math.hypot(c-s,e-d)
      const slope = (d-b)/before+(e-d)/after, rise = (s-a)/before+(c-s)/after
      const length = Math.hypot(slope,rise)
      const end = width-s, depth = height-s
      arc += before
      for (const u of [-end,-end+1,-end*.43,end*.25,end-1,end]) {
        const joint = Math.abs(u) === end && d > 20
        const t = tone*(joint ? .51 : 1+.036*Math.sin(.025*u+dx+dy+s*.063))
        const n = pos.length/3
        pos.push((dx*u+dy*depth)/1000,(dy*u-dx*depth)/1000,(d-(joint ? .24 : 0))/1000)
        normals.push(dy*slope/length,-dx*slope/length,rise/length)
        color.push(t,t*(.92+.08*t),t*(.81+.19*t))
        uv.push(u/1000,arc/1000)
        if (j && u !== -end) indices.push(n-7,n-6,n-1,n-1,n-6,n)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  return g
}

let print
export function nautilus(p) {
  const g = group(p,'Nautilus study in a gilded frame',3.5925,1.44,0)
  const gold = mat('brass',{name:'Burnished gold leaf',color:0xe3b761,
    metalness:.66,roughness:.37,vertexColors:true})
  mesh(g,gold,giltFrame()).name = 'Mitred gilt rails with cove and raised beads'
  box(g,'cardboard',0,0,.00925,.589,.744,.0185).name = 'Recessed backing board'
  // The room reflects Z. Facing the desk wall, positive local X is left.
  const plate = new T.PlaneGeometry(.589,.744)
  const uv = plate.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i,1-uv.getX(i))
  print ??= mat(0xffffff,{name:'Glazed natural history plate',roughness:.24,
    map:illustration(),userData:{bakeColor:0xe6dcd6}})
  mesh(g,print,plate,0,0,.019).name = 'Chambered nautilus on ivory paper'
  return g
}
