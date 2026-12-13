import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { block, box, group, mat, mesh, pipe, rod } from '../kit.js'
import { sheet, tau } from '../common/forms.js'
import { levels } from '../layout.js'

const { sin, cos, exp } = Math
const bell = x => exp(-x*x)
const mm = (x,y,z) => new Vector3(x*.001,y*.001,z*.001)
const lid = .394

// Two halves of a soft roller, with the zipper tape following the rounded
// corners. The flat centre of the lid takes the weight of the duffel.
function roller(p) {
  const g=group(p,'Olive roller')
  const twill=mat('denim',{color:0x77765a,roughness:.78})
  const guard=mat('navy',{color:0x282a29,roughness:.72})
  const trim=mat('plastic',{color:0x30302c,roughness:.48})
  const metal=mat('brass',{color:0xc6a45c,roughness:.48})
  for(const x of [-.206,.206]) for(const z of [-.173,.173]){
    const s=Math.sign(x)
    box(g,trim,x,.064,z,.062,.045,.068,.012,1).name='Caster fork'
    rod(g,'rubber',x-.016,.029,z,x+.016,.029,z,.029,.029,12).name='Wheel'
    rod(g,trim,x+s*.016,.029,z,x+s*.018,.029,z,.016,.016,8)
  }
  box(g,twill,0,(lid+.06)/2,0,.514,lid-.06,.46,.043,3).name='Case'
  box(g,guard,0,.091,0,.518,.064,.464,.024,2).name='Scuff guard'
  box(g,guard,0,.232,.23,.432,.242,.055,.026,2).name='Bound front pocket'
  box(g,twill,0,.232,.248,.416,.221,.035,.017,2)

  // Profile across the zipper teeth and banks, swept around the case.
  const zip=.19
  const sections=[[-16,-7],[-11,1],[-3,2],[0,4],[3,2],[11,3],[16,-1]]
  const edge=[]
  for(let k=0;k<4;k++) for(let j=0;j<4;j++){
    const a=(k+j/3)*tau/4
    edge.push([k<2?214:-214,k===0||k===3?124:-124,sin(a),cos(a)])
  }
  sheet(g,guard,edge.length,sections.length-1,(u,v,i,j)=>{
    const [x,y,nx,ny]=edge[i%edge.length], [z,dr]=sections[j]
    return [(x+nx*(43+dr))*.001,.227+(y+ny*(43+dr))*.001,zip-z*.001]
  },1.91,.032,true).name='Expansion zip'
  for(const s of [-1,1]){
    box(g,'blackMetal',-.261,.331+s*.01,zip,.011,.019,.018,.003,1)
    const pull=box(g,metal,-.268,.312+s*.011,zip+s*.011,.004,.036,.012,.001,1)
    pull.rotation.x=-s*.5
    box(g,trim,-.256,.234+s*.089,-.061,.021,.056,.062,.007,1)
  }
  box(g,'rubber',-.273,.234,-.061,.022,.162,.037,.01,2).name='Side grip'
  block(g,-.2725,.234,-.061,.023,.234,.062)
  block(g,-.264,.412,zip,.013,.07,.052)
}

// Ring radii, elevation, side and crown pleat depth, draw-in and shading.
// Stations in mm go from the compressed footprint up and over the shoulder
// into a narrow folded casing around the exposed grey packing.
const profile=[
  [170,156,  0, 0, 0,0, .72],
  [201,187,  9, 4, 1,0, .86],
  [219,204, 23, 6, 2,0, .98],
  [224,210, 32, 3, 2,0, .78],
  [234,218, 45, 5, 2,0,1.02],
  [245,232, 85, 6, 2,0,1],
  [249,236,152, 7, 3,0,1],
  [246,238,219,10, 4,.05,1],
  [242,235,268,12, 5,.12,1],
  [237,228,306,14, 7,.21,1],
  [227,217,336,13,10,.35,1],
  [207,201,354, 9,15,.51,1],
  [179,182,363, 6,17,.68,1],
  [148,164,365, 5,14,.85,.98],
  [130,156,361, 4,10,.94,.86],
  [126,151,364, 4, 7,1,1.06],
  [121,146,361, 3, 6,1,.92],
  [118,143,352, 3, 5,1,.71],
]
const n=88
const angle = i => tau*(i%n)/n
function cloth(a,j) {
  const [rx,rz,h,dr,dh,t,shade]=profile[j], b=h/365
  const s=sin(a), c=cos(a)
  // Unevenly spaced gathers converge on the mouth. Two compression
  // straps flatten the pleats where they pass over the shoulder.
  const pinch=bell(sin((a+.84)/2)*15)+bell(sin((a-.08)/2)*15)
  const tension=bell(sin((a+2.42)/2)*16)+bell(sin((a-1.47)/2)*16)
  const phase=a+.072*sin(3*a+1.5*b)+.035*cos(5*a-3*b)+.12*(1-b)
  const ridge=.78*sin(15*phase+.6)+.36*cos(21*phase+1.6*t)+.24*sin(9*phase-4*b)
  const pleat=ridge*(1-.65*pinch-.53*tension)
  const bias=sin(3*a+b*2)+.52*cos(6*a-b*3)
  const radius=dr*pleat+b*(8*bias-10*pinch-7*tension)+3*sin(4*a+9*b)
  const x=(rx+radius)*s+13*t+6*b-16*t*c
  const z=(rz+radius)*c-6*t+4*b*s
  const y=h+dh*pleat+b*b*(8*bias-18*c+8*s-10*pinch-8*tension)
  return {point:mm(x,y,z),tone:shade*(1+.105*pleat)}
}

// Finish each pole with an actual triangle fan. Use planar UVs on the
// packing and underside, and an unrolled weave on the gathered shell.
function fan(p,m,row,center,up) {
  const g=new BufferGeometry().setFromPoints([...row,center]), indices=[], uv=[]
  row.forEach((q,i)=>{
    const next=(i+1)%n
    if(up) indices.push(n,i,next)
    else indices.push(n,next,i)
    uv.push(q.x,up?-q.z:q.z)
  })
  uv.push(center.x,up?-center.z:center.z)
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return mesh(p,m,g)
}

function shell(p) {
  const rows=profile.map((_,j)=>Array.from({length:n},(_,i)=>cloth(angle(i),j)))
  const lengths=[0]
  for(let j=1;j<rows.length;j++){
    const arc=rows[j].reduce((l,q,i)=>l+q.point.distanceTo(rows[j-1][i].point),0)
    lengths.push(lengths[j-1]+arc/n)
  }
  function panel(name,start,end,color) {
    const colors=[]
    const m=mat('cotton',{color,roughness:.73,vertexColors:true})
    const panel=sheet(p,m,n,end-start,(u,v,i,j)=>{
      const {point,tone}=rows[j+start][i%n]
      colors.push(tone,tone,tone)
      return [...point.toArray(),1.46*u,lengths[j+start]]
    },1,1,true)
    panel.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
    panel.name=name
  }
  panel('Gathered nylon',0,15,0x999874)
  panel('Drawstring channel',15,17,0x444336)
  sheet(p,mat('cotton',{color:0xc6c1a1}),n,1,(u,v,i)=>{
    const a=rows[14][i%n].point,b=rows[15][i%n].point
    const q=a.clone().lerp(b,.28+.35*v)
    return [q.x,q.y+.00065,q.z]
  },.89,.002,true).name='Mouth stitching'
  fan(p,mat('navy',{color:0x484939}),rows[0].map(q=>q.point),new Vector3(),false).name='Base'

  // A diagonal crease breaks the soft crown behind the dark rolled hem.
  const grey=mat('cotton',{color:0x48454a,roughness:.64})
  const middle=mm(17,389,-5)
  const core=[]
  const lining=sheet(p,grey,n,5,(u,v,i,j)=>{
    const edge=rows.at(-1)[i%n].point
    const t=[0,.115,.29,.48,.71,.9][j]
    const q=edge.clone().lerp(middle,t)
    const k=sin(Math.PI*t)**.8
    const crease=bell((q.z-.023-.47*q.x)/.017)
    q.y+=k*(.017-.024*crease+.012*sin(35*q.x+12*q.z)-.01*sin(39*q.z))
    if(j===5 && i<n) core.push(q)
    return [q.x,q.y,q.z,q.x,-q.z]
  },1,1,true)
  lining.name='Folded charcoal lining'
  middle.y=core.reduce((sum,q)=>sum+q.y,0)/n+.001
  const crown=fan(p,grey,core,middle,true)
  crown.name='Crown'
  const a=lining.geometry.attributes.normal, b=crown.geometry.attributes.normal
  for(let i=0;i<=n;i++){
    const j=5*(n+1)+i
    const normal=new Vector3().fromBufferAttribute(a,j)
    b.setXYZ(i%n,normal.x,normal.y,normal.z)
  }
}

// Sweep a flat, rolled-edge tape. The last three entries at each bend
// describe which way the webbing faces as it turns over the bag.
function tape(p,name,width,knots,slider) {
  const line=knots.map(([x,y,z])=>mm(x,y,z))
  const frame=line.map((point,j)=>{
    const tangent=(line[j+1]??point).clone().sub(line[j-1]??point).normalize()
    const out=new Vector3(...knots[j].slice(3))
    const across=tangent.clone().cross(out).normalize()
    return [across,across.clone().cross(tangent)]
  })
  const section=[[-.46,1],[.46,1],[.5,0],[.46,-1],[-.46,-1],[-.5,0]]
  const lengths=[0], colors=[]
  for(let j=1;j<line.length;j++) lengths.push(lengths[j-1]+line[j].distanceTo(line[j-1]))
  const m=mat('denim',{color:0x1b1b1c,roughness:.81,vertexColors:true})
  const strap=sheet(p,m,6,line.length-1,(u,v,i,j)=>{
    const [x,y]=section[i%6], [across,out]=frame[j]
    const q=line[j].clone().addScaledVector(across,x*width).addScaledVector(out,y*.0024)
    const tone=y===0?1.7:1
    colors.push(tone,tone,tone)
    return [...q.toArray(),[0,.92,.97,1.02,1.94,1.99,2.04][i]*width,lengths[j]]
  },1,1,true)
  strap.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  strap.name=name
  if(slider!==undefined){
    const [across,out]=frame[slider]
    const buckle=group(p,'Sliding strap adjuster')
    buckle.position.copy(line[slider])
    buckle.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(
      across,out,across.clone().cross(out)))
    for(const s of [-1,1]){
      box(buckle,'black',s*.0215,0,0,.006,.011,.037,.0018,1)
      box(buckle,'black',0,0,s*.015,.04,.011,.007,.0018,1)
    }
    box(buckle,'black',0,.003,0,.04,.005,.006,.001,1)
  }
}

function harness(p) {
  const black=mat('plastic',{color:0x212121,roughness:.42})
  const cord=mat('cotton',{color:0x242521,roughness:.79})
  const edge=mat('denim',{color:0xbfbb99,roughness:.74})
  tape(p,'Cross strap',.037,[
    [-189,232,-134,-1,0,-.7],[-203,263,-141,-1,0,-.7],[-202,309,-138,-1,.3,-.7],
    [-192,348,-131,-1,.65,-.7],[-171,373,-122,-.4,1,-.4],[-144,385,-111,-.2,1,0],
    [-103,385,-96,0,1,.2],[-80,386,-89,0,1,.3],[-56,389,-81,0,1,.2],
    [-15,398,-66,0,1,.1],[26,413,-51,0,1,.05],[53,422,-40,0,1,-.13],
    [77,421,-29,0,1,-.24],[103,410,-18,0,1,-.4],[130,393,-6,0,1,-.32],
    [157,382,6,0,1,.08],[189,378,16,0,1,.24],[218,367,23,.3,1,.2],
    [239,344,28,1,.7,.14],[249,312,31,1,.2,.14],[248,263,33,1,0,.2],
    [231,226,33,1,0,.16]
  ],8)
  tape(p,'Folded carry loop',.034,[
    [-172,238,141,-1,0,.8],[-177,260,146,-1,.18,.8],[-166,294,138,-1,.4,.6],
    [-151,320,130,-.7,1,.2],[-133,335,121,-.5,1,-.12],[-108,348,107,-.3,1,-.21],
    [-82,359,101,-.15,1,-.28],[-58,369,99,0,.92,-.1],[-33,375,108,0,1,.2],
    [-9,366,123,0,.87,.75],[6,356,143,0,1,.5],[12,355,172,0,1,.2],
    [16,346,202,0,1,.6],[18,328,222,0,.8,1],[20,298,236,0,.4,1],
    [22,268,242,0,.1,1],[25,218,241,0,0,1],[26,195,230,0,0,1]
  ])
  // The doubled end is threaded back through a rectangular ladder lock.
  for(const s of [-1,1]){
    box(p,black,.022+s*.02,.264,.243,.006,.035,.011,.002,1)
    box(p,black,.022,.264+s*.014,.243,.04,.007,.011,.002,1)
  }
  tape(p,'Return end',.033,[
    [22,267,242,0,.3,1],[23,259,250,0,.3,1],[24,249,252,0,0,1],
    [27,213,249,0,0,1],[32,177,256,-.1,0,1],[33,168,259,-.13,0,1]
  ])
  const tip=box(p,cord,.033,.168,.259,.034,.009,.005,.001,1)
  tip.rotation.set(-.3,-.13,.1)

  // A doubled drawcord falls over the left shoulder, through a toggle.
  const loop=[[-91,339,45],[-112,354,54],[-142,355,64],[-173,347,74],[-200,324,85],
    [-218,279,94],[-228,249,99],[-238,201,95],[-236,170,96],
    [-228,160,105],[-217,168,114],[-217,201,115],[-223,248,105],
    [-216,281,100],[-196,324,95],[-166,343,85],[-124,351,65],[-87,334,56]]
  pipe(p,cord,loop.map(q=>mm(...q)),.0027,43,5).name='Drawcord'
  rod(p,black,-.232,.248,.094,-.22,.248,.111,.009,.009,8).name='Cord lock'
  rod(p,'rubber',-.221,.248,.11,-.217,.248,.116,.006,.006,8)

  // Welts follow the actual wrinkle stations so they tuck into the folds.
  for(const i of [-23,13]){
    const a=angle(i)
    const seam=profile.slice(1,16).map((_,j)=>{
      const q=cloth(a,j+1).point
      return q.add(mm(sin(a),j>9?1:0,cos(a)))
    })
    pipe(p,edge,seam,.0018,21,4).name='Felled seam'
  }
  const welt=Array.from({length:45},(_,i)=>cloth(angle(i*2),3).point)
  pipe(p,mat('cotton',{color:0x706e55}),welt,.0031,54,4).name='Foot piping'
}

export function duffel(parent) {
  const p=group(parent,'Storage · stacked luggage',6.024,levels.ef,.682,-.054)
  // Relative height at the threshold and one step inside at 3:16.25.
  p.scale.y=1.045
  roller(p)
  const bag=group(p,'Cinched duffel',-.008,lid,.005,-.623)
  shell(bag)
  harness(bag)
  block(p,0,.411,.0135,.5222,.822,.505)
  return p
}
