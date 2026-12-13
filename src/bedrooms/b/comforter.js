import { BufferGeometry, Float32BufferAttribute } from 'three'
import { group, mesh } from '../../kit.js'
import { cloth } from './finishes.js'

// Dimensions below are in mm, with the mattress surface as the zero plane.
// The section coordinates turn back on themselves inside the larger folds.
const { min, max, cos, sin, exp, PI } = Math
const blend = (a, b, t) => a + t * (b - a)
const bell = (x, w) => exp(-((x / w) ** 2))
function ease(a) {
  const t = min(1, max(0, a))
  return t * t * (3 - 2 * t)
}

// A cubic control cage along the fold, periodic around each section.
// Interpolate the cage once per row, then sample each span of its outline.
function basis(t) {
  const s = 1 - t
  return [s**3 / 6, (4 - 6*t*t + 3*t**3) / 6, (4 - 6*s*s + 3*s**3) / 6, t**3 / 6]
}
function section(rows, v) {
  const t = 1 + v * (rows.length - 3), i = Math.floor(t)
  const [a,b,c,d] = basis(t-i)
  const p = rows[i-1], q = rows[i]
  const r = rows[i+1], s = rows[i+2] ?? r
  return q.map((x,j) => a*p[j] + b*x + c*r[j] + d*s[j])
}

// Keep a continuous weave round each tuck. Only the UV cut duplicates the
// boundary vertices. The two ends taper to single vertices inside the hems.
function clothMesh(parent, name, fabric) {
  const positions = [], uv = [], faces = [], cuts = [], colors = []
  function sweep(n, steps, profile, drape) {
    const first = positions.length / 3
    const vertex = ([x,y,z,tone=1],u,v) => {
      positions.push(x*.001,(z>=-328 ? max(y,0) : y)*.001,z*.001)
      uv.push(u*.0015,v*.0015)
      colors.push(tone,tone,tone)
    }
    let length = 0, last
    for (let j=0; j<=steps; j++) {
      const v = j/steps, [s,...ring] = profile(v,j)
      const count = ring.length/2
      const start = positions.length / 3
      if (j) length += Math.abs(s-last)
      last = s
      if (j===0 || j===steps) {
        vertex(drape(ring[0],ring[1],s,0,v),0,length)
        if (j) for (let i=start-n-1; i<start-1; i++) faces.push(i,i+1,start)
        continue
      }
      let distance = 0, prev
      for (let i=0; i<=n; i++) {
        const u = (i%n)*count/n, k = Math.floor(u)
        const b = basis(u-k)
        let x = 0, y = 0
        for (let l=0; l<4; l++) {
          const a = 2*((k+l-1+count)%count)
          x += b[l]*ring[a]
          y += b[l]*ring[a+1]
        }
        const p = drape(x,y,s,u,v)
        if (i) distance += Math.hypot(p[0]-prev[0],p[1]-prev[1],p[2]-prev[2])
        prev = p
        vertex(p,distance,length)
        if (!i) continue
        const a = start+i-1, f = a-n-1
        if (j===1) faces.push(first,a+1,a)
        else faces.push(f,f+1,a, a,f+1,a+1)
      }
      cuts.push([start,start+n])
    }
  }
  function finish() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(positions,3))
    g.setAttribute('uv', new Float32BufferAttribute(uv,2))
    g.setIndex(faces)
    g.computeVertexNormals()
    const normal = g.attributes.normal
    for (const [i,j] of cuts) {
      const a = normal.getX(i)+normal.getX(j), b = normal.getY(i)+normal.getY(j)
      const c = normal.getZ(i)+normal.getZ(j), d = Math.hypot(a,b,c)
      normal.setXYZ(i,a/d,b/d,c/d)
      normal.setXYZ(j,a/d,b/d,c/d)
    }
    const stock=fabric.clone()
    stock.vertexColors=true
    g.setAttribute('color',new Float32BufferAttribute(colors,3))
    mesh(parent,stock,g).name = name
  }
  return { sweep, finish }
}

// Starting under the rumpled throw, the lighter stitched quilt traverses
// the mattress obliquely, rounds the rail, then falls in three loose pleats.
// X across the quilt, depth measured normal to the bend.
const spread = [
  172,0, 52,-1, 7,4, -15,17, -23,33, 7,40, 69,41, 98,53,
  55,62, 5,49, -9,71, 11,100, 68,112, 121,119, 168,114, 195,97,
  200,67, 185,52, 210,62, 230,96, 276,102, 311,79, 330,49, 318,10,
  286,0, 217,0
]
const folded = [
  165,0, 86,-2, 26,5, -19,27, -20,72, -8,59, 27,39, 73,51,
  34,69, 15,82, 45,97, 81,108, 106,111, 133,148, 146,141, 130,107,
  112,85, 138,69, 161,98, 166,129, 180,139, 215,116, 242,88, 248,37,
  242,11, 212,-1
]
const hanging = [
  159,-5, 83,-13, 27,-7, -5,17, -22,96, -10,78, 11,35, 59,39,
  25,59, 14,87, 41,111, 71,84, 87,105, 95,136, 111,140, 113,110,
  85,64, 124,44, 138,94, 132,125, 151,152, 190,127, 224,84, 236,34,
  222,9, 204,0
]
// The last seam squeezes the batting flat. Keep the knot order of
// the tucked sections so that the narrow leaves close without crossing.
const bound = [
  157,12, 79,13, 31,14, 9,19, 10,36, 19,40, 38,42, 51,45,
  56,57, 58,69, 72,78, 95,81, 110,87, 124,91, 136,92, 143,90,
  148,89, 155,89, 172,91, 193,91, 211,88, 237,79, 249,60, 248,39,
  232,19, 204,13
]
const stitches = [-343,-63,185,379]

function quilt(batch) {
  // Concentrate samples at the narrow compressed stitch lines.
  const rows = [-714,-709,-700]
  for (let s=-685; s<541; s+=13)
    if (!stitches.some(c=>Math.abs(c-s)<12)) rows.push(s)
  for (const c of stitches) rows.push(c-8,c-3,c,c+3,c+8)
  rows.push(548,557,565,572,578,582,585)
  rows.sort((a,b)=>a-b)
  batch.sweep(104,rows.length-1, (v,j) => {
    const s = rows[j]
    const bend = ease((s+274)/475), fall = ease((s-154)/368)
    const weight = Math.sqrt(ease((s+714)/124) * ease((585-s)/45))
    const turn = ease((s-446)/117) + ease((-s-560)/137)
    const ring = spread.map((q,i)=>{
      const p = blend(blend(q,folded[i],bend),hanging[i],fall)
      const c = i%2 ? 39 : 120
      return c + weight*(blend(p,bound[i],turn)-c)
    })
    return [s,...ring]
  }, (a,b,s,u) => {
    const fall = ease((s-56)/470)
    const free = ease((b-1)/38), hem = ease((s-297)/291)
    const side = ease((115-a)/93)
    const slack = ease((s+714)/148)*ease((585-s)/116)
    const seam = stitches.reduce((f,c)=>f+bell(s-c,3.8),0)
    const puckers = .83+.17*cos(.16*a+.054*b)+.15*sin(.155*b-.039*a)
    const welt = bell(u-21.5,.21) + bell(u-4,.23)
    const pinch = a-205 + 7*sin(.024*s) + 28*fall
    const join = bell(pinch,9.2) * ease((b-60)/28)
    const gather = bell(s+27,.37*a+72) + .54*bell(s-317,142)
    const crease = 6*sin(.098*a+.055*s+1.9*sin(.019*s)) +
      3.7*cos(.143*a-.112*s+.5*sin(.06*a)) + 2.3*sin(.19*a+.19*s)
    const loft = .93+.08*bell(s+193,190)-.12*ease((-s-184)/257) + .047*sin(.024*s+.015*a)
    const creases = -9*bell(a-65+.35*s,18)*bell(s+115,149)
      - 13*bell(a-109+.2*(s-76),18)*bell(s-76,72)
      - 9*bell(a-182-.067*(s-300),12)*bell(s-406,185)
      - 6*bell(a-99-.19*(s-315),9)*bell(s-285,98)
      - 9*bell(a-65+.11*(s-201),12)*bell(s-252,141)
      - 13*bell(a-59-.56*(s+301),17)*bell(s+279,92)
      - 6*bell(a-158+.38*(s+223),9)*bell(s+231,97)
      - 6*bell(a-62+.71*(s+29),15)*bell(s+29,90)
      - 4*bell(a-93-.3*(s+381),12)*bell(s+366,59)
    // Edge binding and a compressed channel just inside the piping.
    const binding = 3.5*bell(u-13.6,.35) - 4.8*bell(u-12.85,.37)
      + 3*bell(u-20.9,.34) - 4*welt
    const n = b*loft + free*slack*(3.8*sin(.039*a-.017*s) + 3.2*cos(.01*s+.049*a) + creases + binding
      + (side*gather*.78+.18)*crease - 7.8*seam*puckers - 7*join - 9*bell(a-82+.42*s,28)*bell(s,150))
    // The narrow crease beside the binding propagates down the outer leaf.
    const pinchSide = 10*bell(b-85+.09*(s-247),13)*bell(s-414,186)
      + 5*bell(b-107+.018*s,9)*bell(s-258,92) + 4*bell(b-45-.2*(s-398),7)*bell(s-409,79)
      + 6*bell(b-81-.21*(s-131),11)*bell(s-116,99)
    // Under the turned edge the two outer panels pull in opposite
    // directions. The cross stitches compress the sides as well as the face.
    const outside = ease((a-178)/54), inside = ease((48-a)/41)
    const draw = (inside-outside)*slack*(6.2*seam*puckers + 3.4*welt)
    const hollow = 11*bell(b-52-.057*(s-273)+6*sin(.026*s),13)*bell(s-274,192)
      + 7*bell(b-34+.105*(s-364),10)*bell(s-340,97)
      + 9*bell(b-67+.18*(s-470),14)*bell(s-472,76)
    const x = 188 + .54*min(s,0) + .21*max(s,0) - .15*max(s-221,0) + a
      + 19*fall + 4*sin(.012*s+.7) + 5*free*sin(.014*s+.011*a)
      - ease((a-170)/33)*slack*pinchSide + 5*hem*side + 84*ease((-s-439)/208) + slack*side*(.26*crease-6*bell(s-275,65))
      + draw - outside*slack*hollow
    const l = s + 16*sin(.014*a-.005*s) + 11*cos(.023*a+.006*s)
      + 10*hem - 28*hem*ease((199-a)/211) + 5*hem*sin(.053*a+.014*b)
      + slack*(1.8*sin(.049*a+.022*s)+2.6*cos(.063*b-.039*a))
    const q = min(1,max(0,l/205))*PI/2
    const y = -40 + (40+n)*cos(q) - max(l-205,0)
    const z = -328 - (40+n)*sin(q) - min(l,0)
    // The bottom twists towards the head of the bed. The free panel
    // folds onto the shag, while the shorter inner fold hangs clear.
    const drop = max(0,-y-65)
    const relax = ease(drop/350)
    const drag = ease((drop-172)/195)
    const ruffle = relax*slack*(6.5*sin(.083*x)+4.6*sin(.125*x+.02*l))
    const end = y-drop*.65+ruffle+drag*max(0,155-a)*.44
    const lean = 8*relax+65*drag+fall*7*sin(.016*s+.01*b)
    const twist = relax*(16+9*cos(.096*x))+drag*(21+.17*(a-130))
    // A thin inside corner opens out beside the daypack. It is part of
    // the same closed return as the denser, stitched outer panel.
    const tip = bell(s-443,68)*bell(u-3.5,1.62)
    const tone = 1-slack*(.22*seam*puckers+.18*welt+.11*join)
    return [x+lean-99*tip,max(-645,end-33*tip),z-twist+16*tip,tone]
  })
}

// The first and last rows are the centres of the closed ends. Reflect
// the next ring about each of those centres for a rounded termination.
function cage(rows) {
  const rings = rows.slice()
  for (const i of [0,rows.length-1]) {
    const [s,x,y] = rows[i]
    rings[i] = [s,...rows[1].slice(1).map((_,k)=>k%2 ? y : x)]
  }
  const reflect = (a,b) => a.map((c,i)=>i ? 2*c-b[i] : c)
  rings.unshift(reflect(rings[0],rings[1]))
  rings.push(reflect(rings.at(-1),rings.at(-2)))
  return v => section(rings,v)
}

// Sections from the wall towards the aisle. The long valleys fan out from
// the gathered toe and disappear inside the overhanging edge of the curl.
const gathers = [
  [551,780,85],
  [547, 796,19, 718,22, 687,36, 677,60, 677,77,
    688,100, 700,117, 716,124, 725,130, 749,137, 770,139, 778,139, 794,140, 813,139,
    835,134, 849,125, 860,120, 868,111, 872,103, 877,97, 881,84,
    880,56, 866,35, 846,23],
  [470, 770,0, 565,0, 517,47, 512,76, 475,90,
    453,162, 484,195, 528,189, 536,218, 563,228, 584,233, 607,215, 615,231, 659,242,
    693,219, 714,248, 770,268, 816,253, 873,225, 907,170, 931,153,
    943,90, 932,12, 899,-2],
  [324, 763,1, 551,-1, 451,14, 433,51, 454,98,
    428,134, 411,181, 463,202, 508,208, 523,226, 567,259, 597,230, 607,262, 671,279,
    704,263, 741,293, 802,285, 856,249, 879,160, 887,113, 930,100,
    960,48, 908,12, 879,-1],
  [212, 695,0, 537,0, 417,5, 441,57, 402,82,
    414,128, 394,190, 443,229, 466,202, 482,228, 517,248, 560,203, 554,246, 622,262,
    650,232, 669,261, 742,265, 783,207, 800,151, 832,132, 893,105,
    854,58, 855,8, 794,-1],
  [134, 602,0, 473,-1, 416,30, 450,60, 395,65,
    363,106, 390,196, 413,216, 431,158, 449,216, 487,232, 525,176, 518,230, 560,237,
    608,181, 621,230, 690,236, 660,190, 736,238, 775,196, 793,142,
    828,67, 774,13, 723,0],
  [81, 591,0, 465,0, 391,17, 381,47, 420,72,
    345,97, 366,149, 395,158, 422,142, 430,171, 465,192, 488,132, 503,201, 558,218,
    562,146, 586,245, 630,217, 633,166, 706,243, 756,178, 701,145,
    819,76, 715,17, 668,0],
  [30, 503,0, 407,-1, 359,13, 386,30, 367,51,
    330,99, 354,128, 370,129, 401,88, 402,119, 418,136, 443,123, 453,175, 510,177,
    535,105, 580,185, 615,163, 626,142, 683,157, 677,81, 630,28,
    768,61, 698,7, 645,0],
  [-23, 511,0, 420,0, 378,22, 388,31, 341,51,
    307,63, 340,102, 373,92, 373,68, 378,117, 415,113, 438,85, 478,133, 538,119,
    508,66, 555,122, 566,110, 533,73, 652,105, 612,63, 554,16,
    692,54, 676,5, 608,-1],
  [-86, 453,0, 391,0, 362,11, 369,17, 341,20,
    325,57, 353,66, 362,62, 366,44, 384,74, 409,77, 411,45, 440,97, 466,90,
    458,49, 495,106, 523,66, 486,26, 574,81, 605,59, 512,14,
    631,38, 603,4, 560,0],
  [-127, 457,0, 415,0, 370,1, 362,12, 350,20,
    346,45, 374,41, 382,50, 387,32, 396,41, 409,56, 421,24, 428,54, 445,55,
    458,24, 474,58, 511,54, 471,19, 527,52, 551,28, 492,17,
    560,17, 544,0, 510,0],
  [-152, 427,0, 410,0, 401,0, 393,2, 387,5,
    383,7, 379,14, 386,19, 392,21, 401,22, 410,27, 416,25, 422,28, 434,29,
    441,27, 454,27, 464,25, 470,22, 476,21, 480,15, 479,9,
    475,5, 464,1, 452,0],
  [-153,423,11]
]

function pool(batch) {
  batch.sweep(96,73,cage(gathers),(x,y,z,u) => {
    const front = ease((197-z)/167), relief = ease(y/37)
    const pinch = x-430-.62*(z+62) + 19*cos(.039*z)
    const dx = relief*(5*sin(.032*z+.011*y)+3*sin(.075*z-.036*x)
      + 5*cos(.038*x-.017*y) - 13*bell(pinch,40)*front)
    const pull = x - .45*z + 11*sin(.05*z)
    // The fan of folds tightens into short, deep darts where the fleece
    // meets the sheet. Their valleys continue underneath the turned edge.
    const dart = bell(u-8.4-.34*sin(z*.026),.39)*bell(z-84,135)
      + bell(u-11.15+.25*sin(z*.021),.44)*bell(z-44,125)
      + bell(u-14.22+.43*cos(z*.019),.58)*bell(z-12,163)
      + bell(u-17.3+.36*cos(z*.037),.41)*bell(z+12,87)
    const dy = relief*(4*sin(.061*x-.015*z+.6*sin(.043*z))
      - 12*bell(pull-397,17)*bell(z+67,64)
      - 13*bell(pull-486,15)*bell(z+42,62)
      - 10*bell(pull-535,12)*bell(z+93,33)
      - 15*bell(pull-588,14)*bell(z-50,59)
      - 9*bell(pull-643,17)*bell(z-62,71)
      + 2*cos(.098*x+.05*z) - front*16*bell(pinch-42,21)*bell(z+55,75)
      - 16*dart)
    const dz = 6*sin(.027*x+.015*y) + 3*cos(.036*x+.047*y) + 6*sin(.018*z+.015*x)
      + 31*bell(x-407,110)*ease((y-96)/61)
    return [x+dx,y*1.103+dy,z+dz+relief*8*dart,1-.14*dart]
  })
}

// X, followed by (Z, height) pairs. The return on the underside leaves a
// narrow shadow beneath the rolled lip. Its low end is folded under twice.
const turnover = [
  [298,263,92],
  [302, 239,61, 212,63, 198,76, 186,95, 195,106, 212,114,
    224,117, 247,124, 266,131, 292,128, 315,102, 316,79,
    310,66, 292,61, 267,61, 253,60],
  [335, 193,73, 133,54, 125,92, 93,143, 100,154, 122,161,
    143,158, 230,206, 314,222, 345,166, 388,123, 392,78,
    371,40, 298,23, 224,29, 175,46],
  [390, 174,157, 118,148, 64,129, 40,151, 42,164, 62,169,
    130,212, 178,250, 309,249, 393,217, 435,157, 408,77,
    343,23, 240,42, 154,60, 125,82],
  [445, 169,195, 105,173, 62,172, 41,180, 42,191, 55,191,
    95,221, 218,270, 347,269, 406,241, 451,171, 411,89,
    368,34, 259,52, 202,106, 172,110],
  [557, 206,201, 120,209, 89,190, 59,197, 56,213, 75,214,
    120,240, 211,277, 310,287, 414,278, 472,211, 481,150,
    439,92, 350,94, 294,118, 250,168],
  [669, 195,225, 155,229, 92,217, 61,222, 63,239, 77,240,
    111,268, 179,303, 263,326, 395,305, 478,244, 495,190,
    448,110, 361,115, 314,151, 253,186],
  [756, 202,201, 134,206, 86,194, 47,201, 52,218, 62,217,
    102,259, 190,309, 282,332, 397,314, 429,244, 429,193,
    398,155, 302,131, 278,165, 255,197],
  [829, 188,114, 167,94, 113,110, 101,123, 100,143, 113,152,
    118,193, 154,269, 270,302, 369,293, 455,231, 436,140,
    381,59, 279,58, 242,76, 237,94],
  [888, 204,54, 181,47, 164,52, 158,69, 155,84, 170,105,
    167,152, 224,238, 322,240, 381,194, 416,109, 414,71,
    364,28, 299,18, 234,19, 221,36],
  [914, 253,36, 230,40, 217,53, 213,71, 217,84, 222,100,
    241,120, 270,131, 299,130, 334,109, 349,87, 348,68,
    336,48, 323,37, 284,33, 265,33],
  [916,270,71]
]

function curl(batch) {
  batch.sweep(72,66,cage(turnover),(z,y,x,u) => {
    const lift = ease(y/70)
    const ledge = z - 110 - .26*(x-355)
    const compression = bell(x-365,113)
    const lip = ease((181-z)/93)
    // Follow the rolled edge itself for the binding, including where
    // it doubles back and dives into the crumpled foot of the blanket.
    const stitch = bell(u-4.91-.06*sin(x*.08),.205)*bell(x-605,302)
    const ribbon = bell(u-4,.72)*bell(x-593,276)
    const dx = lift*(8*sin(.028*z+.023*y) + 5*cos(.056*y-.016*z) +
      compression*(8*cos(.07*y+.019*z) - 12*bell(z-196+.81*(y-110),28)))
    const dy = lift*(7*cos(.023*x+.022*z) + 3.1*sin(.068*x-.021*z)
      - 10*bell(z-87-.15*(x-564),17)*bell(x-564,114)
      + compression*(6*sin(.061*y+.027*z)-10*bell(y-84+.48*(x-431),22))
      - 11*bell(x-695+.44*(z-230),21)*bell(z-304,97)
      - 13*bell(ledge,22)*bell(x-655,193) - 6*bell(ledge-38,15)*bell(x-734,140)
      - 12*bell(z-68+.21*(x-466),19)*bell(x-450,71)
      - 4*stitch + ribbon*(1.8*sin(.088*x)+2.5*cos(.054*x))
      - 12*bell(z-179-.27*(x-655),20)*bell(x-619,128))
    const dz = lift*(6*cos(.015*x-.021*y) + lip*(3*cos(.036*x)-17*bell(x-526,170) +
      7*bell(x-485-1.2*(y-176),24) + 9*bell(x-777+.34*(y-190),16)))
    return [x+dx,y+dy+.134*y,z+dz+4*stitch-2.4*ribbon,1-.18*stitch+.05*ribbon]
  })
}

// The broad S fold that sits across the visible quilting at the foot.
const train = [
  [-130,225,34],
  [-125, 204,18, 183,23, 181,41, 198,52, 211,57, 216,57, 221,58, 229,60,
    236,57, 244,50, 255,43, 257,37, 258,28, 253,20, 244,15, 231,12, 222,12],
  [-97, 172,0, 104,13, 129,62, 111,118, 153,127, 189,106, 185,119, 201,134,
    239,150, 230,121, 289,131, 331,96, 273,73, 346,56, 301,6, 241,0, 215,0],
  [-54, 131,0, 48,13, 60,73, 75,153, 98,155, 115,76, 159,158, 188,163,
    211,120, 239,175, 264,137, 313,121, 267,74, 377,84, 329,2, 255,0, 216,0],
  [-5, 169,4, 53,47, -20,96, 30,131, 68,134, 124,104, 155,157, 225,197,
    227,126, 284,148, 333,115, 395,101, 342,63, 416,62, 340,18, 290,3, 221,1],
  [51, 100,37, -8,67, -39,101, -1,133, 51,139, 96,74, 154,165, 232,146,
    203,122, 246,146, 276,115, 323,112, 310,76, 414,98, 359,16, 269,0, 178,14],
  [156, 35,44, -58,67, -84,111, -33,147, 37,144, 72,90, 99,158, 138,138,
    106,111, 196,148, 247,94, 303,135, 263,80, 334,74, 286,10, 202,0, 119,1],
  [247, 2,19, -71,33, -107,115, -75,138, -1,141, 41,73, 37,147, 78,153,
    93,97, 140,167, 225,109, 283,166, 257,86, 318,53, 192,1, 94,6, 76,3],
  [323, -29,0, -125,8, -127,66, -86,101, -32,130, -11,64, -12,132, 21,170,
    78,112, 112,191, 190,158, 252,176, 237,115, 250,43, 173,4, 97,0, 31,3],
  [389, 23,1, -91,2, -108,36, -82,79, -32,86, -14,39, 31,132, 43,91,
    92,97, 124,134, 171,96, 182,124, 191,68, 182,13, 128,0, 94,0, 54,0],
  [426, 36,11, -11,12, -13,23, -2,38, 24,51, 34,56, 47,60, 67,62,
    78,60, 99,57, 113,48, 119,42, 127,36, 118,23, 100,8, 85,6, 64,8],
  [431,52,34]
]

// Crushed heap against the wall. This end reverses direction at the pinch.
const rake = [
  [-52,339,30],
  [-40, 313,13, 297,23, 303,42, 321,45, 348,56, 361,51, 375,41,
    388,36, 398,20, 380,7, 349,6, 332,8],
  [41, 311,0, 235,52, 272,115, 354,118, 427,151, 474,119, 386,90,
    503,99, 478,66, 530,7, 423,0, 354,0],
  [107, 292,-1, 213,82, 329,90, 245,148, 383,175, 489,139, 419,93,
    559,124, 488,33, 604,82, 509,1, 393,0],
  [174, 250,0, 199,79, 286,62, 303,171, 370,163, 431,123, 384,90,
    545,190, 485,63, 621,109, 589,0, 450,-1],
  [227, 321,0, 232,31, 342,91, 269,162, 346,183, 413,135, 410,61,
    474,180, 502,106, 588,203, 635,15, 478,-1],
  [278, 346,0, 299,30, 405,82, 322,157, 388,158, 464,237, 480,77,
    507,205, 547,147, 562,197, 626,16, 499,-1],
  [312, 387,0, 363,57, 391,103, 355,127, 413,149, 445,189, 481,48,
    503,203, 552,112, 631,185, 606,12, 482,-1],
  [346, 448,0, 390,14, 400,70, 414,91, 448,113, 465,98, 486,87,
    512,116, 547,127, 603,97, 596,-1, 480,0],
  [373,477,35]
]

function rumple(z,y,x) {
  const free = ease(y/41)
  const pinch = z - 325 - .25*x + 23*cos(.022*x)
  const wall = ease((z-185)/184)
  const a = 13*sin(.029*z+.026*y) + 5*cos(.058*y-.019*x) - wall*21*bell(pinch,41)
  const b = 9*cos(.026*x-.02*z) + 4*sin(.064*x+.029*z)
    - 20*bell(x-63-.44*z,28)*bell(z-149,170) - wall*18*bell(pinch+43,19)
  const c = 14*sin(.018*x-.03*y) + 9*cos(.033*x+.026*z) - 4*sin(.073*x-.05*y)
  const crimp = 5*sin(.059*z+.048*x)+3.5*cos(.091*z-.029*x)
  const gather = 17*bell(z-237+.93*(x-90),24)*bell(x-71,134)
    + 18*bell(z-132+.33*x,15)*bell(x-133,92) + 9*bell(z-328+.41*x,18)
    + 14*bell(z-113-.21*x+18*cos(.018*x),12)*bell(x-34,146)
    + 12*bell(z-297+.58*x,17)*bell(x-182,94)
  const height = y * (1.10+.10*wall) + free*(b+.68*crimp-gather)
  return [x+free*(a+wall*crimp), height, z+free*c-17*ease((z-493)/97),1-.007*free*gather]
}

function tuckedEnds(batch) {
  batch.sweep(80,64,cage(train),rumple)
  batch.sweep(56,44,cage(rake),rumple)
  // Only a thin pointed corner escapes the weight on the window side.
  batch.sweep(40,24,cage([
    [602,283,6],
    [612, 243,2, 184,5, 194,11, 256,17, 292,18, 332,12, 321,4, 293,2],
    [807, 225,0, 98,2, 101,21, 154,52, 255,16, 368,48, 404,1, 351,0],
    [923, 197,0, 109,0, 100,10, 140,20, 199,6, 278,13, 340,5, 314,0],
    [1029, 201,0, 166,0, 166,6, 181,11, 207,7, 242,10, 251,2, 241,0],
    [1044,180,3]
  ]),(z,y,x)=>[x,y+ease(y/9)*2.5*sin(.09*z+.016*x),z+9*cos(.033*x)])
}

export function comforter(p) {
  const root = group(p,'Gathered grey comforter',3,.658,2)
  const down = clothMesh(root,'Quilted return over the rail',cloth(0x9b979b))
  quilt(down)
  down.finish()
  const drapes = clothMesh(root,'Pooled brushed folds',cloth(0x85818a,'fleece'))
  pool(drapes)
  tuckedEnds(drapes)
  drapes.finish()
  const edge = clothMesh(root,'Turned charcoal border',cloth(0x625d68,'fleece'))
  curl(edge)
  edge.finish()
  return root
}
