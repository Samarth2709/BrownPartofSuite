import { DoubleSide, Float32BufferAttribute, Shape } from 'three'
import { box, group, mat } from '../kit.js'
import { extrude, pi, rumple, sheet, signed, tau } from '../common/forms.js'

const { sin, cos, hypot } = Math

// The front panel is at local Z=0. Carry the weave around the corners,
// up over the binding and down the inside of the open mouth.
function basket(p, w, d, h, phase) {
  const cloth = mat('wool', { color:0x17171b, vertexColors:true })
  const path = []
  let length = 0
  function point(x, z, nx, nz) {
    const last = path.at(-1)
    if (last) length += hypot(x-last.x, z-last.z)
    path.push({x,z,nx,nz,length})
  }
  const r = .014
  for (let k=0; k<4; k++) {
    const sx = k<2 ? 1 : -1, sz = k===0 || k===3 ? 1 : -1
    for (let i=0; i<=2; i++) {
      const a = (k+i/2)*pi/2, nx = sin(a), nz = cos(a)
      point(sx*(w/2-r)+r*nx, sz*(d/2-r)+r*nz-d/2, nx, nz)
    }
    if (k===3) for (const x of [-.11,0,.11]) point(x,0,0,1)
    else if (k===1) point(0,-d,0,-1)
    else for (const f of [.33,.67]) point(sx*w/2,-d/2+sz*d*(.5-f),sx,0)
  }
  point(w/2-r,0,0,1)
  // Elevation, outward offset, relative brightness of the sewn bands.
  const profile = [[0,-.004,.7],[.004,0,.86],[.012,0,1],[h-.019,0,1],
    [h-.017,.0015,.68],[h-.003,.002,1.22],[h,0,1.55],
    [h,-.005,1.33],[h-.003,-.007,.85],[h-.02,-.006,.76],[.005,-.006,.76]]
  const tint = []
  const shell = sheet(p,cloth,path.length-1,profile.length-1,(u,v,i,j)=>{
    const {x,z,nx,nz,length} = path[i]
    const [y,offset,shade] = profile[j]
    const wave = sin(14*x+phase+7*z) + .42*cos(30*z-9*x+phase)
    const dy = .004*wave*(y/h)**3
    tint.push(shade,shade,shade)
    return [x+nx*offset,y+dy,z+nz*offset,length,j<7 ? y : 2*h-y+.005]
  },1,1,true)
  shell.geometry.setAttribute('color',new Float32BufferAttribute(tint,3))
  shell.name = 'Bound canvas rim and lining'
  box(p,mat('wool',{color:0x202024}),0,.004001,-d/2,w-.009,.008,d-.009,.003,1)
}

function pull(p, h) {
  const tape = mat('cotton',{color:0x111216})
  const y = h-.067
  // Flatten both ends of a loop of webbing against the stitched tabs.
  const section = [[.014,.001],[-.014,.001],[-.015,0],[-.014,-.001],
    [.014,-.001],[.015,0]]
  sheet(p,tape,section.length,10,(u,v,i)=>{
    const [dy,dz] = section[i%section.length], sag = sin(pi*v)**2
    return [.166*(v-.5),y+dy-.009*sag,.001+.023*sag+dz]
  },.064,.166,true).name = 'Webbing handhold'
  for (const s of [-1,1]) box(p,tape,s*.077,y,.0017,.016,.036,.004)

  // An empty smoked label sleeve, open at the top.
  box(p,mat('vinyl',{color:0x252427,roughness:.47}),0,.061,.001,.098,.043,.002,.0008,1)
  for (const s of [-1,1]) box(p,tape,.049*s,.061,.0016,.005,.049,.0035)
  box(p,tape,0,.039,.0016,.093,.005,.0035)
}

// A pale sleeve catches on the second rim. The lower corner falls toward
// the headboard, with the fabric folding back underneath at the hem.
function sleeve(p) {
  const white = mat('cotton',{color:0xf0f1f3,side:DoubleSide})
  const rows = [
    [.009,.030],[.001,.034],[0,.037],[.009,.038],[.046,.037],
    [.090,.035],[.132,.031],[.16,.028],[.182,.02],[.205,.004],
    [.241,-.025],[.268,-.064],[.279,-.116],[.247,-.178],[.17,-.211]
  ]
  let along = 0
  for (const [j,row] of rows.entries()) {
    if (j) along += hypot(row[0]-rows[j-1][0],row[1]-rows[j-1][1])
    row.push(along)
  }
  sheet(p,white,24,rows.length-1,(u,v,i,j)=>{
    const [rise,z,along] = rows[j], a = tau*u
    const t = Math.max(0,along-.022), bend = Math.min(1,t/.29)
    const fold = .008*sin(3*a+6*t)+.004*sin(5*a-8*t)+.003*cos(2*a+18*t)
    const hem = (.064*u+.009*sin(1.7*a)+.005*cos(3.2*a))*(1-bend)
    const x = .042+(u-.5)*(.155+.036*sin(8*t))+.017*sin(t*12)+.007*cos(a)
    return [x,.074+rise+hem+bend*fold,z+fold*(1-.62*bend),u*.19,along]
  }).name = 'Loose white sleeve'
}

// Soft rolls squeezed together under the rail. Pinch a few creases down
// the sides and gather the crown off centre, leaving the base in the pile.
function garment(p, material, x, y, z, w, h, phase) {
  const rings = [[.88,0],[1,.22],[.986,.51],[.9,.71],[.78,.84],[.56,.92],
    [.33,.965],[.16,.99],[.001,1]]
  const length = (w+.24)*1.77
  const cloth = sheet(p,material,18,rings.length-1,(u,v,i,j)=>{
    const [r,t] = rings[j], a = u*tau
    const fold = sin(4*a+phase+3*t)+.55*sin(7*a-4*t)+.68*cos(3*a-phase-6*t)
    const b = a+.16*sin(phase+3*t)
    const s = r*(.974+.041*fold+.047*cos(3*a+phase))
    const px = .5*w*(s*signed(sin(b),.66)+.18*(1-r)*sin(phase))
    const pz = .12*(s*signed(cos(b),.67)+.21*(1-r)*cos(phase))
    const py = h*t+.022*fold*r*t+.016*sin(2*a+phase+4*r)*r*t
    return [px,py,pz,length*u,t*h+.108*(1-r)]
  },1,1,true)
  cloth.position.set(x,y,z)
  cloth.name = 'Bunched clothes'
}

function tote(parent, x, front, width, height, phase, clothes) {
  const p = group(parent,'Open fabric bin',x,0,front)
  const d = .77
  basket(p,width,d,height,phase)
  pull(p,height)
  const fill = height-.026
  box(p,mat('denim',{color:0x21212a}),0,(fill+.008)/2,-d/2,
    width-.024,fill-.008,d-.029,.034,2)
  rumple(p,mat('wool',{color:0x36363f}),0,fill-.004,-.493,
    width*.82,.127,.38,phase,16,6)
  for (const [i,[color,rise,depth]] of clothes.entries()) {
    garment(p,mat(i ? 'cotton' : 'denim',{color}),(i-.5)*width*.46,
      fill-.006,-depth,width*.425,rise,phase+i*4)
  }
  return p
}

function redBox(parent) {
  // The short red edge is just to the head side of the low brace.
  // Its width comes from the two views around 2:57. Depth is estimated.
  const p = group(parent,'Red storage box',2.144,0,.565,-.062)
  const red = mat('cardboard',{color:0xaf1c30})
  const lid = mat('paper',{color:0xc33141,roughness:.59})
  box(p,red,0,.08,0,.358,.16,.313,.003,2)
  box(p,mat('cardboard',{color:0x79242a}),0,.161,0,.355,.002,.31)
  box(p,lid,0,.165,0,.368,.006,.323,.002,2)
  for (const s of [-1,1]) box(p,lid,s*.181,.144,0,.006,.038,.311,.0013,1)
  // A thumb recess cut into the folded edge of the lid.
  const lip = new Shape()
  lip.moveTo(-.184,-.019)
  lip.lineTo(-.023,-.019)
  lip.bezierCurveTo(-.02,.003,.02,.003,.023,-.019)
  lip.lineTo(.184,-.019)
  lip.lineTo(.184,.019)
  lip.lineTo(-.184,.019)
  lip.closePath()
  for (const s of [-1,1]) {
    const flap = extrude(p,lid,lip,0,.144,s*.1585,.004,.0007,8)
    flap.rotation.x = pi/2
  }
  box(p,mat('paper',{color:0xddd4bf}),.118,.087,.1568,.074,.034,.0008)
}

export function bins(parent,id) {
  if (id!=='D' && id!=='C') return
  const p = group(parent,'Underbed storage · '+id)
  if (id==='C') redBox(p)
  else {
    tote(p,.683,.909,.526,.221,2.8,[[0x192345,.152,.146],[0xbab5a8,.156,.183]])
    sleeve(tote(p,1.232,.888,.531,.22,1.3,[[0xc5c6ce,.155,.147],[0x41414b,.131,.156]]))
    tote(p,1.731,.917,.427,.233,5.1,[[0x34323b,.136,.165],[0x25282d,.153,.188]])
    tote(p,2.184,.895,.418,.225,3.7,[[0x1f232f,.167,.183],[0x30373c,.122,.154]])
  }
  return p
}
