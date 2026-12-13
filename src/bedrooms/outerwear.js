import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute } from 'three'
import { group, mat, mesh } from '../kit.js'
import { pi, sheet, tau } from '../common/forms.js'

const { sin, cos, abs, min, max, exp } = Math
const bell = (x,r) => exp(-((x/r)**2))
const charcoal = new Color(0x46454e), facing = new Color(0xa18a68)
const oatmeal = new Color(0xd9c8a9)

// Cut the armscyes out of the panel. The edges of each cut supply the
// first ring of its sleeve, including the folds already in the shoulder.
// Pattern coordinates and seam allowances below are in millimetres.
function panel(g, name, material, n, rows, point, cuts, closed=false) {
  const xyz=[], uv=[], color=[], triangles=[]
  const grid=rows.map((row,j)=>Array.from({length:n+1},(_,i)=>{
    if (cuts.some(([x,y,w,h])=>i>x && i<x+w && j>y && j<y+h)) return -1
    const [x,y,z,s,t,c,k]=point(i,row,j)
    xyz.push(x*.001,y*.001,z*.001)
    uv.push(s*.001,t*.001)
    color.push(c.r*k,c.g*k,c.b*k)
    return xyz.length/3-1
  }))
  for (let j=0;j<rows.length-1;j++) for (let i=0;i<n;i++) {
    const a=grid[j][i], b=grid[j][i+1], c=grid[j+1][i], d=grid[j+1][i+1]
    if (min(a,b,c,d)>=0) triangles.push(a,b,c,c,b,d)
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new Float32BufferAttribute(color,3))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  if (closed) {
    const normal=geo.attributes.normal
    for (const row of grid) {
      const a=row[0], b=row[n], values=[]
      for (let k=0;k<3;k++) values.push(normal.getComponent(a,k)+normal.getComponent(b,k))
      normal.setXYZ(a,...values)
      normal.setXYZ(b,...values)
    }
    geo.normalizeNormals()
  }
  mesh(g,material,geo).name=name
  return cuts.map(([x,y,w,h])=>{
    const ring=[]
    const add=(i,j)=>ring.push(xyz.slice(grid[j][i]*3,grid[j][i]*3+3).map(v=>v*1000))
    for(let i=0;i<w;i++) add(x+i,y)
    for(let j=0;j<h;j++) add(x+w,y+j)
    for(let i=0;i<w;i++) add(x+w-i,y+h)
    for(let j=0;j<h;j++) add(x,y+h-j)
    return ring
  })
}

// Turn the fabric under at the cuff. A lengthwise seam passes through the
// smaller, slanted folds where the unsupported elbow relaxes.
function sleeve(g,material,edge,cloth,sections,side=0) {
  const tones=[], count=edge.length
  const arm=sheet(g,material,count,sections.length,(u,v,i,j)=>{
    const a=tau*u-.75*pi, c=cos(a), s=sin(a)
    const [y,x,z,w,d,tilt,length,k=1]=sections[max(0,j-1)]
    const t=length*.001, seam=i===2
    const fold=sin(3*a+3*t+side)+.48*cos(5*a+7*t)+.24*sin(8*a-4*t)
    const elbow=bell(t-.43,.14)*sin(52*t+2.5*s+side)
    const r=1+.088*fold+.064*elbow-(seam ? .052 : 0)
    const rise=6*sin(2*a+3*t)+3*cos(3*a+5*t)+elbow*5
    const p=side ? [201+side*(x-w*s*r*sin(tilt)),y-w*s*r*cos(tilt)+rise,z+side*d*c*r]
      : [x+w*c*r,y+d*s*r*cos(tilt)+rise,z+d*s*r*sin(tilt)]
    const tone=(j ? k : .68)*(seam ? .76 : 1)*(1+.055*fold+.04*elbow)
    tones.push(cloth.r*tone,cloth.g*tone,cloth.b*tone)
    const [px,py,pz]=j ? p : edge[i%count]
    return [px*.001,py*.001,pz*.001,u*(side ? .265 : .353),j ? t : 0]
  },1,1,true)
  arm.geometry.setAttribute('color',new Float32BufferAttribute(tones,3))
  arm.name=side ? 'Gathered sleeve and rib cuff' : 'Set-in sleeve and turned cuff'
}

function coat(leaf) {
  const g=group(leaf,'Charcoal coat · folded over left leaf')
  const cloth=mat('wool',{color:0xffffff,vertexColors:true,side:DoubleSide})
  // The lining rolls across the 20 mm top. The two drops are unequal,
  // with the longer corner pulled down beyond the edge of the door.
  const fall=[0,.016,.042,.081,.119,.126,.156,.19,.23,.27,.31,.36,.425,
    .49,.55,.62,.69,.76,.83,.89,.944,.973,.979,.995,1,1.002,1.005]
  const cap=[[1980.8,19],[1980,12],[1980.7,3],[1979,-2]]
  const rows=[...fall.map(t=>[1,t]).reverse(),...cap.map(([y,z])=>[0,y,z]),
    ...fall.map(t=>[-1,t])]
  const across=[0,.009,.024,...Array.from({length:25},(_,i)=>(i+1)/27),.951,.963,.989,1,1.006,1.013]
  const cut=[17,fall.length-1-10,6,6]
  const [arm]=panel(g,'Wool shell · turned facing',cloth,across.length-1,rows,(i,[side,v,z])=>{
    // Roll the facing and both hems back into the coat, using the last
    // two samples of the pattern to give the exposed edges thickness.
    const u=min(1,across[i]), t=min(1,v), a=tau*u
    const turn=max(0,across[i]-1)*435, hem=max(0,v-1)*1210
    const tip=max(0,(u-.86)/.14)**1.55
    const edge=min(u,1-u), welt=bell(edge-.01,.008)
    const root=134+350*u+2.7*sin(.35*turn), slip=54*tip
    if (!side) return [root,v-slip-.56*turn,z+.036*turn*(10-z),435*across[i],
      10-z,facing,.92+.04*cos(5*a)]
    const inner=side===1, release=1-(1-t)**9
    const pinch=bell(t-.12,.028)
    const trail=sin(4*a+.79*sin(t*5)+.55*t)+.52*cos(7*a-3*t+.3)+.22*sin(11*a+9*t)
    const corner=bell(u-.91,.18), pleat=bell(u-.17-.05*t,.086)
    const drop=(inner?1010:1120)+corner*136+64*u+35*sin(a*2+.2)+17*cos(3*a)
    const x=root+release*((inner?-24:-36)*(1-u)+34*u+9*sin(a+4*t))+t*(36*u-17)
    const y=1975-slip-t*drop+release*(5*trail+8*sin(2*a-t*7))-2.3*sin(.44*hem)
    const roll=inner ? 39+13*trail+29*corner+17*t*t*sin(3*a)+26*pleat
      : 25+6*trail+12*corner+8*u+19*pleat*bell(t-.26,.14)
    // Allow for the hook tip on the wall side, compress against the rail
    // below and turn the leading edge in towards the cabinet opening.
    const hook=bell(x-180,49)*bell(y-1640,74)
    const outside=min(28+.097*x,roll)+21*hook
    const depth=(inner?26:-6)+side*release*((inner?roll:outside)+2*welt-3*pinch)
      +tip*release*(18+39*t)-side*.74*(turn+hem)
    const lapel=1-min(1,max(0,(t-.119)/.007))
    const lining=max(lapel,inner ? min(1,max(0,(u-.951)/.012))*.77 : 0)
    const thread=t===.979 || i===2 || u===.951
    const shade=(thread ? .64 : 1)*(1+.064*trail*release+.09*welt-.095*pinch-.037*(turn+hem))
    return [x,y,depth,435*across[i],-side*(16+v*1210),charcoal.clone().lerp(facing,lining),shade]
  },[cut])

  // Y, X, Z, two radii, tilt of the cross-section, cloth length, tint.
  sleeve(g,cloth,arm,charcoal,[
    [1736,373,109,52,92,.15,23,.87],[1713,378,142,56,85,.45,53],
    [1677,386,163,59,73,.88,98],[1631,392,171,62,63,1.27,151],
    [1562,396,170,61,54,1.47,219],[1489,399,167,60,54,1.56,292],
    [1432,402,166,57,52,1.60,349],[1396,410,169,60,55,1.68,385],
    [1360,415,166,55,51,1.64,421],[1324,416,167,59,53,1.60,457],
    [1281,419,169,56,50,1.58,500],[1226,420,172,56,49,1.53,555],
    [1157,423,175,54,49,1.54,624],[1085,427,173,53,47,1.54,696],
    [1014,432,170,50,46,1.51,767],[961,434,169,49,46,1.49,820],
    [945,435,169,48,45,1.49,836,.72],[941,435,169,50,47,1.49,840],
    [902,436,170,49,46,1.49,879],[897,436,170,47,44,1.49,884,1.13],
    [898,436,170,43,40,1.49,889,.63],[930,436,170,42,39,1.49,921,.49]
  ])
}

function knit(leaf) {
  const g=group(leaf,'Oatmeal knit · right hook')
  const cloth=mat('cotton',{color:0xffffff,vertexColors:true,side:DoubleSide})
  // A bunched neck fans out from the short hanging tape. The front hangs
  // lower, with the knit drawing in again at the doubled waistband.
  const rows=[
    [1459,41,16,-40,.68],[1468,43,18,-40,.87],[1470,48,22,-40,1.1],
    [1464,49,23,-40],[1438,51,25,-41],[1434,51,24,-41,.72],
    [1428,57,30,-43],[1403,76,38,-49],[1373,91,46,-56],
    [1340,96,49,-60],[1305,94,51,-63],[1267,89,50,-65],[1231,86,48,-66],
    [1184,85,47,-65],[1135,84,44,-62],[1070,87,46,-61],
    [1003,90,48,-62],[936,95,50,-64],[876,96,51,-62],
    [823,101,50,-63],[783,101,50,-62],[766,98,47,-61],[758,93,43,-60,.76],
    [752,93,44,-60],[714,92,43,-60],[709,91,42,-60,1.13],
    [708,88,39,-60,.78],[728,86,37,-60,.58]
  ]
  function body(i,[y,w,d,z,k=1],j) {
    const a=tau*i/40, t=(1470-y)/762, c=cos(a), s=sin(a)
    const roll=sin(5*a+2*t+.51*sin(t*6))+.48*cos(8*a-3*t)+.25*sin(13*a+8*t)
    const rib=y<=758 || y>=1434
    const r=1+.115*roll+.047*cos(3*a-9*t)+(rib ? .022*cos(20*a) : 0)
    const x=201-w*s*r+8*sin(6*t)*t
    const h=y+min(1,max(0,t*6-.14))*(5*roll+14*s-9*c*c+8*cos(2*a+4*t))
    const depth=min(-7,z+d*c*r+7*sin(3*a+t*4)*t)
    const length=j<2 ? y-1470 : j===rows.length-1 ? y-708+762 : 1470-y
    return [x,h,depth,i*13,length,oatmeal,k*(1+.072*roll+(rib ? .09*cos(20*a) : 0))]
  }
  const [left,right]=panel(g,'Soft knit · collar and waistband',cloth,40,rows,body,
    [[7,6,6,6],[27,6,6,6]],true)
  for (const side of [-1,1]) {
    const arm=[
      [1324,111,-60,77,34,.08,24,.84],[1302,131,-61,60,37,.43,51],
      [1268,144,-65,47,39,.87,98],[1225,149,-69,42,40,1.35,154],
      [1171,151,-72,41,38,1.56,219],[1107,152,-75,40,39,1.57,283],
      [1048,152,-81,39,38,1.59,342],[1017,150,-88,40,41,1.67,373],
      [985,149,-93,39,38,1.67,405],[952,148,-99,40,38,1.65,438],
      [912,148,-107,38,38,1.58,478],[857,146,-116,38,37,1.57,533],
      [816,142,-123,36,36,1.57,574],[795,140,-125,38,38,1.57,595],
      [780,139,-127,32,33,1.57,610],[775,138,-128,29,29,1.57,615,.77],
      [770,138,-128,30,30,1.57,620,.93],[722,136,-132,29,29,1.57,668,.93],
      [718,136,-132,28,28,1.57,672,1.1],[719,136,-132,25,25,1.57,675,.69],
      [738,136,-132,24,24,1.57,694,.49]
    ]
    for (const row of arm) {
      const t=row[6]/694
      row[0]+=side*36*t
      row[1]+=side*5*sin(t*pi)
      row[2]+=side*21*t
    }
    sleeve(g,cloth,side<0?left:right,oatmeal,arm,side)
  }

  // Tape bears on the shank between the adhesive back and the upturned lip.
  const strap=[[188,1487],[195,1497.6],[198,1499.125],[202,1499.125],[205,1497.6],[212,1487]]
  const ties=[3,37].map((index,k)=>{
    const [x,y,z]=body(index,rows[2],2)
    const [x1,,z1]=body(index+(k ? -1 : 1),rows[2],2)
    const width=5.3/Math.hypot(x1-x,z1-z)
    return u=>{
      const f=.5+(.5-u)*width
      return [(x+f*(x1-x))*.001,y*.001,(z+f*(z1-z))*.001]
    }
  })
  sheet(g,mat('cotton',{color:0xbfae91,side:DoubleSide}),1,strap.length+1,(u,v,i,j)=>{
    if (j===0 || j>strap.length) return ties[j ? 1 : 0](u)
    const [x,y]=strap[j-1]
    return [x*.001,y*.001,(-22.46+5.3*u)*.001]
  },.0053,.094).name='Knitted hanging tape'
}

export function outerwear(parent,id) {
  if (id!=='C') return
  coat(parent.getObjectByName('Wardrobe · left leaf'))
  knit(parent.getObjectByName('Wardrobe · right leaf'))
}
