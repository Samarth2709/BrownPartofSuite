import * as T from 'three'
import { group, mat, pipe, rod } from '../kit.js'
import { sheet, tau } from '../common/forms.js'

const { cos, sin, exp, min, max, hypot } = Math
const bell = t => exp(-t*t)

// Garment measurements in mm. Z is measured from the 1.50 m line in D.
// Start underneath, climb the fridge side, then turn over the two soft welts.
const section = [
  [55,0],[25,0],[15,2],[10,8],[9,23],[10,43],[13,59],[16,67],
  [18,70,1.10],[20,69.55,.60],[22,71.5,1.04],[25,72],[32,71],[40,69],
  [48,67],[57,64],[65,61],[73,56],[81,51],[88,45],[94,38],[99,29],
  [101,24],[100,22,.64],[102,20,1.1],[102,16],[100,10],[95,4],[85,0],[73,0]
]

// The stitched bottom faces the wall. At the rug end the gathered fabric
// flares back out past the drawstring and rolls inside the dark mouth.
const sections = [
  [171,.04],[169,.48],[167,.84],[168,.95],[172,.98],[175,.95,.7],[180,1],
  ...Array.from({length:33},(_,j) => [190+14*j,1]),
  [649,.95],[661,.89],[670,.79],[674,.76,.70],[678,.78],[685,.83],
  [690,.87],[692,.86],[692,.81,.65],[689,.75,.40],[684,.57,.25],[680,.05,.18]
]

function sack(g) {
  const nylon = mat('cotton',{color:0x3f795f,roughness:.71,vertexColors:true})
  const n = section.length, colors = []
  let length = 0
  const arc = [...section,section[0]].map(([z,h],i) => {
    if (i) length += hypot(z-section[i-1][0],h-section[i-1][1])
    return length*.001
  })
  let seam = 0
  const skin = sheet(g,nylon,n,sections.length-1,(u,v,i,j) => {
    const [z,h,welt=1] = section[i%n], [x,r,tint=1] = sections[j]
    const t = (x-167)/525, a = tau*arc[i]/arc[n], s = (z-9)/93
    if (!i && j) seam += .001*hypot(x-sections[j-1][0],43*(r-sections[j-1][1]))
    if (j===0 || j===sections.length-1) {
      colors.push(tint,tint,tint)
      return [x*.001,.033-.0015*cos(tau*u),.057-.0015*sin(tau*u),arc[i],seam+.002*u*(1-u)]
    }
    const end = bell((x-689)/53), wall = bell((x-171)/62)
    // Tension lines fan down from each raised corner. The intervening
    // panel buckles toward the fridge, leaving a few longer diagonal ridges.
    const left = x-188-76*s, right = 677-x-89*s
    const creases = 8*bell(left/18)-10*bell((left-23)/15)
      +10*bell(right/20)-15*bell((right+23)/18)
      -9*bell((x-346+68*s)/17)+6*bell((x-375+62*s)/24)
      -8*bell((x-465-60*s)/21)+5*bell((x-493-57*s)/19)
    const slack = 2.9*sin(4*a+16*t)+1.9*cos(6*a-24*t)+1.2*sin(9*a+35*t)
    const gather = end*(5*sin(7*a+t*13)+3*cos(4*a-t*21))
    const fold = (creases+slack)*min(1,h/35)+gather
    const lift = 1+.19*(end+wall)*(1-s)-.09*bell((x-410)/95)
    const px = x+r*((end*12-wall*8)*(.55-s)+end*3*cos(4*a)+2*sin(3*a+14*t))
    const py = 33*(1-r)+r*max(0,h*lift+(h-33)*fold/38)
    const pz = 57+3.2*sin(7*t)+r*(z-55)*(1+fold/56)
    const shade = tint*welt*(1+.016*fold)*(.78+.22*min(1,h/14))
    colors.push(shade,shade,shade)
    return [px*.001,py*.001,pz*.001,arc[i],seam]
  },1,1,true)
  skin.name = 'Gathered bottle-green nylon'
  const geo = skin.geometry, indices = Array.from(geo.index.array)
  const last = (n+1)*(sections.length-1)
  for (let i=1;i<n-1;i++) indices.push(0,i+1,i,last,last+i,last+i+1)
  geo.setIndex(indices)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))

  // Two short webbing tabs sewn into the back seam, following its wrinkles.
  const tape = mat('cotton',{color:0x1e302b,side:T.DoubleSide})
  const {position,normal} = geo.attributes
  for (const row of [15,32]) {
    sheet(g,tape,9,2,(v,u,j,i) => {
      const k = (row+i)*(n+1)+4+j
      const p = new T.Vector3().fromBufferAttribute(position,k)
      const dir = new T.Vector3().fromBufferAttribute(normal,k)
      p.addScaledVector(dir,-.00025+.0026*sin(Math.PI*v))
      return [...p,u*.028,arc[j+4]]
    }).name = 'Folded webbing'
  }
  const draw = mat('cotton',{color:0x20372c})
  pipe(g,draw,[
    [.674,.034,.092],[.683,.029,.104],[.696,.022,.106],[.705,.011,.096],
    [.708,.003,.060],[.703,.0018,.054],[.6985,.004,.061],[.695,.012,.092],
    [.684,.022,.105],[.674,.024,.092]
  ],.0018,38,5).name = 'Cinch loop'
  rod(g,'rubber',.684,.018,.105,.682,.032,.104,.005,.0054,10).name = 'Cord lock'
}

// One continuous, flattened cord. Stations trace the crossings seen as the
// camera tips down past 2:48. X, Z, extra lift in mm and roll in radians.
const strand = [
  [604,213],[644,203],[652,182],[625,162],[582,146,6,.35],
  [569,132,2,.48],[588,118],[617,115],[643,126],[630,141],
  [590,147],[525,158],[454,171],[409,178,3,.22],[380,173,8,.5],
  [376,161,9,.9],[388,157,9,1.1],[397,167,2,.6],[391,179],[357,187],[308,187],
  [245,181],[210,164],[212,141],[251,125],[286,122],
  [326,125],[381,136,1,.3],[422,142,3,.9],[443,137,6,1.4],
  [437,116,18,1.1],[406,102,30,.38],[365,112,24,.2],[325,125,7,.4],
  [319,137,3,.66],[347,149],[393,152],[452,154,5,.85],[506,143,2,1.15],
  [541,129,1,.8],[532,117],[505,118],[475,131],[455,153],[453,171,6,.4],
  [469,190],[517,207],[568,214]
]

function tangle(g) {
  const path = new T.CatmullRomCurve3(strand.map(([x,z]) => new T.Vector3(x,0,z)),true)
  const steps = strand.length*3, colors = [], samples = []
  let length = 0
  const cord = mat('cotton',{color:0xd65258,roughness:.67,vertexColors:true})
  for (let j=0;j<=steps;j++) {
    const k = Math.floor(j/3), t = (j%3)/3, f = t*t*(3-2*t)
    const [,,h=0,a=0] = strand[k%strand.length], [,,hh=0,b=0] = strand[(k+1)%strand.length]
    const roll = a+(b-a)*f, c = cos(roll), s = sin(roll)
    const v = j%steps/steps, p = path.getPoint(v), d = path.getTangent(v)
    // Keep the rounded edge on the floor as the tape twists onto its side.
    p.y = hypot(4.6*s,2.15*c)+h+(hh-h)*f
    if (j) length += samples[j-1].p.distanceTo(p)
    samples.push({p,d,c,s,length})
  }
  const loop = sheet(g,cord,8,steps,(u,v,i,j) => {
    const {p,d,c,s,length} = samples[j]
    const across = 4.6*sin(tau*u), rise = 2.15*cos(tau*u)
    const offset = across*c-rise*s
    const dye = .5+.5*cos(tau*u)
    colors.push(.77+.37*dye,.53+.93*dye,.57+.87*dye)
    return [(p.x-d.z*offset)*.001,(p.y+rise*c+across*s)*.001,
      (p.z+d.x*offset)*.001,u*.022,length*.001]
  },1,1,true)
  loop.name = 'Coiled coral drawcord'
  loop.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
}

export function cinch(parent,id) {
  if (id !== 'D') return
  const g = group(parent,'Cinch sack and loose cord · D',.069,0,1.5)
  // The flat back tucks against the cabinet. Keep the cord lock at the
  // original front seam and spread the slack nylon toward the metal.
  const folded=group(g,'Flattened nylon',0,0,-.041)
  folded.scale.z=1.39
  sack(folded)
  tangle(g)
  return g
}
