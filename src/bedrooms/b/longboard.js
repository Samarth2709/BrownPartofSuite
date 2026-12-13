import * as T from 'three'
import { box, group, mat, rod } from '../../kit.js'
import { seeded, sheet, tau, turn } from '../../common/forms.js'

const { abs, sin, cos, min, max, sqrt, hypot } = Math
const half = .417, axle = .375, track = .096, gap = .013

// Screen print in mm from the nose. Rasterize straight into the albedo so the
// camera, reflections and Node bake all see the same design and wood grain.
let finish
function illustration() {
  if (finish) return finish
  const width = 480, height = 1808, rand = seeded(3219)
  const ink = new Uint32Array(width*height)
  const night = 0x122439, ocean = 0x1b425a, jade = 0x308492, sky = 0x5dbbd0
  const snow = 0xf1f0de, foam = 0xb8deea, lime = 0xa6cb62, pine = 0x2a604b
  const copper = 0xac4d37, coral = 0xeb603a, gold = 0xe49961

  function span(c,y,x0,x1) {
    const start = max(0,Math.ceil(2*x0+width*.5)), end = min(width,Math.ceil(2*x1+width*.5))
    if (end>start) ink.fill(c,y*width+start,y*width+end)
  }
  function dot(c,x,y,r) {
    for (let j=Math.ceil(2*(y-r));j<=2*(y+r);j++) {
      const dx = sqrt(max(0,r*r-(j*.5-y)**2))
      span(c,j,x-dx,x+dx)
    }
  }
  function line(c,d,points) {
    for (let k=2;k<points.length;k+=2) {
      const x = points[k-2], y = points[k-1], a = points[k]-x, b = points[k+1]-y
      const n = max(1,Math.ceil(hypot(a,b)*3))
      for (let j=0;j<=n;j++) dot(c,x+a*j/n,y+b*j/n,d*.5)
    }
  }
  function shape(c,p,border=0,weight=1.2) {
    let lo = height, hi = 0
    for (let i=1;i<p.length;i+=2) { lo=min(lo,p[i]); hi=max(hi,p[i]) }
    const edges = []
    for (let j=Math.ceil(2*lo);j<2*hi;j++) {
      const y = j*.5
      edges.length = 0
      for (let i=0,k=p.length-2;i<p.length;k=i,i+=2) {
        const a = p[k+1], b = p[i+1]
        if ((a>y)!==(b>y)) edges.push(p[k]+(p[i]-p[k])*(y-a)/(b-a))
      }
      edges.sort((a,b)=>a-b)
      for (let i=0;i<edges.length;i+=2) span(c,j,edges[i],edges[i+1])
    }
    if (border) line(border,weight,[...p,p[0],p[1]])
  }
  function arc(c,d,x,y,r,start=0,end=tau) {
    const a = [], n = max(8,Math.ceil((end-start)*r/2.6))
    for (let i=0;i<=n;i++) {
      const t = start+(end-start)*i/n
      a.push(x+r*cos(t),y+r*sin(t))
    }
    line(c,d,a)
  }
  function star(x,y,s) {
    shape(snow,[x,y-s,x+.21*s,y-.23*s,x+.79*s,y,x+.2*s,y+.15*s,
      x,y+s,x-.21*s,y+.17*s,x-.77*s,y,x-.16*s,y-.22*s])
  }
  for (let i=0;i<230;i++) {
    const x = 220*rand()-110, y = 106+692*rand()
    if (rand()<.16) star(x,y,1.8+2.7*rand())
    else dot(rand()<.8 ? snow : gold,x,y,.32+rand()**3*1.25)
  }
  for (const [y,r] of [[414,124],[222,86],[613,92]]) {
    arc(0x602f27,6,0,y,r)
    arc(copper,3.7,0,y,r)
    arc(0xd17a52,.8,0,y,r+1,-2.78,-.14)
  }
  star(16,123,4.1)
  star(-89,128,4.7)
  star(97,195,3.6)
  star(-94,253,4.3)

  // Sun, engraved clouds and two interlocking snow ridges.
  for (let i=0;i<14;i++) {
    const a = tau*i/14, r = i%2 ? 13.1 : 15
    line(i%2 ? gold : coral,1.4,[cos(a)*9,163+sin(a)*9,cos(a)*r,163+sin(a)*r])
  }
  dot(coral,0,163,7.9)
  for (const [x,y,s] of [[-39,174,-.74],[38,192,1]]) {
    const cloud = [-25,0,-23,-4,-18,-6,-12,-6,-7,-10,0,-11,6,-15,12,-17,
      17,-15,19,-9,17,-6,22,-5,25,-2,24,0]
    shape(snow,cloud.map((a,i)=>i%2 ? y+a*abs(s) : x+a*s),0x584f48,.8)
    for (let i=-16;i<=9;i+=5) {
      const h = (i+19)*.43
      line(0x8a989b,.85,[x+i*s,y,x+(i+4)*s,y-.58*h*abs(s),x+(i+9)*s,y-h*abs(s)])
    }
  }
  function peak(x,y,s) {
    const at = p => p.map((v,i)=>s*v+(i%2 ? y : x))
    shape(0x4099b5,at([-57,68,-44,46,-37,39,-29,27,-17,17,-13,10,-2,2,3,0,12,7,
      20,21,31,31,39,46,50,56,59,73]),night,2.9)
    shape(sky,at([-44,47,-28,26,-13,11,3,1,20,22,34,37,39,47,22,34,
      28,45,15,37,14,45,6,34,-9,48,-6,41,-26,57,-18,40,-37,54,-32,44]))
    shape(foam,at([-29,27,-17,17,-13,10,2,1,13,10,23,25,25,31,12,24,14,30,
      5,24,-3,32,-2,26,-18,37,-11,28,-26,34,-21,27]))
    shape(snow,at([-20,21,-13,10,3,1,13,9,19,22,8,13,7,19,3,15,-11,24,-9,18]))
    shape(night,at([-58,70,-41,47,-32,45,-40,56,-15,39,-23,50,-17,49,-27,65,
      -11,54,-14,64,7,43,4,52,15,45,19,58,21,49,42,66,39,56,58,73]))
    for (const p of [[3,1,8,22,17,28,24,40,39,52],[3,2,-8,12,-15,23,-26,28],
      [8,19,1,27,-7,37],[13,9,18,20,29,32],[31,44,35,57,42,63],
      [-13,11,-17,21,-26,25],[-46,48,-37,42,-34,37]]) line(ocean,1.1,at(p))
  }
  peak(39,202,.68)
  peak(-24,175,1)

  // Foothills with clusters of small, offset leaves.
  for (const [x,y,r] of [[-77,239,11],[77,238,12],[-55,246,13],[-28,244,12],
    [-10,242,16],[4,248,12],[46,243,13],[69,251,15],[26,248,10]]) {
    dot(pine,x,y,r+1.6)
    dot(abs(x)>72 ? 0x55965f : 0x8bbe52,x,y,r)
    for (let j=0;j<20;j++) {
      const u = x+r*(rand()*1.6-.8), v = y+r*(rand()*1.1-.6)
      arc(j%3 ? lime : pine,1.1,u,v,1.2+rand()*2.6,3.4,5.85)
    }
  }
  for (let i=-80;i<=80;i+=2) {
    const y = 248+2*sin(i*.21)+rand()*3
    dot(pine,i,y,4.8)
    dot(i%6 ? lime : 0x6cac56,i,y,3.5)
    dot(0xd4de77,i-1,y-1,1)
  }

  // Waterline, submerged swirls and cascades over the rim.
  for (let y=252;y<=308;y+=.5) {
    const w = sqrt(86**2-(y-222)**2)
    span(night,y*2,-w,w)
  }
  for (let i=0;i<112;i++) {
    const x = (2*rand()-1)*72, y = 258+rand()*44
    if (hypot(x,y-222)>78) continue
    const d = x<0 ? 1 : -1, a = rand()*5
    line(i%4 ? ocean : 0x226576,1+rand()*2.4,
      [x-d*5,y-a,x,y,x+d*7,y+1.5,x+d*11,y])
  }
  for (let x=-83;x<=82;x++) {
    const y = 259+1.2*sin(.3*x)+1.8*rand()+17*(abs(x)/83)**24
    line(0x719fc1,2,[x,250,x,y])
    line(foam,1.6,[x,250,x,254+1.4*sin(x*.42)+rand()*2])
    if (rand()<.12) {
      line(foam,1,[x,y-4,x+1,y+2,x,y+5])
      dot(foam,x,y+8,1)
    }
  }
  line(0xe2eedc,1.6,[-83,250,-35,251,12,250,80,251])

  // Four nautilus curls around a coral compass, each a quarter turn apart.
  const hub = 414
  for (let i=0;i<4;i++) {
    const t = i*tau/4, a = cos(t), b = sin(t)
    function rotate(p) {
      const q = []
      for (let k=0;k<p.length;k+=2) q.push(a*p[k]-b*p[k+1],hub+b*p[k]+a*p[k+1])
      return q
    }
    const stroke = (c,d,...p)=>line(c,d,rotate(p))
    const fill = (c,p,edge)=>shape(c,rotate(p),edge)
    fill(copper,[-5,-98,0,-107,5,-98,0,-92],0x592522)
    dot(gold,...rotate([0,-98]),1.8)
    fill(night,[-87,-7,-90,-24,-81,-42,-68,-61,-54,-73,-33,-84,-16,-87,
      -8,-84,-4,-77,-5,-62,-12,-51,-10,-45,-4,-39,-5,-31,-12,-27,-23,-30,
      -36,-39,-44,-38,-50,-32,-50,-26,-46,-20,-47,-14,-54,-10,-66,-15,
      -74,-15,-80,-8,-88,-4],0x965343)
    fill(0x246580,[-84,-24,-77,-43,-63,-61,-40,-77,-22,-81,-10,-79,-8,-68,
      -16,-54,-12,-43,-18,-44,-27,-62,-24,-47,-18,-37,-34,-44,-40,-62,
      -44,-52,-39,-44,-51,-42,-59,-34,-58,-22,-68,-28,-68,-38,-75,-27,
      -74,-21,-80,-16])
    fill(0x7ab155,[-68,-60,-55,-72,-34,-83,-29,-84,-31,-71,-36,-63,
      -43,-58,-54,-56,-63,-57],pine)
    for (let j=0;j<3;j++) {
      stroke(j%2 ? pine : lime,2.1,-62+j*5,-62-j*3,-51+j*4,-61-j*5,
        -42+j,-65-j*5,-37-j*2,-72-j*3,-36-j*3,-81+j*2)
    }
    for (let j=0;j<4;j++) {
      const x = -72+j*5, y = -46-j*4
      stroke(j%2 ? sky : jade,1.8,x,y,x-2,y+8,x+3,y+15,x+4,y+19)
      dot(lime,...rotate([x,y-2]),1)
    }
    stroke(jade,2.4,-84,-20,-81,-27,-75,-33,-72,-41,-67,-43)
    stroke(jade,2.6,-45,-54,-49,-48,-50,-43,-58,-41,-62,-35,-64,-29)
    stroke(sky,1.35,-35,-54,-36,-46,-31,-43,-27,-43,-24,-38)
    stroke(sky,1.5,-23,-73,-22,-62,-16,-53,-17,-45,-14,-40)
    stroke(jade,2,-30,-54,-28,-47,-21,-40,-16,-34,-10,-35)
    stroke(0x72b4b7,1.4,-47,-41,-50,-36,-54,-35,-55,-30,-52,-26)
    for (let j=0;j<5;j++) {
      stroke(ocean,1.4,-40+j*3,-48+j*2,-38+j*3,-44+j*2,-35+j*3,-44+j*2)
      dot(0x86bec6,...rotate([-79+j*2,-28-j*4]),.91)
    }
    stroke(jade,2.6,-58,-18,-65,-21,-75,-21,-81,-16,-82,-10,-77,-6,-72,-9)
    fill(foam,[-62,-23,-55,-19,-52,-10,-52,0,-56,9,-62,15,-59,6,
      -57,-4,-58,-14],night)
    dot(snow,...rotate([-48,-32]),2.1)
    dot(night,...rotate([-48,-32]),1.15)
    stroke(copper,3.5,-3,-26,0,-36,3,-26)
    for (let j=0;j<6;j++) dot(j%2 ? jade : sky,...rotate([-16+j,-78+j*2.3]),1)
  }
  dot(copper,0,hub,28)
  dot(0x371f20,0,hub,22)
  arc(coral,1.4,0,hub,24)
  shape(coral,[-18,hub+10,-2,hub-16,4,hub-3,8,hub-8,18,hub+10])
  shape(0x471d1a,[-9,hub+7,-2,hub-5,3,hub+7])
  dot(gold,8,hub-12,2.6)

  // The lower motif disappears behind the fan. Continue the blue canopy
  // with paired kelp fronds, cresting waves and a fine set of hanging roots.
  dot(night,0,613,89)
  for (let k=-5;k<=5;k++) {
    const path = []
    for (let j=0;j<40;j++) {
      const f = j/39
      path.push(9*k+sin(f*8+k)*7+sin(f*4+k)*4,564+f*(125-1.4*k*k))
    }
    line(k%2 ? jade : ocean,3.2,path)
    line(k%3 ? sky : lime,.85,path)
    dot(k%3 ? jade : lime,path.at(-2),path.at(-1),1.6)
  }
  for (const s of [-1,1]) {
    const mirror = p=>p.map((a,i)=>i%2 ? a : a*s)
    shape(0x609a50,mirror([57,573,64,593,79,604,86,619,84,639,72,656,58,667,
      54,675,48,653,50,639,46,625,48,609,54,598]),pine,3)
    shape(lime,mirror([57,590,63,611,72,616,64,615,79,628,67,625,75,638,64,635,
      68,644,55,659,57,645,52,635,59,638,52,622]),pine)
    line(pine,2,mirror([58,589,61,607,65,624,62,644,54,669]))
    shape(jade,mirror([11,576,26,592,26,611,19,627,21,650,28,670,8,653,3,629,10,608]),ocean)
    line(foam,1.1,mirror([16,582,18,607,11,625,14,646,23,662]))
  }
  const cap = []
  for (let x=-88;x<=88;x++) cap.push(x,592-sqrt(max(0,88**2-x*x))*.82)
  for (let x=88;x>=-88;x--) cap.push(x,592+6*cos(.17*x)+2*sin(.05*x))
  shape(ocean,cap,night,4)
  for (let y=530;y<585;y+=7) {
    const w = 85*sqrt(max(0,1-((y-592)/70)**2)), p = []
    for (let x=-w;x<w;x++) p.push(x,y+3*sin(.17*x+.05*y))
    line(y%2 ? jade : night,4,p)
    for (let i=0;i<9;i++) {
      const x = (rand()-.5)*1.9*w
      dot(i%3 ? 0x3b92ab : 0x8acdc4,x,y+3*sin(.17*x+.05*y),rand()*1.8)
    }
  }
  line(lime,2.1,cap.slice(354))
  star(0,555,11)
  star(-45,565,4.6)
  star(32,549,3.7)

  // Dark-stained veneer. Long filaments bend slightly along the grain.
  const fibers = Float32Array.from({length:width+32},(_,i)=>
    13*(rand()+rand()-1)+6*sin(i*.18)+4*sin(i*.46))
  const sx = Float32Array.from({length:width},(_,i)=>1.8*sin(i*.06))
  const cx = Float32Array.from({length:width},(_,i)=>1.8*cos(i*.06))
  const rgba = new Uint8ClampedArray(4*width*height)
  for (let j=0;j<height;j++) {
    const sway = 24+1.3*sin(j*.007)+.572*sin(j*.016), sy = sin(j*.008), cy = cos(j*.008)
    const out = 4*(height-j-1)*width
    for (let i=0;i<width;i++) {
      const c = ink[j*width+i], q = out+4*i
      const u = i+sway+sx[i]*cy+cx[i]*sy, n = Math.floor(u), a = u-n
      const grain = (1-a)*fibers[n]+a*fibers[n+1]
      const v = (rand()-.5)*13 + (c ? grain*.24 : grain)
      rgba[q] = (c ? c>>16 : 69)+v
      rgba[q+1] = (c ? c>>8&255 : 49)+v
      rgba[q+2] = (c ? c&255 : 40)+v
      rgba[q+3] = 255
    }
  }
  const map = new T.DataTexture(new Uint8Array(rgba.buffer),width,height)
  map.name = 'Alpine tide · wood and ink longboard print'
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  finish = mat(0xffffff,{name:'Printed walnut',map,roughness:.255,userData:{bakeColor:0x545550}})
  return finish
}

// Station and half breadth in mm. The wide part drops below the trucks,
// with a shallow concave running across the standing surface.
const stations = [
  [0,109],[78,109.5],[161,111],[246,113.5],[300,114],[317,113.8],
  [325,113],[330,111],[334,107.5],[338,101],[344,86],[350,70],
  [354,61],[358,55.5],[363,52],[368,51],[375,51]
]
const tips = [[375,51],[415,51],[426,50.2],[433,48.5],[439,45],
  [444,40],[448,33.5],[450.5,25],[451.6,18],[452,15]]

// Shorten the central panel while keeping both wheelsets circular and the
// width of the mounting slots fixed. The axle heights fit the floor sweep.
const station = mm => mm*.001 - .035*max(-1,min(1,mm/300))
function camber(y,z) {
  const t = min(1,max(0,(abs(y)-.278)/.055))
  return (1-t*t*(3-2*t))*(-.018+.0068*(z/.114)**2+.002*(y/.31)**2)
}

function deck(g) {
  const body = [...stations.slice(1).reverse().map(([y,w])=>[-y,w]), ...stations]
  const grip = mat('cork',{name:'Charcoal grip tape',color:0x27282b,roughness:.96})
  // In room B, increasing local Z goes left on the illustrated face.
  const print = illustration()
  for (const face of [-1,1]) {
    function panel(rows, side, end, n) {
      const part = sheet(g,face<0 ? print : grip,n,rows.length-1,(u,v,i,j)=>{
        const [h,b] = rows[end>0 ? j : rows.length-1-j]
        const y = station(end*h), w = b*.001
        const f = face<0 ? u : 1-u
        const z = side ? side*gap + (w-gap)*(side>0 ? f : f-1) :
          f<.4 ? -w+(w-gap)*f/.4 : f>.6 ? gap+(w-gap)*(f-.6)/.4 : (f-.5)*gap*10
        const x = camber(y,z) + face*.006
        return face<0 ? [x,y,z,.5-z/.24,.5+y/(half*2)] : [x,y,z,z,y]
      })
      part.name = face<0 ? 'Lacquered longboard underside' : 'Abrasive grip'
    }
    panel(body,0,1,10)
    for (const end of [-1,1]) for (const side of [-1,1]) panel(tips,side,end,1)
  }

  // One continuous rounded edge, including the two open drop-through slots.
  // At the tip the last station tapers into the straight inner edge.
  const side = [...body, ...tips.slice(1)]
  side.unshift(...tips.slice(1).reverse().map(([y,w])=>[-y,w]))
  const outline = [...side.map(([y,w])=>[y,-w]), [452,-13],[375,-13],[375,13],[452,13],
    ...side.reverse(),[-452,13],[-375,13],[-375,-13],[-452,-13]]
  const count = outline.length
  let length = 0
  const rim = outline.map(([y,z],i)=>{
    const [a,b] = outline[(i+count-1)%count], [c,d] = outline[(i+1)%count]
    const l = hypot(y-a,z-b), r = hypot(c-y,d-z)
    length += l*.001
    const dy = (z-b)/l+(d-z)/r, dz = (a-y)/l+(y-c)/r
    const k = .002/(dy*dy+dz*dz)
    return [station(y),z*.001,dy*k,dz*k,length]
  })
  const ply = [
    [-6,0,0x594033],[-5.65,.76,0x77513b],[-4.9,1.1,0xd6ad7f],
    [-3,1.1,0x97623f],[-2.6,1.1,0xd9b78d],[-.2,1.1,0xb48a60],
    [0,1.1,0x734e35],[.25,1.1,0xc8945e],[2.7,1.1,0xe2b584],
    [3.2,1.1,0x97623f],[4.3,1.1,0xe3c493],[5.1,.8,0xc29975],
    [5.2,.63,0x2c2826],[6,0,0x242426]
  ]
  const colors = [], wood = mat(0xffffff,{vertexColors:true,roughness:.42})
  const edge = sheet(g,wood,count,ply.length-1,(u,v,i,j)=>{
    const [y,z,dy,dz,s] = rim[i%count], [x,b,c] = ply[j]
    const tint = new T.Color(c).multiplyScalar(.97+.05*cos(317*s+j*.17))
    colors.push(tint.r,tint.g,tint.b)
    return [camber(y,z)+x*.001,y+b*dy,z+b*dz,s+(i===count?length:0),x*.001]
  },1,1,true)
  edge.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  edge.name = 'Rounded maple laminations'
}

function wheel(truck,side) {
  const g = group(truck,'Turquoise wheel',-.054,0,track*side)
  g.rotation.x = side*Math.PI/2
  // Spun lip, softened contact patch and two recessed bearing seats.
  const tire = mat(0xffffff,{name:'Sea glass urethane',vertexColors:true,roughness:.54})
  const profile = [
    [.025,-.022],[.027,-.0248],[.0405,-.025],[.043,-.0244],
    [.0441,-.022],[.0445,-.016],[.0446,.006],[.0443,.019],
    [.0437,.0235],[.042,.025],[.032,.025],[.031,.0245],[.025,.0245],
    [.0237,.0223],[.0237,-.021],[.025,-.022]
  ]
  const tread = turn(g,tire,0,0,0,profile,32)
  const colors = []
  for (const [r,y] of profile) for (let i=0;i<=32;i++) {
    const color = new T.Color(r<.027 ? 0x46969f : r<.043 ? 0x63b7bc : 0x568f8e)
    color.multiplyScalar(1+.046*sin(tau*i/8+154*y)+.032*cos(410*y))
    colors.push(color.r,color.g,color.b)
  }
  tread.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  tread.name = 'Worn rolling surface and rounded lips'
  turn(g,mat(0x182433,{roughness:.46}),0,0,0,[
    [.0108,-.013],[.017,-.013],[.019,-.017],[.0238,-.017],[.0238,.017],
    [.019,.017],[.017,.013],[.0108,.013],[.0108,-.013]
  ],20).name = 'Recessed hub'
  turn(g,'steel',0,0,0,[
    [.004,.010],[.011,.010],[.011,.013],[.010,.014],[.004,.014]
  ],16)
  rod(g,'steel',0,-.014,0,0,-.009,0,.011,.011,10)
  rod(g,'blackMetal',0,.0139,0,0,.0145,0,.0092,.0092,16)
  rod(g,'steel',0,.0144,0,0,.019,0,.0074,.0074,6)
  rod(g,'chrome',0,.019,0,0,.0202,0,.004,.0036,10)
}

function truck(root,end) {
  const g = group(root,end>0 ? 'Nose truck' : 'Tail truck',0,end*axle)
  if (end<0) g.rotation.x = Math.PI
  const alloy = mat('aluminum',{color:0xc8c6c4,metalness:.69,roughness:.34})
  box(g,'blackMetal',.0068,0,0,.0016,.074,.062,.0006,1)
  box(g,alloy,.0097,0,0,.0046,.073,.060,.0015,1)
  box(g,alloy,-.0024,0,0,.020,.069,.0245,.002)
  for (const z of [-.0205,.0205]) for (const y of [-.028,.028]) {
    rod(g,'steel',.0119,y,z,.0124,y,z,.0053,.0042,10)
    rod(g,'blackMetal',.0124,y,z,.01255,y,z,.002,.002,6)
    rod(g,'steel',-.006,y,z,-.007,y,z,.006,.006,10)
    rod(g,'chrome',-.007,y,z,-.0117,y,z,.0051,.0051,6)
    rod(g,'steel',-.0117,y,z,-.0134,y,z,.0027,.0021,8)
  }
  // A one-piece cast hanger. The shoulders extend around the pivot and
  // spread down into the bushing boss before tapering back to the axle.
  const span = [[0,14,23,-3],[8,13.5,21,-3],[14,12,16,-1.8],
    [21,11,13,-.4],[37,10,10.6,0],[63,8.8,8.8,0],[80,8,8,0]]
  const stations = [...span.slice(1).reverse().map(([z,...r])=>[-z,...r]), ...span]
  sheet(g,alloy,14,stations.length-1,(u,v,i,j)=>{
    const [z,w,h,dy] = stations[j]
    return [-.054+.001*w*cos(u*tau),.001*(dy+h*sin(u*tau)),.001*z,u*.067,.001*z]
  },1,1,true).name = 'Cast aluminium hanger'
  rod(g,'steel',-.054,0,-.113,-.054,0,.113,.004,.004,12)
  rod(g,'blackMetal',-.009,.025,0,-.021,.021,0,.012,.0105)
  rod(g,alloy,-.017,.023,0,-.054,.009,0,.008,.011)
  const pin = group(g,'Kingpin and bushings',-.009,-.024)
  pin.rotation.z = Math.PI/2-.205
  const bush = mat(0x823e2c,{roughness:.47})
  rod(pin,alloy,0,0,0,0,.015,0,.012,.016)
  rod(pin,bush,0,.014,0,0,.036,0,.015,.014,16)
  rod(pin,'steel',0,.032,0,0,.036,0,.016,.016,16)
  rod(pin,bush,0,.044,0,0,.059,0,.014,.012,16)
  rod(pin,'steel',0,.058,0,0,.061,0,.013,.011,16)
  rod(pin,'chrome',0,.061,0,0,.068,0,.0088,.0088,6)
  rod(pin,alloy,0,.068,0,0,.070,0,.005,.0044,12)
  wheel(g,-1)
  wheel(g,1)
}

export function longboard(p) {
  const lean = .136
  // The rounded maple edge bears on the floor. The mounting plate projects
  // the last five millimetres from the back of the deck to the window wall.
  const g = group(p,'Illustrated longboard',4.855-half*sin(lean)-.006*cos(lean),
    (half+.0011)*cos(lean)+.0043*sin(lean),1.496)
  g.rotation.z = -lean
  deck(g)
  truck(g,1)
  truck(g,-1)
  return g
}
