import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { block, box, group, mat, mesh, pipe, rod } from '../kit.js'
import { sheet } from '../common/forms.js'
import { levels } from '../layout.js'

const { sin, cos, abs, hypot, PI, exp } = Math
const bell = t => exp(-t*t)
const web = mat('denim',{color:0x15171b,roughness:.77})
const pewter = mat('steel',{color:0x898889,roughness:.4,metalness:.68})

// Counterclockwise outline with samples along the flats for creases.
function outline(w,h,r,n,m) {
  const a=w/2-r, b=h/2-r, points=[]
  for (let k=0;k<4;k++) {
    const sx=k===0||k===3 ? 1 : -1, sy=k<2 ? 1 : -1
    for (let i=0;i<=3;i++) {
      const t=(k+i/3)*PI/2
      points.push([sx*a+r*cos(t),sy*b+r*sin(t)])
    }
    const count=k%2 ? m : n
    for (let i=1;i<count;i++) {
      const t=1-2*i/count
      points.push(k%2 ? [sx*w/2,sy*b*t] : [sx*a*t,sy*h/2])
    }
  }
  return points
}

// The gusset wraps around both face panels. Unroll the weave by arc length,
// then cut the two faces on the straight grain, with a welded shading seam.
function sewn(p,name,color,rows,up=false) {
  const n=rows[0].length, last=rows.length-1
  const xyz=[], dye=[], tex=[], idx=[], joins=[]
  const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  function add([x,y,z,s=1],u,v) {
    xyz.push(x,y,z); dye.push(s,s,s); tex.push(u,v)
  }
  let v=0
  for (let j=0;j<=last;j++) {
    const row=rows[j], start=j*(n+1)
    if (j) v+=row.reduce((s,q,i)=>s+dist(q,rows[j-1][i]),0)/n
    let u=0
    for (let i=0;i<=n;i++) {
      if (i) u+=dist(row[i-1],row[i%n])
      add(row[i%n],u,v)
      if (i<n && j<last) {
        const a=start+i,b=a+n+1
        idx.push(a,a+1,b,b,a+1,b+1)
      }
    }
    joins.push([start,start+n])
  }
  for (const j of [0,last]) {
    const row=rows[j], center=xyz.length/3
    const mean=[0,1,2].map(k=>row.reduce((s,q)=>s+q[k],0)/n)
    for (const q of [mean,...row]) add(q,q[0],up ? -q[2] : q[1])
    for (let i=0;i<n;i++) {
      const a=center+1+i, b=center+1+(i+1)%n
      joins.push([j*(n+1)+i,a])
      if (j) idx.push(center,a,b)
      else idx.push(center,b,a)
    }
  }
  const g=new BufferGeometry()
  for (const [attr,arr,k] of [['position',xyz,3],['color',dye,3],['uv',tex,2]])
    g.setAttribute(attr,new Float32BufferAttribute(arr,k))
  g.setIndex(idx)
  g.computeVertexNormals()
  const normal=g.attributes.normal, a=new Vector3(),b=new Vector3()
  for (const [i,k] of joins) {
    a.fromBufferAttribute(normal,i).add(b.fromBufferAttribute(normal,k)).normalize()
    normal.setXYZ(i,a.x,a.y,a.z)
    normal.setXYZ(k,a.x,a.y,a.z)
    if (i===0 || i===last*(n+1)) normal.setXYZ(i+n,a.x,a.y,a.z)
  }
  mesh(p,mat('denim',{color,roughness:.69,vertexColors:true}),g).name=name
}

// Low-profile woven band, rolled into a padded grip along the free span.
// Each cross-section is perpendicular to the spine in the front elevation.
function band(p,path,width) {
  const section=[[-1,0],[-.84,1],[.84,1],[1,0],[.84,-1],[-.84,-1]]
  let length=0
  const rows=path.map(([x,y,z,r=.002],j)=>{
    const a=path[Math.max(0,j-1)], b=path[Math.min(path.length-1,j+1)]
    const dx=b[0]-a[0],dy=b[1]-a[1], s=width*.5/hypot(dx,dy)
    length+=hypot(x-a[0],y-a[1],z-a[2])
    return section.map(([u,v])=>[x+u*dy*s,y-u*dx*s,z+r*v,length])
  })
  sheet(p,web,6,rows.length-1,(u,v,i,j)=>{
    const [x,y,z,l]=rows[j][i%6]
    return [x,y,z,2*u*width,l]
  },1,1,true).name='Woven webbing'
}

function pull(p,x,y,z,angle,tip=0) {
  const g=group(p,'Zipper · slider and hollow pull',x,y,z)
  g.rotation.z=angle
  box(g,pewter,0,0,0,.010,.014,.007,.002,1)
  pipe(g,pewter,[[0,.003,.002],[-.003,-.005,.006],[-.005,-.020,.008],
    [0,-.024,.008],[.005,-.020,.008],[.003,-.005,.006],[0,.003,.002]],.00155,10,4)
    .rotation.x=tip
}

const axle=.025, base=.049
function wheels(p,w,d) {
  for (const sx of [-1,1]) for (const sz of [-1,1]) {
    const x=sx*(w/2-.048),z=sz*(d/2-.048)
    box(p,'black',x,.046,z,.038,.029,.045,.008,1)
    rod(p,'rubber',x-.012,axle,z,x+.012,axle,z,axle,axle,12)
    rod(p,'blackMetal',x-.013,axle,z,x+.013,axle,z,.013,.013,8)
  }
}

// Soft roller shells. The twin welts are part of the sidewall profile,
// with a recessed dark track between them. The top stays flat under load.
function roller(p,w,h,d,tall) {
  wheels(p,w,d)
  const r=.047, edge=outline(w,h,r,5,tall ? 10 : 7), a=d/2, track=a-.061
  const rows=[[-a,.025],[-a+.005,.011],[-a+.019,.002],[-a+.037,0],
    [0,-.002],[track-.016,0],[track-.009,-.002,1.38],[track-.005,.002,.48],
    [track+.004,.002,.46],[track+.008,-.002,1.38],[track+.014,0],
    [a-.019,.002],[a-.005,.011],[a,.025]]
  sewn(p,'Ballistic nylon · welted roller',tall ? 0x24252a : 0x1c1d22,rows.map(([z,inset,tint=1])=>
    edge.map(([x,y])=>{
      const fold=.0034*sin(38*y+30*z)+.0021*cos(57*y-24*z)+.0013*sin(90*y+53*z)
      const pinch=tall ? .006*(bell((y-.226)/.039)+bell((y+.224)/.035)) : 0
      const sx=2*x/w,sy=2*y/h
      return [x+sx*(fold-pinch-inset)+.004*sy,base+h/2+y-sy*inset,z,
        tint*(1+fold*18-32*pinch)]
    })))
}

function upright(p) {
  const g=group(p,'Tall case · narrow side out',5.794,0,-.055,PI/2-.049)
  roller(g,.366,.831,.226,true)
  const side=group(g,'Side carry handle',-.183,.464,0,-PI/2)
  for (const y of [-.224,.226]) {
    // Buckled compression bands disappear around the two rolled edges.
    const z=y<0 ? .001 : -.001
    band(side,[[-.108,y,-.036],[-.104,y,-.012],[-.095,y,y<0 ? 0 : -.006],
      [-.055,y,y<0 ? .002 : -.004],[0,y,z],[.051,y,y<0 ? .002 : -.004],
      [.096,y,y<0 ? -.002 : -.010],[.109,y,-.036]],.032)
    box(side,'black',-.025,y,z+.004,.052,.039,.014,.004,1)
    for(const v of [-1,1]) box(side,'rubber',-.025,y+v*.012,z+.012,.026,.005,.003)
  }
  band(side,[[-.020,-.119,-.009],[-.020,-.085,.009],[-.021,-.068,.026,.008],
    [-.024,0,.034,.011],[-.024,.065,.027,.008],[-.023,.086,.016],[-.022,.125,-.007]],.032)
  for (const s of [-1,1]) {
    box(side,'rubber',-.021,s*.104,.003,.043,.037,.013,.005,1)
    box(side,'blackMetal',-.021,s*.098,.009,.041,.011,.009,.002,1)
  }
  pull(side,.052,.342,-.004,-.24)
  band(g,[[-.109,.865,0],[-.085,.890,0],[-.062,.903,0,.011],[.050,.905,0,.011],
    [.082,.895,0],[.111,.864,0]],.021)
}

function pocket(p) {
  const edge=outline(.326,.403,.043,5,5)
  const layers=[[.141,.008],[.153,0],[.157,-.001,1.5],[.161,.002,.43],
    [.165,-.001,1.36],[.178,0],[.189,.006],[.194,.019],[.198,.055]]
  sewn(p,'Bulging front organizer',0x202127,layers.map(([z,inset,tone=1])=>
    edge.map(([x,y])=>{
      const sag=.005*cos(22*x+7*y)+.003*sin(48*x-9*y)
      return [x*(1-inset/.163),.288+y*(1-inset/.2015)+sag,z+.60*sag,tone]
    })))

  // A folded, warm-white edge peeks out of the opening at upper left.
  const lip=[[-.160,.301,-.006,0],[-.163,.371,-.009,0],[-.163,.439,-.018,.003],
    [-.161,.461,-.020,.013],[-.151,.478,-.017,.020],[-.126,.488,-.008,.026],
    [-.091,.489,-.003,.023],[-.046,.491,0,.012],[.009,.487,0,.007]]
  sheet(p,mat('cotton',{color:0xd8d3c3}),lip.length-1,6,(u,v,i)=>{
    const [x,y,dx,dy]=lip[i], t=.36-.72*cos(v*PI)
    return [x+t*dx,y+t*dy,.130+.048*sin(v*PI)+.002*cos(18*u+v*3)]
  },.326,.102).name='Fold of exposed lining'
  pull(p,.013,.489,.164,.22,-1.24)
  pull(p,-.164,.300,.163,-.39)

  // Front slip pocket: two rolled edges around a narrow recessed coil.
  const crown=[.1895,.1923,.1941,.195,.1962,.1977,.1973,.1967,.1972,.1977,.1977,.1964,.1936]
  const seam=[[-.010,-.001],[-.007,.002],[-.003,.0026],[-.001,.0009],
    [.001,.0009],[.003,.0026],[.007,.002],[.010,-.001]]
  sheet(p,web,crown.length-1,seam.length-1,(u,v,i,j)=>{
    const x=(i-6)*.024, [dy,dz]=seam[j]
    return [x,.341+.010*sin(15*x)+dy,crown[i]+dz]
  },.288,.020).name='Recessed pocket zip'
  pull(p,.121,.351,.200,-.18)
}

// Each horizontal cut through the overnight bag shrinks at the straps.
// Both handles follow the same moving folds as the cloth beneath them.
function overnight(p) {
  const g=group(p,'Crumpled overnight bag',.006,.562,.008,.143)
  const perimeter=outline(.392,.263,.043,10,4)
  const cuts=[[0,.87,.77],[.009,.963,.91],[.026,1,.993],[.046,1.022,1.02],
    [.067,1,.964],[.088,1.023,1.012],[.120,1,.97],[.144,.992,.984],
    [.165,.968,.94],[.178,.960,.902],[.192,.93,.75],[.202,.83,.48],[.204,.74,.15]]
  function cloth(x,z,j) {
    const [h,w,d]=cuts[j], t=h/.204, sx=x/.196, sz=z/.1315
    const pinch=bell((abs(x)-.092)/.022)
    const ripple=.008*sin(36*x-58*h)+.004*sin(82*x+33*h)+.005*cos(51*h+7*sx)
    const fold=(ripple-.014*pinch)*sin(PI*t)**.66
    const y=h+t*(.011*sin(21*x-8*z)+.006*cos(29*z+36*x)-.019*pinch-.008*sx)
    return [x*w+.007*t+sx*fold*.52,y,z*d+sz*fold,1+fold*13]
  }
  const rows=cuts.map((_,j)=>perimeter.map(([x,y])=>cloth(x,-y,j)))
  sewn(g,'Gathered twill · compressed ends',0x22252b,rows,true)

  for (const s of [-1,1]) {
    function strap(side) {
      return cuts.slice(1,11).map((_,i)=>{
        const [x,y,z]=cloth(side*.0918,s*.1315,i+1)
        return [x,y+.001,z+s*(i ? .005 : -.014)]
      })
    }
    const path=strap(-1)
    path.push([-.069,.203,s*.076],[-.059,.233,s*.048],[-.042,.242,s*.035,.006],
      [.007,.248,s*.028,.008],[.056,.250,s*.033,.006],[.077,.241,s*.058],[.088,.211,s*.077])
    band(g,path.concat(strap(1).reverse()),.025)
  }
  const track=rows[9].slice(21,36).map(([x,y,z])=>[x,y,z+.0015])
  const seam=rows.at(-1).slice(20,37).map(([x,y,z])=>[x,y+.001,z])
  pipe(g,'black',seam,.0045,20,5)
  pipe(g,web,track,.0026,15,4)
  pull(g,...track[11],-.25)
}

export function luggage(parent) {
  const p=group(parent,'Storage · packed luggage',-.304,levels.ef,-1.346)
  upright(p)
  const carry=group(p,'Cabin roller and overnight bag',6.121,0,-.050,-.094)
  roller(carry,.369,.513,.3,false)
  pocket(carry)
  overnight(carry)
  block(p,6.006,.458,-.038,.668,.916,.422)
  return p
}
