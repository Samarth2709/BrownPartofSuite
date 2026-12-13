import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { group, mat, mesh, pipe } from '../../kit.js'
import { sheet } from '../../common/forms.js'
import { cloth } from './finishes.js'

const { sin, cos, floor, min, max, abs, hypot, PI } = Math
const cx = .590, cz = 1.295

// Stations in room millimetres: centre, half spread, loft and rise across
// the fold. Each piece has its own local origin inside the nested pile.
function garment(p, name, x, y, z) {
  // Match the vertex buffer precision so compressed folds sit exactly at y=0.
  return group(p, name, x/1000-cx, Math.fround(y/1000), z/1000-cz)
}

function section(rows, v) {
  const t = v*(rows.length-1), i = min(floor(t), rows.length-2), u = t-i
  const a = rows[max(i-1,0)], b = rows[i], c = rows[i+1], d = rows[min(i+2,rows.length-1)]
  return b.map((x,k) => x+u*(c[k]-x)+.5*u*(1-u)*((1-u)*(2*x-a[k]-c[k])+u*(2*c[k]-x-d[k])))
}

// Large panels can pull an area-weighted normal through the narrow return
// of a hem. Relax those corners towards the local face on both sides.
function foldNormals(geo) {
  geo.computeVertexNormals()
  const {position,normal} = geo.attributes, ix = geo.index.array
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  for(let pass=0; pass<2; pass++) for(let i=0; i<ix.length; i+=3) {
    const l = ix[i], r = ix[i+1], t = ix[i+2]
    a.fromBufferAttribute(position,l)
    b.fromBufferAttribute(position,r).sub(a).cross(c.fromBufferAttribute(position,t).sub(a)).normalize()
    a.fromBufferAttribute(normal,l).add(c.fromBufferAttribute(normal,r)).add(c.fromBufferAttribute(normal,t))
    const push = (.45-a.dot(b))*.5
    if(push>0) for(let k=i; k<i+3; k++) {
      a.fromBufferAttribute(normal,ix[k]).addScaledVector(b,push).normalize().toArray(normal.array,ix[k]*3)
    }
  }
}

// Cross sections advance along X or Z. The two faces share the same
// compressed outline but have different slack above and below the fold.
function fold(p, name, material, axis, rows, n, m, slack, phase) {
  const alongX = axis === 'x'
  const pos = [], uv = [], idx = [], stride = n+1
  const origin = p.position, width = rows.reduce((w,r)=>w+2*r[3],0)/rows.length
  const count = stride*(m+1)
  let length = 0
  for(let i=1; i<rows.length; i++) {
    const [x,y,z] = rows[i], a = rows[i-1]
    length += hypot(x-a[0], y-a[1], z-a[2])
  }
  // Extra samples where a thick fold comes down to its narrow edge.
  const inset = (i,k) => i===0 ? 0 : i===k ? 1 : (i-.56)/(k-1.12)
  for(const side of [1,-1]) for(let j=0; j<=m; j++) {
    const v = inset(j,m), b = 2*v-1
    const [x,y,z,w,h,tilt] = section(rows,v)
    for(let i=0; i<=n; i++) {
      const u = inset(i,n), a = u*2-1
      const puff = ((1-a**4)*(1-b**4))**.41
      const pull = 7.9*a+phase+1.55*sin(4*v+phase)+a*b*2.9
      const pleat = sin(pull)+.43*cos(1.92*pull+2*b)+.57*sin(4*a-8*b+phase)
        +.3*sin(11*a+6*b+phase)*cos(9*v+phase)
      const drift = min(7,slack,.095*w)*(.73*sin(3*a+phase)+.35*cos(9*a-2*b))
      const across = w*a*(1-.084*b**8+.035*sin(13*v+phase+a))
      const bend = slack*pleat
      const mid = y+tilt*a-.21*h*(1-puff)
      const high = max(3,mid+1.8+h*puff+bend)
      const low = max(0,min(high-2.5,mid-1.8-h*puff+bend*(1-.44*puff)))
      pos.push((x+(alongX ? drift : -across))/1000-cx-origin.x,
        (side>0 ? high : low)/1000-origin.y,
        (z+(alongX ? across : drift))/1000-cz-origin.z)
      uv.push((u-.5)*(width+side*3)/1000,(v-.5)*(length+side*3)/1000)
    }
  }
  const edge = (a,b) => idx.push(b,a,a+count,b,a+count,b+count)
  for(let j=0; j<m; j++) for(let i=0; i<n; i++) {
    const a = j*stride+i, b = a+stride, c = a+count, d = b+count
    idx.push(a,a+1,b,b,a+1,b+1,c,d,c+1,d,d+1,c+1)
    if(!i) edge(b,a)
    if(!j) edge(a,a+1)
    if(i===n-1) edge(a+1,b+1)
    if(j===m-1) edge(b+1,b)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  foldNormals(geo)
  mesh(p,material,geo).name = name

  // Barycentric attachment keeps the pocket, belt loops and knit bands
  // on the same triangles even where the underlying cloth is gathered.
  return (u,v,rise=0) => {
    const x = u*n, z = v*m, i = min(floor(x),n-1), j = min(floor(z),m-1)
    const a = x-i, b = z-j, k = (j*stride+i)*3, t = stride*3
    const at = l => a+b<=1
      ? pos[l]*(1-a-b)+pos[l+3]*a+pos[l+t]*b
      : pos[l+t+3]*(a+b-1)+pos[l+3]*(1-b)+pos[l+t]*(1-a)
    return [at(k),at(k+1)+rise/1000,at(k+2)]
  }
}

function band(p, surface, material, start, end, n=12, m=2) {
  sheet(p,material,n,m,(u,v)=>surface(u,start+(end-start)*v,1.3+1.5*sin(PI*v)),
    .17,.032).name = 'Turned fabric band'
}

function welt(p, material, path, n, radius=1) {
  const points = Array.from({length:n+1},(_,i)=>path(i/n))
  pipe(p,material,points,radius/1000,n,4).name = 'Raised seam'
}

function jeans(p) {
  const g = garment(p,'Washed blue jeans',544,96,1227)
  const blue = mat('denim',{color:0x3e5676}), worn = mat('denim',{color:0x516888})
  const thread = cloth(0x98988f)
  const indigo = mat('denim',{color:0x252d41})
  fold(g,'Leg tucked beneath the seat',indigo,'z',[
    [481,36,1070,72,31,4], [477,45,1180,112,55,6], [459,34,1300,117,41,0],
    [454,24,1430,123,31,-6], [488,17,1537,89,27,3], [510,11,1606,40,12,-5]
  ],8,12,6,2)
  const leg = fold(g,'Twisted trouser leg',blue,'z',[
    [757,25,985,39,17,14], [740,23,1021,61,25,18], [705,28,1123,71,33,15],
    [714,27,1229,93,38,3], [747,16,1324,99,23,-6], [723,10,1382,81,13,5]
  ],10,12,6,1)
  band(g,leg,indigo,0,1/12,10,1)
  band(g,leg,worn,1/12,2/12,10,1)
  welt(g,thread,u=>leg(u,.125,3),12,1.2)
  welt(g,blue,u=>leg(u,0,0),12,2.7)
  const seat = fold(g,'Denim seat folded back at the waist',blue,'x',[
    [395,155,1222,125,55,-19], [431,158,1212,129,76,-17], [473,125,1216,139,76,-22],
    [512,109,1211,157,73,-12], [555,81,1224,165,81,4], [598,53,1230,142,53,8],
    [630,32,1239,100,30,4]
  ],18,16,7.8,2.6)
  band(g,seat,worn,3/16,6/16,18,3)
  const line = cloth(0x71869c)
  for(const v of [.2,.365,.445]) welt(g,line,u=>seat(u,v,2.5),18,1.4)
  welt(g,line,t=>seat(.47-.26*t,.37+.6*t,1.6),18,2.1)
  const loop = (u,v)=>seat(.478+.057*u-.049*v,.157+.243*v,3+7*sin(PI*v))
  sheet(g,worn,3,8,loop,.014,.056).name = 'Centre belt loop'
  for(const u of [0,1]) welt(g,line,v=>loop(u,v),8,1.2)
  const pocket = (u,v) => seat(.482+.394*u-.072*v,.496+.056*u+(.286+.096*(1-abs(2*u-1)))*v,
    2.2+3.1*sin(PI*u)*(1-v))
  sheet(g,mat('denim',{color:0x465f7d}),10,8,pocket,.14,.128).name = 'Five-sided back pocket'
  for(const v of [0,.08]) welt(g,thread,u=>pocket(u,v),12,1.35)
  for(const u of [0,1]) welt(g,line,v=>pocket(u,v),10,1)
  welt(g,line,u=>pocket(u,1),12,1)
}

function sweatshirt(p) {
  const g = garment(p,'Bunched dove gray sweatshirt',409,214,1296)
  const fleece = cloth(0xbdbcc0,'fleece'), rib = cloth(0xa6a5ab,'knit')
  fold(g,'Pullover gathered against the wall',fleece,'z',[
    [377,189,1101,40,52,11], [377,218,1155,56,113,19], [385,215,1216,61,126,21],
    [382,174,1294,60,113,-6], [392,145,1360,72,111,-5], [381,108,1448,61,83,26],
    [385,49,1552,42,39,11]
  ],14,18,10.6,3.7)
  const sleeve = fold(g,'Turned sleeve falling towards the door',cloth(0xcac9cb),'z',[
    [406,277,1121,29,21,7], [410,300,1175,46,23,13], [415,296,1235,45,20,10],
    [409,261,1302,64,28,23], [431,242,1355,54,18,22], [416,209,1416,53,29,21],
    [423,144,1474,37,20,15], [411,116,1550,48,12,23]
  ],12,16,9.4,1.1)
  band(g,sleeve,rib,0,.125)
  welt(g,rib,t=>sleeve(.16+.12*sin(4*t),.07+.89*t,1.4),22,1.6)
  fold(g,'Folded underside of sleeve',rib,'z',[
    [435,252,1234,23,9,8], [434,238,1275,28,24,19], [449,218,1322,36,24,10],
    [459,183,1390,44,23,-3], [471,136,1480,41,18,3]
  ],10,11,9.2,4.2)
}

function darks(p) {
  const g = garment(p,'Charcoal warm-up pants',502,121,1460)
  const dark = cloth(0x282d39,'knit'), ash = cloth(0x64646e), trim = cloth(0x81818a)
  const leg = fold(g,'Twisted charcoal jersey',dark,'x',[
    [402,112,1415,77,43,-15], [460,140,1441,92,75,-37], [523,113,1467,83,66,-29],
    [567,98,1441,72,60,-15], [611,74,1424,71,47,7], [668,43,1398,64,36,10]
  ],10,14,9,5)
  for(const t of [.285,.327,.61,.65]) band(g,leg,ash,t,t+.022,10,1)
  const hem = fold(g,'Inside-out cuff at the door',ash,'z',[
    [542,95,1474,30,16,-22], [550,115,1518,50,23,-13],
    [567,85,1557,43,22,20], [558,42,1587,41,13,6]
  ],10,10,8,2)
  welt(g,trim,t=>hem(.12,t,1.5),12,1.6)
  const turn = fold(g,'Loose folded cuff',ash,'x',[
    [479,178,1354,32,19,14], [521,196,1382,46,19,12], [553,178,1380,45,31,11],
    [595,161,1355,41,22,-8], [619,150,1353,49,23,20], [637,122,1345,30,14,10]
  ],10,12,10.2,2.7)
  welt(g,trim,t=>turn(.27,t,1.2),14,1.4)
}

function whites(p) {
  const g = garment(p,'Crumpled white T-shirt',640,107,1340)
  const white = cloth(0xf3f1ee)
  fold(g,'Cotton under the rolled cuffs',white,'x',[
    [486,175,1308,22,13,-3], [523,191,1327,25,24,2], [580,151,1348,32,28,-14],
    [622,113,1361,53,40,-10], [672,104,1336,78,59,-8], [713,70,1335,69,43,14],
    [761,49,1330,48,23,4]
  ],12,16,6.1,.3)
  fold(g,'Folded short sleeve',white,'z',[
    [688,94,1257,44,17,0], [671,126,1315,47,30,8], [680,119,1379,48,18,15],
    [633,72,1433,44,27,7], [609,56,1487,34,22,3]
  ],10,10,6.5,3.2)
}

function socks(p) {
  const coal = cloth(0x222129,'knit')
  const black = garment(p,'Black sock with green band',686,30,1504)
  const ankle = fold(black,'Gathered black knit',coal,'z',[
    [676,32,1371,30,21,12], [659,37,1443,39,40,2], [661,31,1512,29,27,-4],
    [670,18,1552,41,24,4], [687,13,1606,24,15,1]
  ],8,12,5.1,.8)
  band(black,ankle,cloth(0x3f9284,'knit'),.502,.577,8,2)
  const gray = garment(p,'Pale gray ankle sock',787,19,1489)
  fold(gray,'Toe peeking out onto the floor',cloth(0xd1cfd2,'knit'),'x',[
    [696,15,1481,29,17,-2], [742,16,1480,45,20,9], [781,12,1487,39,19,-8],
    [813,7,1501,54,8,-2], [855,6,1503,44,6,-1]
  ],8,9,3.7,2)
  const white = garment(p,'Loose white crew sock',803,22,1120)
  const foot = fold(white,'Twisted cotton sock',cloth(0xf1f0ed,'knit'),'z',[
    [789,14,1020,14,9,-4], [810,18,1054,29,20,1], [830,11,1099,26,12,-5],
    [802,38,1169,25,14,16], [795,51,1221,29,20,10], [816,39,1291,30,17,11]
  ],8,14,4.6,3)
  band(white,foot,cloth(0xd8d8d6),12/14,1,8)
}

function shorts(p) {
  const g = garment(p,'Black shorts with pale elastic',765,46,1253)
  const dark = cloth(0x20202a), pale = cloth(0xc2c2c2,'knit')
  const body = fold(g,'Cotton shorts over denim',dark,'z',[
    [747,51,1087,26,23,6], [739,62,1155,59,33,12], [757,54,1235,67,45,12],
    [785,45,1316,64,32,23], [799,21,1393,54,29,16], [821,12,1432,30,11,-9]
  ],10,14,6.7,4)
  const elastic = (u,v)=>body(.1+.2*u,(2+10*v)/14,1.3)
  sheet(g,pale,2,10,elastic,.033,.24).name = 'Rucked elastic waistband'
  for(const u of [0,1]) welt(g,dark,v=>elastic(u,v),10,1.4)
  for(const t of [.29,.345,.68,.735]) {
    sheet(g,dark,2,1,(u,v)=>body(.1+.2*u,t+v*.019,2.3),.033,.006).name = 'Woven stripe'
  }
}

function heather(p) {
  const g = garment(p,'Heather gray jersey top',731,77,1328)
  const knit = cloth(0xaaa9ab,'knit'), edge = cloth(0x949398)
  const sleeve = fold(g,'Soft rolled sleeve across the socks',knit,'z',[
    [743,76,1351,39,24,15], [769,64,1425,58,44,20], [741,53,1497,47,46,2],
    [738,33,1556,52,36,-12], [725,17,1594,23,11,2]
  ],12,14,9.1,1.5)
  band(g,sleeve,edge,10/14,12/14)
  welt(g,knit,u=>sleeve(.08+.84*u,12/14,1.5),18,1)
  const shirt = fold(g,'Long diagonal folds spilling onto the floor',knit,'z',[
    [690,45,1055,26,16,-4], [691,78,1100,46,29,-2], [696,80,1151,56,24,17],
    [719,112,1201,56,40,21], [736,97,1268,66,52,26], [764,77,1325,62,33,15],
    [795,65,1375,58,28,8], [810,36,1433,40,26,16], [805,18,1481,37,14,12]
  ],14,22,11.3,4.7)
  welt(g,edge,t=>shirt(.139+.07*cos(6*t),t,1.3),24,1.6)
  const lap = fold(g,'Curl of the jersey hem',cloth(0xb5b4b6,'knit'),'z',[
    [704,103,1129,18,7,4], [700,120,1186,28,24,17], [701,151,1226,27,12,9],
    [740,128,1295,38,15,-8], [754,98,1340,33,11,-7], [786,73,1407,27,10,5]
  ],10,14,7.5,1)
  welt(g,edge,t=>lap(.73,t,1.1),16,1.3)
}

export function looseClothes(p) {
  const pile = group(p,'Laundry on the floor beside the wardrobe',cx,0,cz)
  jeans(pile)
  sweatshirt(pile)
  darks(pile)
  whites(pile)
  socks(pile)
  shorts(pile)
  heather(pile)
  return pile
}
