import { cinnamon, lap, cinnamonFabric } from './cinnamon.js'
import { bedLift } from './bearing.js'
import { Float32BufferAttribute } from 'three'
import { group, mat } from '../kit.js'
import { sheet, tau } from '../common/forms.js'

// Control sections and cloth displacements below are in mm above the fitted
// sheet. Work in the same coordinates for both the room and its reflection.
const { min, max, sin, cos, exp } = Math
const bell = (x, w) => exp(-((x / w) ** 2))
function ease(x) {
  const t = min(1, max(0, x))
  return t * t * (3 - 2 * t)
}

// D. Sections run from the pillow to the foot in X. Each ring starts
// by the wall, crosses the crest and doubles back at the front. The last
// four Z/height pairs carry the weight back across the fitted sheet.
const down = [
  [529, 97,148, 99,183, 150,217, 203,207, 220,185, 233,174,
    257,195, 317,177, 322,171, 307,143, 277,140, 284,133, 300,129, 282,121,
    263,111, 240,97, 220,85, 183,88, 135,106, 112,127],
  [609, 43,86, 40,196, 83,230, 153,237, 215,212, 192,178,
    271,219, 400,192, 427,144, 408,140, 335,143, 344,130, 352,127, 332,125,
    294,115, 246,100, 201,11, 166,3, 117,2, 69,9],
  [706, 42,58, 21,192, 83,227, 174,240, 188,207, 128,171,
    273,221, 405,206, 472,162, 446,119, 344,117, 359,104, 356,100, 320,84,
    272,63, 239,57, 202,18, 179,1, 131,1, 73,2],
  [775, 34,61, 33,200, 82,231, 124,245, 173,220, 139,194,
    272,225, 411,197, 468,163, 431,107, 325,92, 369,77, 383,69, 333,48,
    311,40, 282,38, 224,21, 174,1, 138,1, 74,2],
  [846, 43,49, 24,177, 73,218, 136,250, 196,234, 173,192,
    230,256, 352,257, 431,179, 429,161, 344,121, 396,103, 412,96, 345,74,
    268,54, 233,29, 198,8, 172,1, 147,1, 71,2],
  [945, 43,48, 37,171, 69,232, 131,245, 182,239, 213,213,
    260,259, 330,253, 426,208, 395,165, 341,132, 370,125, 443,108, 428,91,
    289,68, 269,27, 239,1, 211,1, 134,1, 72,2],
  [1061, 37,48, 22,160, 84,209, 168,238, 203,227, 230,185,
    252,224, 325,206, 396,179, 389,169, 327,143, 430,135, 486,115, 401,92,
    339,51, 305,22, 267,1, 222,1, 139,1, 78,2],
  [1165, 37,49, 24,180, 71,215, 161,234, 207,218, 234,211,
    271,231, 366,215, 423,211, 364,189, 305,169, 414,159, 463,112, 441,81,
    371,60, 362,30, 325,2, 269,1, 156,1, 75,2],
  [1277, 31,57, 19,180, 53,225, 123,229, 217,209, 243,218,
    324,249, 374,237, 482,196, 433,158, 338,123, 456,95, 476,84, 414,65,
    423,45, 441,19, 393,2, 329,1, 159,1, 82,2],
  [1407, 39,45, 18,173, 60,221, 139,217, 199,196, 230,202,
    293,229, 399,246, 472,190, 414,123, 342,104, 429,92, 466,71, 412,54,
    451,43, 442,17, 382,3, 329,1, 177,1, 89,2],
  [1444, 57,47, 25,161, 61,230, 125,199, 162,212, 205,220,
    306,239, 410,251, 504,186, 474,141, 363,103, 431,90, 483,83, 522,70,
    591,47, 618,12, 537,2, 376,4, 169,1, 71,2],
  [1505, 56,50, 17,152, 57,203, 124,186, 212,209, 236,234,
    303,231, 414,252, 504,198, 459,140, 347,120, 422,102, 464,78, 532,79,
    539,38, 528,15, 515,2, 372,3, 177,1, 85,2],
  [1607, 64,33, 43,146, 95,245, 170,216, 198,194, 230,253,
    280,224, 380,243, 476,202, 441,137, 354,106, 407,79, 424,59, 438,44,
    453,23, 466,14, 423,1, 279,1, 177,1, 97,2],
  [1702, 87,38, 84,176, 133,285, 168,273, 170,162, 199,165,
    267,188, 313,151, 384,145, 396,103, 333,79, 343,59, 401,57, 376,29,
    398,16, 417,12, 351,2, 318,1, 209,1, 113,2],
  [1788, 131,42, 124,118, 156,166, 196,159, 205,136, 218,153,
    264,138, 366,122, 415,125, 445,90, 443,63, 414,46, 398,31, 358,23,
    376,21, 386,17, 388,4, 328,1, 233,1, 167,2],
  [1934, 253,30, 249,112, 305,148, 330,91, 346,89, 362,129,
    401,152, 452,121, 512,121, 575,94, 559,61, 536,41, 503,29, 477,22,
    484,18, 494,12, 465,3, 420,1, 338,1, 278,2],
  [2052, 390,26, 371,108, 424,162, 471,123, 482,117, 491,128,
    544,127, 562,127, 642,122, 680,87, 673,44, 647,31, 628,28, 608,25,
    612,19, 618,12, 581,5, 553,1, 492,1, 432,2],
  [2143, 467,27, 462,114, 511,118, 524,100, 557,106, 589,102,
    628,114, 685,119, 722,97, 739,62, 723,44, 706,31, 696,29, 677,17,
    677,13, 683,9, 658,1, 623,1, 567,1, 498,2],
  [2182, 552,27, 553,47, 596,67, 614,73, 621,61, 635,72,
    649,67, 675,66, 696,62, 722,48, 708,27, 692,18, 679,17, 663,16,
    662,12, 662,8, 650,3, 626,1, 607,1, 573,6]
]

// The cream layer hooks around the blue corner. Its sections run up Z
// and measure inwards from the footboard (2420 - X).
const cream = [
  [61, 66,29, 87,101, 136,110, 199,92, 270,117, 315,94, 341,88,
    423,91, 485,79, 498,53, 445,33, 484,24, 428,9, 348,4, 211,2, 110,4],
  [113, 8,29, 14,112, 73,173, 166,130, 228,141, 299,73, 308,139,
    389,142, 461,147, 524,88, 475,47, 521,39, 445,6, 359,-2, 218,0, 51,-1],
  [184, 0,44, 6,136, 54,161, 103,156, 222,108, 296,103, 276,142,
    336,136, 381,107, 415,75, 365,50, 459,32, 365,3, 293,-1, 177,-2, 46,-2],
  [289, 4,48, 5,140, 52,183, 94,178, 165,121, 200,114, 190,182,
    236,171, 273,109, 327,84, 284,49, 353,21, 310,2, 201,-3, 118,-1, 45,-2],
  [394, 6,52, 9,184, 54,211, 88,202, 125,158, 127,116, 158,185,
    202,188, 226,139, 276,130, 217,69, 287,50, 236,4, 166,1, 104,-2, 29,-1],
  [510, 6,83, 13,199, 69,206, 111,187, 120,170, 131,74, 134,162,
    178,193, 211,130, 202,87, 180,53, 219,42, 200,12, 170,1, 109,-1, 37,-1],
  [643, 12,37, 19,151, 49,206, 93,181, 113,151, 131,107, 158,174,
    192,192, 211,145, 220,67, 195,51, 221,35, 210,8, 176,0, 138,-2, 58,-2],
  [747, 12,38, 17,120, 54,192, 99,207, 122,154, 140,117, 175,168,
    213,143, 233,115, 260,44, 209,35, 244,24, 228,3, 173,-2, 94,-2, 34,-1],
  [809, 25,17, 11,90, 68,181, 113,206, 138,168, 155,86, 193,141,
    237,150, 259,94, 269,36, 232,27, 275,12, 246,0, 160,-1, 108,-2, 30,-1],
  [877, 12,15, 22,67, 86,152, 153,163, 223,124, 190,89, 221,123,
    238,106, 251,64, 242,38, 204,35, 237,24, 211,3, 134,0, 97,-1, 32,-2],
  [935, 35,8, 72,48, 86,71, 136,92, 164,73, 161,63, 177,66,
    198,46, 211,42, 209,35, 193,32, 224,20, 183,1, 126,-2, 97,-2, 56,-1]
]

// Uniform cubic splines keep the tight returns inside their control cage.
function spline(rows, t, wrap = false) {
  const n = rows.length, i = Math.floor(t), u = t - i, v = 1 - u
  const at = k => rows[wrap ? (k + n) % n : min(n - 1, max(k, 0))]
  const a = at(i-1), b = at(i), c = at(i+1), d = at(i+2)
  return b.map((x, j) => (v**3*a[j] + (4-6*u*u+3*u**3)*x +
    (4-6*v*v+3*v**3)*c[j] + u**3*d[j]) / 6)
}

function twist(x, z, h) {
  const free = ease((h-2)/63), foot = ease((x-1650)/310)
  const ends = ease((x-488)/103) * ease((2190-x)/96)
  const dx = 16*sin(.019*z-.011*h+.006*x) + 6*cos(.043*z+.023*h)
  const X = x + free*ends*(dx + 21*bell(x-1477-.58*(z-367),103))

  // The leading edge doubles back. Offset the upper lap across the deep
  // central tuck, leaving the lower corner free to spread onto the sheet.
  const lip = ease((z-170)/199)
  const pinch = X-1178-.84*(h-150)
  const roll = X-906+.87*(h-152)
  const front = 9*sin(.017*X+.024*h) + 16*bell(roll-64,44) - 23*bell(roll,37) -
    31*bell(pinch,46) - 19*bell(X-1521+.76*(h-111),37)
  const tuck = 42*bell(X-1417+.39*(h-50),27)*bell(h-60,64)
  const Z = z - lip*tuck + free*ends*(5*sin(.035*X-.019*h) +
    4*cos(.061*X+.018*z) + lip*front - foot*11*bell(X-2027+.32*(h-50),16))

  // Creases change direction where the lap rolls over the shoulder.
  const pull = X-1015+.83*(Z-311)
  const crest = Z-280-.38*(X-1400) + 26*cos(.016*X)
  const bight = X-1656+.57*(Z-314)
  const seam = X-1435-.22*(Z-410)
  const fan = X-.48*Z+34*sin(.014*Z)
  const shoulder = X-777+.44*(Z-265)+.0011*(Z-280)**2
  const hem = X-1098-1.22*(h-107)+.003*(h-84)**2
  const tension = (10*bell(shoulder-46,36) - 14*bell(shoulder,24))*bell(Z-297,116) +
    (15*bell(bight-50,37) - 17*bell(bight,21))*bell(Z-346,104) +
    (7*bell(seam-67,21) - 10*bell(seam-37,16))*bell(Z-504,88)
  const turn = bell(h-108,43)*(10*bell(hem+44,44) - 12*bell(hem,23))
  const H = h + free*ends*(tension*ease((h-68)/55) +
    4*sin(.035*X-.024*Z) + 5*cos(.017*X+.031*Z) +
    2*sin(.073*X+.027*Z-.035*h) - 21*bell(pull,28)*bell(Z-321,145)*ease((h-68)/70) +
    lip*(turn + 11*bell(pinch+65,49) - 8*bell(pinch,36) - 16*bell(seam,27)*bell(h-80,60)) +
    ease((h-117)/108)*((18*bell(crest-60,53) - 18*bell(crest,30))*bell(X-1422,222) -
      8*bell(bight,27)*bell(Z-307,174) + 17*bell(pull-66,58)*bell(Z-322,157)) +
    foot*(4*sin(.093*fan) - 17*bell(fan-1770,17) - 13*bell(fan-1714,20) -
      13*bell(X-2092+.83*(Z-653),17)*bell(Z-641,112)))

  // The lining follows the compressed back corner of the pillow. The
  // opposite corner sits over two short gathers in the fitted sheet.
  const pillow = 8*bell(X-655,54)*bell(Z-345,95)
  const sheetFold = 3*bell(X-1453,58)*bell(Z-435,87)
  return [X,H + pillow*ease((185-h)/60) + sheetFold*(1-free),Z]
}

function bunch(z, d, h) {
  const free = ease(h/55), end = ease((z-670)/235)
  const Z = z + free*(9*sin(.046*d+.013*z) + 4*sin(.081*d-.019*h) +
    10*cos(.041*h+.025*d)*end)
  const D = d + ease(d/65)*(5*sin(.041*Z+.026*h) + 3*sin(.071*Z-.036*h) +
    free*(9*sin(.032*Z+.016*h) - 17*bell(Z-753+.38*h,24)))
  const fold = Z-656-.23*(D-110)+.002*(D-135)**2
  const pleat = D-132+.26*(Z-710)-.0014*(Z-710)**2
  const H = h + ease(h/100)*(7*sin(.043*Z-.023*D) + 6*cos(.025*Z+.012*D) +
    3*sin(.088*Z+.037*D) - 27*bell(fold,20) - 21*bell(fold+79,26) -
    23*bell(Z-793+.52*(D-110),21) - 15*bell(Z-124-.17*D,13) +
    (12*bell(pleat-24,13)-23*bell(pleat,12)-17*bell(pleat+48,15))*bell(Z-698,117) +
    end*(10*sin(.08*D-.012*Z) + 4*cos(.129*D+.018*Z)))
  return [2420-D, H, Z]
}

// Give the two end panels their own grain across the seam. The normals
// still wrap across it, biased outwards where the facing turns under.
function closeEnds(geo, indices, m, n, alongZ = false) {
  const count = geo.index.count
  const {position,normal,uv} = geo.attributes
  const pos = Array.from(position.array), tex = Array.from(uv.array)
  const normals = Array.from(normal.array)
  const axis = alongZ ? 2 : 0
  for (const start of [0,n*(m+1)]) {
    const sign = start ? 1 : -1
    for (let i=start; i<start+m; i++) {
      const k = i*3, point = pos.slice(k,k+3)
      pos.push(...point)
      tex.push(point[2-axis]*sign,point[1])
      normals[k+axis] += .85*sign
      normals.push(...normals.slice(k,k+3))
    }
    for (let j=0; j<3; j++) normals[(start+m)*3+j] = normals[start*3+j]
  }
  for (let k=count; k<indices.length; k++) {
    const i = indices[k]
    indices[k] = position.count + (i>=m ? m : 0) + i%(m+1)
  }
  geo.setAttribute('position',new Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new Float32BufferAttribute(normals,3))
  geo.setAttribute('uv',new Float32BufferAttribute(tex,2))
  geo.normalizeNormals()
  geo.setIndex(indices)
}

// Taper each open end into a small flattened oval, then sew straight
// across it. Spend subdivisions on the crests and turns instead of the base.
function roll(parent, color, controls, ends, steps, n, warp) {
  function tip([x,d,h]) {
    const row = [x]
    for (let i=0; i<steps.length; i++) {
      const t = i/steps.length
      const angle = tau * (t-.07 + .045*sin(tau*t))
      row.push(d-16*cos(angle), h+5*sin(angle))
    }
    return row
  }
  const rows = [tip(ends[0]), ...controls, tip(ends[1])]
  const spans = steps.flatMap((k,j) => Array.from({length:k}, (_,i) => j+i/k))
  const m = spans.length
  const surface = []
  const arc = new Float64Array(m+1)
  for (let i=0; i<=n; i++) {
    const [x,...pairs] = spline(rows,(rows.length+1)*i/n-1)
    const curve = steps.map((_,j) => [pairs[j*2],pairs[j*2+1]])
    const ring = []
    for (let j=0; j<=m; j++) {
      const [d,h] = spline(curve,spans[j%m],true)
      const point = warp(x,d,h)
      ring.push(point)
      if (j) arc[j] += Math.hypot(...point.map((a,k)=>a-ring[j-1][k]))/(n+1)
    }
    surface.push({x,ring})
  }
  for (let j=1; j<=m; j++) arc[j]+=arc[j-1]
  const obj = sheet(parent,mat('cotton',{color}),m,n,(_,__,j,i)=>{
    const {x,ring} = surface[i], [X,Y,Z] = ring[j]
    return [X*.001,.658+Y*.001,Z*.001,arc[j]*.001,x*.001]
  },1,1,true)
  const geo = obj.geometry, indices = Array.from(geo.index.array)
  for (const start of [0,n*(m+1)]) {
    let a = start, b = start+m-1
    const tri = (p,q,r) => start ? indices.push(p,q,r) : indices.push(r,q,p)
    while (b>a+1) {
      tri(a,a+1,b)
      a++
      if (b>a+1) {
        tri(a,b-1,b)
        b--
      }
    }
  }
  closeEnds(geo,indices,m,n,warp===bunch)
  return obj
}

// Restrict the unfilmed covers to soft creases, a turned-over head end
// and a few folds near the foot. A and F need a level landing at .701 m.
const fabrics = {
  A: [0x7b9089, .65], B: [0xa6adb9, 2.86],
  E: [0x858699, 4.7], F: [0xc3ab8d, 5.75]
}
function plain(x,z,phase) {
  const pull = x-980-21*sin(.012*z+phase)
  return 43 + 1.2*sin(.016*x+.009*z+phase) + .8*cos(.021*z-.008*x) +
    (23*bell(pull+43,55)-11*bell(pull-31,27)+5*sin(.025*x+phase+.008*z) +
      4*cos(.033*z+.015*x)+9*bell(z-288+.27*(x-2100),66)*bell(x-2110,250))
}

// Each station crosses the full upper face, rounds the mattress, drops,
// then returns along the compressed lining. Use fewer spans against the sheet.
function cover(parent,id) {
  const c = id==='C'
  const [color,phase] = c ? [0x795f54,0] : fabrics[id]
  const nx = c ? 195 : 36, nz = c ? 106 : 21, turn = c ? 7 : 3, hang = c ? 9 : 3
  const last = nz+turn+hang
  const lining = [0,1,2, ...Array.from({length:3},(_,i)=>Math.round(nz*(i+1)/4)),
    ...Array.from({length:last-nz+3},(_,i)=>nz-2+i)]
  const m = last+1+lining.length
  const rows = []
  for (let i=0; i<=nx; i++) {
    const t = 2*i/nx-1, u = .5+.5*t*(1.23-.23*t*t)
    const width = c ? 1510 : 1528
    const s = u*width, end = min(s,width-s)
    const a = (c ? 868 : 867)+s
    const back = 59+6*sin(.017*a+phase)+6*cos(.033*a)
    const inset=c?147*bell(a-1235,135)+39*bell(a-1350,91)+4*bell(a-1965,90):0
    const hanging=c?ease((16-inset)/13):1
    const drop = c ? 37 + 156*bell(a-974,143)+62*bell(a-1088,53) +
      122*ease((a-1386)/288) + 51*bell(a-1665,137) - 69*bell(a-1940,149) + 32*bell(a-2178,128) - 47*bell(a-2380,128) +
      5*cos(.039*a)+8*sin(.012*a) : 28 + 14*sin(.009*a+phase) + 6*cos(.021*a)
    const ripple = sin(.037*a+phase+.8*cos(.011*a))+.57*sin(.072*a-1.6)
    const row = []
    for (let j=0; j<=last; j++) {
      const v = min(j/nz,1), r = min(1,max(0,(j-nz)/turn))
      const fall = max(0,(j-nz-turn)/hang)
      const flat = v*(1.25-.25*v)
      const z = back+(957-inset-back)*flat
      const q = r*tau/4, lip = ease((z+inset-834)/123)
      const gather = c ? 1 : .45
      const x = a + gather*(11*sin(.009*z+phase)+6*cos(.021*z))*bell(s,202) +
        (c ? 14 : 9)*sin(.014*z+.003*a+phase)*bell(width-s,235) +
        gather*ease(end/140)*(10*sin(.015*z-.008*a)+9*sin(.009*a+.007*z)+hanging*fall*14*sin(.019*a+phase))
      const h = c ? cinnamon(x,z) : plain(x,z,phase)
      const edge = min(end,z-back)
      const fill = Math.sqrt(ease(edge/(c ? 69 : 39)))
      const seam = (c ? 16 : 9) + 3*sin(.022*x+.017*z)
      const [lapX,loft,lapZ]=c ? lap(x,z,h) : [0,h,0]
      const height = seam+(max(loft,21)-seam)*fill - 3*bell(edge-14,7)
      const loose=c ? bell(a-990,128)+.59*ease((a-1360)/283) : 0
      // Folds in the overhang converge toward the point caught on the rail.
      const bight=a+fall*(41*bell(a-1645,203)-83*bell(a-1930,119)+19)
      const billow=hanging*loose*(21+1.8*ripple+13*sin(fall*2.43+.71)+9*cos(.013*a+fall)
        +20*bell(bight-1842,96)-14*bell(bight-1700,37)-11*bell(bight-1570,46)
        -17*bell(bight-2161,46)+12*bell(bight-2231,75))
      const crumple=c?hanging*(5.6*sin(.028*bight+2.5*fall)+4*sin(.041*a-.76*fall+.41*sin(.011*a)))*(.37+fall):0
      const topZ = z + lip*(1.8*ripple) + (65+billow+crumple+gather*2*ripple+(c?18*hanging:0))*sin(q)+(1-hanging)*fall*16
      const insideZ = z + lip*1.8*ripple + (48+billow*.62+crumple*.82+(c?18*hanging:0))*sin(q)+(1-hanging)*fall*16
      const bottom = -1 - 3*r*hanging - fall*(drop*hanging+2*(1-hanging))
      const up = bottom + (height+1)*cos(q) + 4*r
      const bound = (c?6:4)*ease((fall-.61)/.39) + .8*(1-fill)
      // Lean the high gathers into the low pockets, preserving the
      // contact patch below and the gravity direction of the overhang.
      const lean = c ? ease((up-61)/124)*ease(end/153)*ease((958-z-inset)/175) : 0
      const dx = lapX+lean*(19*sin(.009*z+.002*x)-16*bell(x-1010,140))
      const dz = lapZ+lean*(15+17*cos(.011*x)-9*sin(.015*z))
      const length = z-back+77*r+drop*fall
      // The corner over the foot post and the heavier turnover by the
      // pillow pull the hem in opposite directions. Vary the extension
      // along the free edge, keeping the contact patch flat.
      const hem=c?ease((a-2090)/288):0
      const slide=c?ease((1179-x)/199)*ease((topZ-968)/48)*ease((-up-44)/121):0
      const corner=z=>hem*157*ease((z-992)/89)-slide*127
      const tz=topZ-bound+dz+hem*78*sin(q)+slide*36
      const bz=insideZ+bound+hem*78*sin(q)+slide*36
      row.push({
        top: [x+dx+corner(tz),up,tz], base:[x+corner(bz),bottom,bz],
        length
      })
    }
    rows.push({row,s})
  }
  const obj = sheet(parent,c?cinnamonFabric(color):mat('cotton',{color,roughness:.95}),m,nx,(_,__,j,i)=>{
    const {row,s} = rows[i]
    const top = j<=last || j===m
    const sample = row[top ? j%m : lining[m-1-j]]
    const [x,h,z] = top ? sample.top : sample.base
    const length = j<=last ? sample.length : 2*row[last].length+9-sample.length+(j===m ? h+1 : 0)
    return [x*.001,.658+h*.001,z*.001,length*.001,s*.001]
  },1,1,true)
  // Join matching boundaries at each end. Across the flat underside a
  // single backing span can carry several finer upper-face triangles.
  const geo = obj.geometry, indices = Array.from(geo.index.array)
  for (const start of [0,nx*(m+1)]) {
    const tri = (p,q,r) => start ? indices.push(start+p,start+q,start+r) : indices.push(r,q,p)
    for (let j=1; j<lining.length; j++) {
      const first = lining[j-1], next = lining[j], mid = Math.floor((first+next)/2)
      const b = m-j
      for (let k=first; k<mid; k++) tri(k,k+1,b)
      tri(mid,b-1,b)
      for (let k=mid; k<next; k++) tri(k,k+1,b-1)
    }
  }
  closeEnds(geo,indices,m,nx)
  obj.name = c ? 'Cinnamon cotton · turned back' : 'Washed cotton cover'
}

export function duvet(parent,id) {
  const g = group(parent,'Bedding · '+id,0,bedLift(id))
  if (id==='D') {
    roll(g,0xb7cbe1,down,[[488,217,169],[2190,648,25]],
      [4,4,4,4,4,4,5,6,5,4,5,5,4,4,3,3,2,2,1,2],136,twist).name = 'Doubled blue down comforter'
    roll(g,0xf2eee6,cream,[[47,254,58],[947,146,22]],
      [5,5,4,4,4,5,5,4,4,4,3,3,2,2,2,2],72,bunch).name = 'Cream blanket at foot'
  } else cover(g,id)
  return g
}
