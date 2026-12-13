import { Float32BufferAttribute } from 'three'
import { group } from '../../kit.js'
import { sheet } from '../../common/forms.js'
import { cloth } from './finishes.js'

const { abs, cos, exp, sin } = Math
const nx = 42, nz = 64
const bell = t => exp(-t*t)
const mix = (a, b, t) => a + (b-a)*t
const bias = t => t*(1.28-.28*t*t)

// A dart of slack cloth. The valley broadens and turns as it leaves the seam.
function crease(s, distance, start, drift, width, length) {
  const t = distance/length
  const r = (s-start-drift*t*(1-.21*t))/(width*(1+.36*t))
  return (1.7*r*r-1)*bell(r)*bell(t)
}

// u runs up the bed to the headboard. v starts at the open end of the case.
function section(u, v) {
  const foot = 1+u, aisle = 1+v
  const bunch = bell((v+.34)/.38)*bell(foot/.32)
  const gather = bell((u+.19)/.36)*bell(aisle/.32)
  const mouth = bell(((u+.39)/.52)**2)*bell(aisle/.21)
  const pleats =
    .011*crease(v,foot, .36, .23,.052,.61) +
    .007*crease(v,foot, .11, .07,.042,.19) +
    .012*crease(v,foot,-.12, .23,.047,.34) +
    .009*crease(v,foot,-.24, .17,.042,.22) +
    .009*crease(v,foot,-.40, .20,.055,.25) +
    .013*crease(v,foot,-.66,-.09,.078,.34)
  const creases = pleats +
    .014*crease(u,aisle,-.72,.32,.077,.38) +
    .018*crease(u,aisle,-.39,.18,.068,.46) +
    .010*crease(u,aisle,-.26,.09,.045,.37) +
    .010*crease(u,aisle, .13,-.22,.065,.35) +
    .006*crease(u,aisle, .68,.14,.070,.28) +
    .006*crease(v,1-u,  -.54,.24,.055,.40) +
    .005*crease(v,1-u,   .32,-.09,.060,.32) +
    .006*crease(u,1-v,  -.51,.28,.064,.47)

  // The near foot corner is drawn in towards the knot. The two corners
  // against the headboard stretch to points beyond the body of the filling.
  const x = .208*u+.020*u*v**4+.008*sin(5*v+.8)*bell(foot/.57)
    +.063*bell(aisle/.34)*bell(foot/.42)+.002*sin(9*v)*u+.32*pleats
  const z = .012+.289*v+.025*v*u**4+.004*cos(6*u+v)
    +.023*bell(aisle/.37)*bell(foot/.39)+.004*gather*sin(31*u+5*v)
  const seam = .047+.029*u+.005*sin(7*v+2*u)+.004*cos(9*u+v)
    +.003*bunch*cos(30*v)-.008*mouth+.003*gather*sin(24*u)
  const fill = ((1-abs(u)**2.06)*(1-abs(v)**3.25))**.57
  const hollow = bell((u-.05-.23*v)/.91)*bell((v-.08)/.31)
  const crown = .173+.036*u-.031*hollow+.006*sin(6*v-2*u)
    +.004*cos(7*u+5*v)+.011*bell((v-.63)/.23)
  // Tension at the folded opening flattens the casing along a slanted
  // line, with two little ridges where the double layer changes thickness.
  const selvedge = aisle-.193-.018*sin(6*u)-.026*u
  const welt = bell(selvedge/.025)*bell((u+.28)/.66)
  const wrinkle = .003*bunch*sin(43*v-18*u)+.004*gather*sin(32*u-9*v)
    -.004*welt+.003*bell((selvedge+.055)/.048)
  const upper = mix(seam+.0018+.014*mouth, crown, fill)
    +(.31+.69*Math.min(1,fill*2.5))*creases+wrinkle
  const lower = (seam-.0018-.010*mouth)*Math.max(0,1-fill/.68)**2
  const tone = 1-.105*welt+Math.min(0,creases)*6
  return { x, z, upper, lower, mouth, tone, a:u*(.22+.017*u**6), b:v*(.32+.015*v**6) }
}

// Trace the edge in the same direction as the top face winding.
function outline(rows, w, d) {
  const edge = []
  for(let i=0;i<w;i++) edge.push(rows[d][i])
  for(let j=d;j>0;j--) edge.push(rows[j][w])
  for(let i=w;i>0;i--) edge.push(rows[0][i])
  for(let j=0;j<d;j++) edge.push(rows[j][0])
  return edge
}

function hem(p, cotton, rows) {
  const edge = outline(rows,nx,nz), count = edge.length
  const rise = [0,.075,.17,.5,.83,.925,1]
  const roll = [0,.0013,.0018,.002,.0018,.0013,0]
  // The two turned edges part and return inside the case on the aisle.
  const lap = [0,.010,.008,-.015,.005,.007,0]
  const length = [0]
  for(let i=0;i<count;i++) {
    const a=edge[i], b=edge[(i+1)%count]
    length.push(length[i]+Math.hypot(b.x-a.x,b.z-a.z,b.upper-a.upper))
  }
  sheet(p,cotton,count,6,(_,t,i,j)=>{
    const a=edge[i%count], b=edge[(i+count-1)%count], c=edge[(i+1)%count]
    const dx=c.x-b.x, dz=c.z-b.z
    const k=roll[j]/Math.hypot(dx,dz)
    return [a.x-dz*k,mix(a.lower,a.upper,rise[j]),a.z+dx*k-a.mouth*lap[j],length[i],t*(.007+.074*a.mouth)]
  },1,1,true).name='Rolled seam and recessed case opening'
}

// A folded-back piece of the cuff rides over the gathered corner, then
// curls to the left as it comes to rest on the sheet.
function cuff(p, cotton, rows) {
  const w=12, d=16, thickness=.0015
  const flap = Array.from({length:d+1},(_,j)=>Array.from({length:w+1},(_,i)=>{
    const t=i/w, s=j/d, fall=Math.max(0,(j-8)/8)
    const row=rows[Math.max(0,8-j)], a=row[12+i]
    const waves=sin(15*t+4*s)+.44*cos(20*t-6*s)
    const pull=sin(Math.PI*Math.min(.5,s))
    const pinch=(.33+.12*sin(4*s))*pull**2
    const x=mix(a.x,row[18].x,pinch)+.021*sin(3.4*s)**2-.027*fall**2
      +.002*sin(28*s+6*t)*pull
    const overhang=mix(a.z,row[18].z,.8*pull)-(.013+.0015*waves)*pull
    const z=mix(overhang,-.335-.014*t+.005*sin(6*t),fall)
    const lift=thickness+.0004*t+(.030+.003*waves+.002*cos(27*s+5*t))*pull
    // The folded flap bridges the sharper creases in the case underneath.
    const arch=(row[11+i].upper+2*a.upper+row[13+i].upper)/4
    const rise=mix(a.upper,arch,Math.min(1,pull*1.45))
    const y=mix(mix(rise,row[18].upper,pinch)+lift,
      thickness+.005*t+.003*sin(7*t)**2,1-(1-fall)**1.7)
    return {x,y,z,a:t*.136,b:s*.174}
  }))
  const outer=sheet(p,cotton,w,d,(_,__,i,j)=>{
    const f=flap[j][i]
    return [f.x,f.y,f.z,f.a,f.b]
  })
  outer.name='Loose cotton cuff'
  // Preserve the fold diagonals on both skins of the thin hem.
  const n=outer.geometry.attributes.normal
  const inner=sheet(p,cotton,w,d,(_,__,i,j)=>{
    const f=flap[j][i], k=j*(w+1)+i, turn=j>0 && j<d
    f.dx=turn ? thickness*n.getX(k) : 0
    f.dy=turn ? thickness*n.getY(k) : thickness
    f.dz=turn ? thickness*n.getZ(k) : 0
    return [f.x-f.dx,f.y-f.dy,f.z-f.dz,f.a,-f.b]
  })
  inner.name='Cuff lining'
  const indices=inner.geometry.index.array
  for(let i=0;i<indices.length;i+=3) {
    const tmp=indices[i]
    indices[i]=indices[i+1]
    indices[i+1]=tmp
  }
  inner.geometry.computeVertexNormals()
  const edge=outline(flap,w,d)
  sheet(p,cotton,edge.length,1,(s,t,i)=>{
    const f=edge[i%edge.length]
    return [f.x-f.dx*t,f.y-f.dy*t,f.z-f.dz*t,s*.52,t*thickness]
  },1,1,true).name='Turned cuff edge'
}

export function pillow(p) {
  const g=group(p,'Ivory pillow with gathered cotton case',4.546,.658,2.17)
  const cotton=cloth(0xfffaf0)
  const caseTop=cotton.clone()
  caseTop.vertexColors=true
  const rows=Array.from({length:nz+1},(_,j)=>Array.from({length:nx+1},(_,i)=>
    section(bias(2*i/nx-1),bias(2*j/nz-1))))
  for(const top of [true,false]) {
    const shades=[]
    const skin=sheet(g,top?caseTop:cotton,nx,nz,(_,__,i,j)=>{
      const a=rows[top?nz-j:j][i]
      if(top)shades.push(a.tone,a.tone,a.tone)
      return [a.x,top?a.upper:a.lower,a.z,1.6*a.a,top?-1.6*a.b:1.6*a.b]
    })
    if(top)skin.geometry.setAttribute('color',new Float32BufferAttribute(shades,3))
    skin.name=top?'Creased cotton crown':'Compressed underside'
  }
  hem(g,cotton,rows)
  cuff(g,cotton,rows)
  return g
}
