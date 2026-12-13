import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from 'three'
import { group, mat, mesh, pipe } from '../kit.js'
import { rumple, sheet, signed, tau } from '../common/forms.js'

const { sin, cos, abs, hypot, PI } = Math
const railX = 4.475, railY = 1.723

// Looking into the cabinet, from the left side of the opening to the window.
// Z on the rail, body hem and visible cuff above the floor, fullness, twist.
const clothes = [
  ['Graphite knit',  0x51505a, 2.489, .732, .819, .96,  .037],
  ['Cranberry',      0x87343f, 2.416, .684, .727, .88,  .030],
  ['Striped rugby',  0x69232d, 2.336, .667, .684, 1.04, .011],
  ['Ecru tee',       0xe4dcd0, 2.277, .658, 1.23, .61,  .004],
  ['Oxblood knit',   0x67272a, 2.222, .690, .708, .91, -.008],
  ['Heather grey',   0x948981, 2.161, .669, .713, .86, -.024],
  ['Black jersey',   0x212127, 2.096, .646, .725, .88, -.012],
  ['Blue shirting',  0xa2bed4, 2.024, .738, .752, 1.21, .030],
  ['Violet fleece',  0x413861, 1.926, .658, .687, 1.07, .045],
  ['Ink knit',       0x272d3b, 1.804, .712, .768, .94,  .008],
]

function hanger(g, dark, bare = false) {
  const finish = mat('plastic', { color:dark ? 0x313035 : 0xe0dfd7, roughness:.47 })
  // The flat at the crown bears on the 25 mm rail. Sample the bend separately
  // from the long stem so the inside of the hook stays clear of the cylinder.
  const path = [
    [.020,-.009], [.022,.001], [.019,.009], [.013,.014], [.006,.0155],
    [-.006,.0155], [-.013,.014], [-.020,.008], [-.022,-.001],
    [-.020,-.012], [-.005,-.027], [0,-.038], [0,-.090]
  ]
  sheet(g,finish,5,path.length-1,(u,v,i,j)=>{
    const [x,y]=path[j], [ax,ay]=path[j-1] || path[j], [bx,by]=path[j+1] || path[j]
    const dx=bx-ax, dy=y===.0155 ? 0 : by-ay
    const r=.003*cos(tau*u)/hypot(dx,dy)
    return [x-r*dy, y+r*dx, .003*sin(tau*u)]
  },.019,.16,true).name='Curved hook'
  const arms=[[-.196,-.156,0],[-.166,-.140,0],[-.07,-.103,0],
    [0,-.089,0],[.07,-.103,0],[.166,-.140,0],[.196,-.156,0]]
  pipe(g,finish,arms,.005,bare ? 14 : 8,5).name='Hanger shoulders'
  if (bare) pipe(g,finish,[arms[0],[-.202,-.171,0],[-.190,-.181,0],
    [0,-.184,0],[.190,-.181,0],[.202,-.171,0],arms.at(-1)],.0045,16,5)
}

// A continuous yoke branches into three tubes at the underarms. The edge
// shared by each sleeve and the body becomes the short seam beneath the arm.
function garment(p, data, k) {
  const [name,color,z,hem,cuff,fullness,yaw] = data
  const g=group(p,name,railX,railY,z,yaw)
  hanger(g,k===2 || k===4 || k===6 || k===9)
  const phase=1.92*k+.24, striped=k===2, blue=k===7
  const yarn=new Color(striped ? color : 0xffffff), stripe=new Color(0xdbcbbb)
  const pos=[], uv=[], index=[], tints=[]
  function point(x,y,z,shade=1,tint=yarn) {
    const i=pos.length/3
    pos.push(x,y,z)
    uv.push(x+.19*z,y)
    tints.push(tint.r*shade,tint.g*shade,tint.b*shade)
    return i
  }
  function join(a,b) {
    for (let i=0;i<a.length;i++) {
      const j=(i+1)%a.length
      // Use the opposite diagonal where the inside seam turns under the arm.
      if (!j) index.push(a[i],b[i],b[j],a[i],b[j],a[j])
      else index.push(a[i],b[i],a[j],a[j],b[i],b[j])
    }
    return b
  }

  // More cloth samples on the exposed sleeve. Each row goes across the
  // front, then returns across the back without duplicating either edge.
  const span=[-1,-.975,-.924,-.85,-.763,-.676,-.605,
    -.465,-.285,-.102,.092,.267,.445,.605,.735,.865,.96,1]
  const end=span.length-1
  function yoke(width,drop,depth,pinch,neck=0) {
    return Array.from({length:end*2},(_,i)=>{
      const j=i<=end ? i : 2*end-i, side=i<=end ? 1 : -1
      const s=span[j], a=abs(s), edge=1-a**6
      const p=phase+s*10+drop*7
      const valley=(j===6 || j===13) ? 1-.81*pinch : 1
      const bulge=1+(.42+.58*pinch)*(.23*sin(p*1.6)+.13*cos(4*p))
      const dz=side*depth*edge**.52*valley*(neck ? 1 : bulge)
      const loose=pinch*pinch
      const x=width*s+.003*loose*cos(17*drop+phase)
      const y=-drop-.015*a*a*(1-pinch)+loose*.006*sin(p)
        -neck*(1-a*a)*(side>0 ? .026 : .003)
      return point(x,y,fullness*(dz+.004*loose*sin(p)),neck ? .85 : 1)
    })
  }
  let row=yoke(.063,.068,.020,0,1)
  row=join(row,yoke(.071,.079,.023,0,1))
  row=join(row,yoke(.176,.1209,.017,.06))
  row=join(row,yoke(.222,.1539,.020,.17))
  row=join(row,yoke(.242,.217,.023,.45))
  row=join(row,yoke(.243,.313,.021,1))

  function branch(lo,hi) {
    const loop=row.slice(lo,hi+1)
    for(let j=Math.min(hi,end-1);j>=Math.max(1,lo);j--) loop.push(row[2*end-j])
    return loop
  }
  let body=branch(6,13)
  for (const t of [.18,.41,.66,.87,.985,1]) {
    const bottom=t===1
    const next=body.map((_,i)=>{
      const a=tau*(i+.5)/body.length, s=-signed(cos(a),.72)
      const f=phase+2.2*t, ridge=9*s+.67*sin(f)+phase
      const w=.15+.008*t+.005*sin(phase+5*t)+.005*cos(phase)-.012*(1-t)**5
      const x=w*s+.007*t*sin(f+1)+.003*sin(3*a+phase+5*t)
      const y=-.313+(hem-railY+.313)*t
        +(.009*sin(3*a+phase)+.010*s*cos(phase)+.014*s*s)*t
      const fold=.009*sin(ridge)+.005*cos(16*s-2*t+phase)
      const dz=signed(sin(a),.59)*(.017+.004*cos(ridge*1.3)-.002*bottom)
      return point(x,y,fullness*(dz+fold),bottom ? .79 : 1)
    })
    body=join(body,next)
  }

  function sleeve(front) {
    let ring=front ? branch(0,6) : branch(13,end)
    const side=front ? -1 : 1, seed=phase+side*1.5
    const length=railY-.313-cuff+(front ? 0 : .022*sin(phase))
    const short=length<.3
    const rows=short ? [.27,.57,.923,1] : front ? [.13,.29,.46,.64,.79,.912,.93,.986,1]
      : [.23,.46,.72,.92,1]
    // Narrow oatmeal stripes set into the burgundy jersey.
    if (striped) {
      rows.length=0
      for (let i=0;i<4;i++) {
        const t=.115+i*.206
        rows.push(t-.006,t,t+.062,t+.068)
      }
      rows.push(.88,.925,.985,1)
    }
    for(const [j,t] of rows.entries()) {
      const band=striped && j<16 && (j%4===1 || j%4===2)
      const endFold=t===1, rib=t>=.93 && !short
      const bend=seed+4.1*t
      const center=.212+.006*sin(bend)+.006*t*cos(seed)
      const radius=(.034+.004*sin(PI*t)-.005*t)*(rib ? .87 : 1)
      const next=ring.map((_,i)=>{
        const a=tau*(i+(front ? 0 : .5))/ring.length
        const c=cos(a), s=sin(a)
        const roll=sin(3*a+seed+.61*cos(4*t+seed))
        const gather=sin(6*a+seed+7*t)
        const r=1+.15*roll+.082*gather+.054*sin(17*t+seed+2*a)
        const x=center*side-radius*c*r
        const y=-.313-length*t+(.009*sin(a+seed)+.006*roll)*(.45+.55*t)
          +.006*sin(12*t+seed+2*a)*(1-t)
        const thickness=(.025+.003*cos(2*a+bend))*(rib ? .8 : 1)
        const dz=thickness*s*r+.005*sin(bend+c)
        return point(x,y,fullness*dz,endFold ? .68 : rib ? .86 : 1,band ? stripe : yarn)
      })
      ring=join(ring,next)
    }
  }
  sleeve(true)
  sleeve(false)
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new Float32BufferAttribute(tints,3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const cloth=mat(blue ? 'denim' : 'cotton',{
    color:striped ? 0xffffff : color,vertexColors:true,side:DoubleSide
  })
  mesh(g,cloth,geo).name='Draped body and sleeves'
}

// Soft folded edges facing the opening. The broad faces rest flat, while
// the edges flare independently on the two sides of the crease.
function folded(p,color,x,y,z,w,d,h,yaw) {
  const g=group(p,'Folded knit',x,y,z,yaw)
  const profile=[[.001,0],[.90,0],[.986,.12],[1,.41],[.965,.54],
    [1,.72],[.956,.94],[.77,1],[.001,1]]
  sheet(g,mat('cotton',{color}),14,profile.length-1,(u,v,i,j)=>{
    const [radius,t]=profile[j], a=tau*u
    const r=radius*(1+.034*sin(3*a+y*12)+.016*cos(5*a+t*4))
    const px=d*.5*r*signed(sin(a),.36)
    const pz=w*.5*r*signed(cos(a),.36)
    const py=h*(t+.039*sin(4*a+x*8)*sin(PI*t)*r)
    return [px,py,pz,pz,px+py]
  },1,1,true)
}

export function hanging(parent,id) {
  if (id!=='D' && id!=='C') return
  const p=group(parent,'Wardrobe · clothing')
  if(id==='C'){
    const colors=[0x272529,0x73706a,0x34343a,0x313143,0xb49f85,0x26242a]
    for(const [i,k] of [0,2,4,6,8,9].entries()){
      const item=clothes[k].slice();item[1]=colors[i];garment(p,item,i+4)
    }
  }else clothes.forEach((data,k)=>garment(p,data,k))
  for(const z of [2.541,2.557]) {
    hanger(group(p,'Spare hanger',railX,railY,z,.016),false,true)
  }
  folded(p,0x252533,4.472,.350,1.991,.376,.411,.072,-.045)
  folded(p,0xb4a798,4.515,.422,1.978,.331,.315,.052,.055)
  rumple(p,mat('wool',{color:0x362731}),4.63,.350,2.349,.29,.122,.26,2,16,6)
  folded(p,0x2b2b33,4.559,1.816,2.338,.327,.32,.068,.115)
  rumple(p,mat('cotton',{color:0x8e3336}),4.582,1.816,1.987,.34,.094,.31,5,16,6)
  return p
}
