import { Float32BufferAttribute } from 'three'
import { group, mat } from '../kit.js'
import { sheet, pi } from '../common/forms.js'

const { sin, cos, exp, min, max, hypot, sqrt } = Math
const bell = x => exp(-x*x)
const mix = (a,b,t) => a+(b-a)*t
const distance = (a,b) => hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

// Sections in millimetres, relative to the centre of each shelf. Follow the
// pile around the fold with metric UVs, placing the UV cut at the back.
function cloth(parent,name,material,rows,lip,pinched=false) {
  // Compress the exposed end against the stile. Apply the same
  // continuous deformation to both layers before measuring their UVs.
  if(pinched) {
    for (const row of rows) for (const point of row) {
      const [x,,z] = point
      const fold = bell((z+84)/58)
      point[1]*=1-.43*fold
      point[0]=x+10*fold*bell((x-114)/43)
    }
  }
  const n = rows[0].length, k = rows.length-1, tint = [], weft = [0]
  const warp = rows.map((row,j)=>{
    if (j) {
      const span = row.reduce((sum,p,i)=>sum+distance(p,rows[j-1][i]),0)
      weft.push(weft[j-1]+span/n)
    }
    const path = [0]
    for (let i=0;i<n;i++) path.push(path[i]+distance(row[i],row[(i+1)%n]))
    return path.map(d=>d-path[lip])
  })
  warp[0] = warp[1]
  warp[k] = warp[k-1]
  const obj = sheet(parent,material,n,k,(u,v,i,j)=>{
    const [x,y,z,shade] = rows[j][i%n]
    tint.push(shade,shade,shade)
    return [x*.001,y*.001,z*.001,warp[j][i]*.001,weft[j]*.001]
  },1,1,true)
  obj.name = name
  const g = obj.geometry
  g.setAttribute('color',new Float32BufferAttribute(tint,3))
  // Each selvedge finishes at a pole. Keep one triangle per fan sector.
  g.setIndex(Array.from(g.index.array).filter((_,i)=>
    i<6*n ? i%6>=3 : i>=6*n*(k-1) ? i%6<3 : true))
  for (const j of [0,k]) {
    const sign = Math.sign(rows[j][0][2]-rows[j===0?1:k-1][0][2])
    for (let i=0;i<=n;i++) g.attributes.normal.setXYZ(j*(n+1)+i,0,0,sign)
  }
}

// Common contact heights keep the loose terry roll seated inside the quilt.
// +Z is the left side of the opening when looking into the cabinet.
const bend = -85
function fit(z) {
  const base = 15+13*bell((z+79)/41)+1.8*sin(.058*z+.4)
  const height = 31+19*bell((z+73)/56)+4*cos(.031*z)
  const front = 105+4*sin(.027*z)+3*cos(.071*z)
  return {base,height,front}
}

// Each station describes the underside, rolled binding, second soft lip,
// then the crown. The two lobes dip in front of the towel at different rates.
function quiltSection(z,top) {
  const {base,height,front} = fit(z)
  const offset = (z-23)/62
  const fall = bell(offset*sqrt(.65+.35*offset*offset))
  const puff = bell((z-12)/83)
  const pinch = bell((z-82)/8)+.52*bell((z-97)/5)
  const ripple = sin(.17*z)+.52*cos(.31*z+1)
  const reach = 18+19*fall+1.8*ripple-2*pinch
  const face = front+(top ? reach : 19+11*fall+3*cos(.063*z))
  const inside = top ? base+height : base
  const lip = top ? -(height-1.5)*fall : 0
  const tuck = top ? lip+14+10*bell((z-12)/55)+1.6*cos(.062*z+1.5) : 0
  const lap = top ? 3.5*sin(.057*z)+3*pinch-2*fall : 0
  const loft = 30+25*puff-5*pinch+2*ripple
  // Lower and upper profiles use corresponding stitches through the turn.
  const row = []
  function add(x,h,t,shade=1) {
    const y = top ? inside+h : inside*(1-t)
    const nap = 1+.045*sin(.19*z+.071*x)+.035*cos(.32*z-.038*x+.09*y)
    row.push([x,y,shade*nap])
  }
  add(-143,6,.23,.87)
  add(-134,1,.03,.87)
  for (const x of [-104,-44,26,75,front-5]) add(x,0,0,.88)
  add(front+2,0,.01,.83)
  add(front+5,lip*.57,.03,.81)
  add(front+8,lip*.88,.07,.87)
  add(mix(front+8,face,.48),lip,.105,.95)
  add(face-4,lip+1,.16,1.08)
  add(face-1.6,lip+3.2,.21,1.04)
  add(face-.7,lip+5.1,.27,.84)
  add(face-1.5,lip+6.2,.32,.67)
  add(face+.1,lip+7.6,.37,1.05)
  add(face+1.2,mix(lip+7.6,tuck-.8,.44),.43,1.07)
  add(face-.5,tuck-2,.49,.94)
  add(face-5,tuck,.51,.68)
  add(face-7.4,tuck+.5,.526,.53)
  add(face-8.2,tuck+1.6,.56,.44)
  add(face-7.4,tuck+2.7,.595,.56)
  add(face-4+.38*lap,tuck+3.4,.62,.75)
  add(face-1+.84*lap,tuck+6,.69,1.04)
  add(face+.3+lap,tuck+10,.77,1.08)
  add(face-.7+lap,tuck+14,.85,1.03)
  add(face-4+lap,mix(tuck+14,loft,.24),.93)
  add(face-10+.7*lap,mix(tuck+14,loft,.49),.99)
  for (const x of [front-3,83,61,39,17,-6,-31,-57,-81,-104,-125]) {
    const ridge = z-79+.19*(104-x)
    const pinch = -8*bell(ridge/7)+5*bell((ridge-11)/11)-4*bell((ridge-23)/6)
    const wrinkle = 3*sin(.081*z-.029*x)+2*cos(.048*z+.053*x)+1.5*sin(.12*z+.04*x)
    const crown = 32*bell((x+54)/100)*bell((z-39)/79)
    const pull = z-.36*(x-99)
    const pleats = bell((x-109)/57)*(-4*bell((pull-38)/6)
      -3.5*bell((pull-18)/5)+3*bell((pull-25)/8)-3*bell((pull+13)/7))
    add(x,loft+crown+pinch+wrinkle+pleats,1,1+.018*(pinch+pleats))
  }
  add(-138,.81*loft,.91)
  add(-146,.52*loft,.63)
  return row
}

function quilt(parent) {
  const cuts = Array.from({length:39},(_,i)=>bend+5.5*i)
  cuts.push(129,134,138,141,142.5,143)
  function section(z,top) {
    const radius = sqrt(max(0,1-(max(0,z-121)/22)**2))
    const {base,height} = fit(z)
    const mid = top ? base+height+9 : base*.53
    return quiltSection(z,top).map(([x,y,t])=>[
      x*(.26+.74*radius)*min(1,radius*2),mix(mid,y,radius),z,t
    ])
  }
  const rows = cuts.map(z=>section(z,false)).reverse()
  const bottom = rows.at(-1), cover = cuts.map(z=>section(z,true))
  const {base,height} = fit(bend), axis = base+height*.5
  // Continue the same fabric up and over the right end of the roll.
  for (let j=1;j<10;j++) {
    const a = pi*j/10, f = .5-.5*cos(a)
    rows.push(bottom.map(([x,y,,t],i)=>{
      const [u,v,,shade] = cover[0][i]
      const r = mix(axis-y,v-axis,f)
      return [mix(x,u,f),axis-r*cos(a),bend-.89*r*sin(a),mix(t,shade,f)]
    }))
  }
  rows.push(...cover)
  cloth(parent,'Crimson fleece · continuous return and double hem',
    mat('terry',{color:0x96041a,roughness:.92,vertexColors:true}),rows,16,true)
}

function towel(parent) {
  const cuts = [-105,-104,-102,-99,-95,-90]
  for (let i=0;i<20;i++) cuts.push(bend+10.45*i)
  cuts.push(118,122,125,127,128)
  const rows = cuts.map(z=>{
    const {base,height,front} = fit(max(bend,z))
    const edge = max(0,(bend-z)/20,(z-112)/16)
    const r = sqrt(max(0,1-edge*edge))
    const dart = bell((z+74)/13)
    const fold = .45+.075*sin(.068*z)+.045*cos(.14*z)-.23*dart
    const pinch = 1-edge**3
    const inset = 10+5*cos(.063*z)
    const profile = [
      [-127,.18],[-116,.03],[-82,0],[-30,0],[42,0],[front-14,0],
      [front-6,.024],[front-2,.086],[front,.19,1.06],
      [front-1,fold*.78],[front-4,fold-.058,.83],
      [front-4-pinch*inset,fold-.031,.56],
      [front-5-pinch*inset,fold+.004,.43],
      [front-4-pinch*inset,fold+.038,.54],[front-3-5*dart,fold+.076,.76],
      [front-6*dart,fold+.153],[front+1,.76,1.07],[front-1,.87],
      [front-5,.966],[front-14,1],[37,1],[-20,1],[-83,1],
      [-113,.97],[-126,.85],[-131,.59],[-131,.35]
    ]
    return profile.map(([x,f,t=1])=>[
      x*min(1,1.7*r)*(.84+.16*r),
      base+height*.5+r*(height-1.5)*(f-.5),z,t*(1+.03*cos(.14*z+.09*x))
    ])
  })
  cloth(parent,'Ivory terry · folded inside the fleece',
    mat('terry',{color:0xf3efe6,vertexColors:true}),rows,8,true)
}

// Compact linen parcel above. Two diagonal tucks meet off centre beneath
// the straight folded edge. The right corner turns back towards the left.
function bundle(parent) {
  const cuts = [-1,-.996,-.98,-.95,-.90,-.84,-.77,-.71,-.64,-.55,-.47,
    -.40,-.34,-.29,-.25,-.22,-.19,-.16,-.12,-.06,.02,.10,.19,.28,.37,
    .46,.55,.64,.72,.79,.85,.90,.95,.98,.996,1]
  const rows = cuts.map(s=>{
    const r = sqrt(max(0,1-s**10))
    const dart = bell((s+.22)/.081)
    const corner = max(0,1-Math.abs(s+.29)*(s<-.29?2.34:1.06))
    const seam = 23+7*dart-1.8*s
    const fold = 4.8+14*corner
    const x = 146+3*sin(5*s)-2*s-4*bell((s+.73)/.07)
    const point = x-5-13*dart+4*corner
    const top = 65+1.8*sin(7*s)-2.4*cos(4*s)-4*bell((s-.75)/.09)
    const profile = [
      [-74,13],[-62,3],[-43,0],[21,0],[93,0],[point-16,0],
      [point-5,1],[point-1,fold*.62],[point,fold-1,1.05],
      [point-1.3,fold,.77],[point-1,fold+1.2],[point-1.3,seam-3.6],
      [point-2.6,seam-2.1],
      [point-6,seam-1.5,.68],[point-7,seam-.6,.52],
      [point-6,seam+.2,.63],[x-2,seam+.9,.87],[x,seam+2.1,1.04],
      [x-.7,seam+4.2],[x-2,39+2*s],[x-5,top-10],[x-10,top-3],
      [x-20,top],[96,top+1.5],[64,top+3*cos(11*s)],
      [29,top+1.8*sin(12*s+1)],[-5,top+2*cos(8*s+2)],
      [-40,top-1.2],[-60,top-4],[-72,top-11],[-78,34]
    ]
    return profile.map(([u,h,t=1])=>{
      const roll = max(0,1-h/24)
      const tuck = bell((s+.72+.003*(h-22))/.07)
      const shade = t*(1-.37*dart*roll-.18*tuck+.02*sin(24*s+.07*u))
      const taper = 1-r*s**4*(.21*roll+.13*max(0,h-41)/25)
      return [38+(u-38)*r-3*tuck*r,mix(29,h,r),92*s*taper,shade]
    })
  })
  cloth(parent,'White cotton · tucked corners',
    mat('cotton',{color:0xf3f4f3,vertexColors:true}),rows,17)
}

export function redQuilt(parent) {
  const p = group(parent,'Storage · folded linens',5.2,4.006,1.4317)
  // The cream return sits toward the entrance. Both folds fill most
  // of the bay in the close view past the storage door.
  const layer=group(p,'Crimson folded cover',.024,0,-.011)
  layer.scale.set(1.16,1.54,-1.39)
  quilt(layer)
  towel(layer)
  const upper=group(p,'Upper shelf',.005,.260,-.022)
  upper.scale.set(1,1.22,1.57)
  bundle(upper)
  return p
}
