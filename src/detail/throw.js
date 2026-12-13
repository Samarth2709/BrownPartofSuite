import * as T from 'three'
import { group, mat, mesh } from '../kit.js'
import { tau } from '../common/forms.js'

// Sections through the doubled throw, arm to seat seam. Millimetres from
// (5, .46, 4.75). Each has X, front and rear margins, then Z/Y pairs.
// The three runs of each section describe the folded hem, the big loose
// turn by the arm, and the roll pushed up against the back cushion.
const folds = [
  [182,105,317,
    154,21,128,38,137,51,178,54,
    113,69,117,100,159,134,182,129,218,142,232,114,236,96,
    257,97,268,114,291,101,296,96,309,65,316,43],
  [167,63,361,
    120,22,81,29,77,50,134,59,
    77,60,74,112,110,148,157,160,212,173,230,112,257,79,
    246,122,275,140,332,136,338,100,359,79,355,47],
  [137,45,382,
    102,25,48,31,58,53,101,66,
    56,64,45,115,110,146,158,174,177,210,222,142,250,85,
    240,116,262,165,310,149,357,128,362,101,376,61],
  [107,36,388,
    109,23,49,25,55,47,94,61,
    56,63,36,106,71,148,155,173,206,211,224,121,281,67,
    246,108,254,159,310,138,349,160,375,114,382,66],
  [72,33,399,
    88,20,51,27,58,51,107,57,
    70,56,61,111,99,159,143,157,168,202,190,99,307,71,
    230,125,245,157,297,161,337,163,375,127,394,63],
  [34,28,401,
    108,17,51,28,44,46,111,52,
    56,60,71,92,105,118,132,180,151,165,176,69,292,72,
    208,106,228,149,257,144,341,167,375,150,400,86],
  [5,32,404,
    133,16,62,22,58,33,98,52,
    58,58,90,71,133,136,153,114,184,68,233,68,315,78,
    174,115,186,151,275,145,313,175,374,177,401,115],
  [-24,36,408,
    150,16,84,23,68,40,138,52,
    73,48,72,75,153,85,157,122,191,85,228,77,301,79,
    169,102,186,136,269,130,311,159,368,197,399,110],
  [-54,38,408,
    149,15,108,25,79,27,138,43,
    106,41,87,76,137,96,173,72,221,71,253,83,307,88,
    219,102,206,148,237,161,325,180,385,210,403,155],
  [-79,36,410,
    136,17,97,26,97,42,142,52,
    52,47,75,74,136,73,176,93,213,70,249,73,299,84,
    190,94,184,135,252,163,304,199,384,212,405,156],
  [-107,43,414,
    129,16,78,25,96,31,169,36,
    50,29,46,54,99,68,160,81,180,61,229,69,307,71,
    244,88,226,117,291,184,343,214,397,245,410,161],
  [-126,49,414,
    123,16,87,26,101,35,158,36,
    64,32,63,57,132,69,143,84,198,83,237,59,330,88,
    196,75,174,124,280,146,323,178,402,265,411,141],
  [-154,46,412,
    114,19,93,26,84,37,139,43,
    83,48,108,70,147,49,186,76,231,61,267,75,306,82,
    196,94,202,124,264,177,334,177,385,214,406,144],
  [-198,51,410,
    122,17,74,28,88,37,144,44,
    78,56,111,77,141,74,207,83,203,97,260,77,329,86,
    226,121,224,151,288,145,337,188,389,175,402,117],
  [-229,49,411,
    130,18,99,27,105,45,160,59,
    122,62,130,78,167,87,213,95,240,113,251,101,295,80,
    229,125,196,156,271,169,333,179,388,140,400,102],
  [-253,47,408,
    137,19,86,29,102,40,171,60,
    113,57,125,91,170,96,219,125,230,102,276,81,328,94,
    245,127,239,146,281,169,309,145,359,142,397,114],
  [-270,90,406,
    151,26,124,31,137,56,173,60,
    133,76,169,87,209,132,231,114,235,117,270,83,311,82,
    259,113,244,142,295,165,327,157,368,149,399,81],
  [-287,146,403,
    215,18,168,38,158,51,234,67,
    150,77,163,96,192,119,242,98,257,91,271,103,296,79,
    242,114,263,121,287,160,320,166,377,143,400,71],
  [-313,142,401,
    208,22,169,27,161,41,202,54,
    142,53,137,92,187,96,224,119,244,93,267,83,299,63,
    248,122,238,152,293,121,325,150,378,143,394,93],
  [-337,151,396,
    230,23,169,37,186,54,228,56,
    178,62,193,84,225,121,227,101,263,110,269,72,338,55,
    255,102,257,134,295,133,345,114,373,108,390,71],
  [-366,186,381,
    245,20,195,26,201,46,253,51,
    179,56,169,90,202,110,229,109,258,109,279,70,321,61,
    261,110,270,131,308,121,338,141,382,102,378,64],
  [-398,219,360,
    266,22,223,32,224,41,252,46,
    219,46,205,69,234,82,249,109,264,100,294,71,314,56,
    286,82,287,113,314,101,339,121,352,70,358,51],
  [-422,234,323,
    279,14,246,23,243,31,268,39,
    237,39,229,57,253,62,253,71,266,83,270,49,282,41,
    279,60,281,87,302,81,316,73,322,56,323,38]
]

// Uniform cubic B-spline along both yarn directions. Circular around the
// folds and clamped at the selvedges. The spline stays inside the cage.
function blend(a,b,c,d,t) {
  const q=1-t
  return (q*q*q*a+(4-6*t*t+3*t*t*t)*b+(4-6*q*q+3*q*q*q)*c+t*t*t*d)/6
}
function sample(rows,s,loop=false){
  const n=rows.length, j=Math.floor(s)
  const row=k=>rows[loop?(k+n)%n:Math.min(n-1,Math.max(0,k))]
  const a=row(j-1),b=row(j),c=row(j+1),d=row(j+2)
  return b.map((v,i)=>blend(a[i],v,c[i],d[i],s-j))
}
function section([x,f,b,...pairs]){
  // Round the inside of each hairpin. Twin controls hold the tucked sides
  // apart even when the surrounding folds are almost parallel.
  const turn=(i,r)=>{
    const k=(i-4)*2
    const z=pairs[k],y=pairs[k+1]
    pairs.splice(k,2,z-r,y-r,z-r,y+r)
  }
  turn(14,7)
  turn(7,6)
  turn(4,5)

  const profile=[
    f+18,0, f,1, f-6,11, f+3,19,
    ...pairs,
    b,32, b,10, b-16,0,
    b*.75+f*.25,-1, (f+b)*.5,-1, b*.25+f*.75,-1
  ]
  return [x,...profile]
}

// Roll both open ends of the pile inwards before closing the last loop.
function flattenEnd(row,x,z,y,reach,loft){
  const n=(row.length-1)/2
  const result=[x]
  for(let i=0;i<n;i++){
    const a=tau*((i<25?i/25*.67:.67+(i-25)/(n-25)*.33)-.082)
    result.push(z-reach*Math.cos(a),y+loft*Math.sin(a))
  }
  return result
}

const {sin,cos,exp}=Math
const bell=(x,width)=>exp(-((x/width)**2))

function drape(x,z,h,station,fade){
  const w=fade*Math.min(1,Math.max(0,h/58))
  // A low diagonal pull from under the front corner. These shears
  // carry the overhang and its underside through the same bends.
  const a=.048*x+.016*z-.009*h
  const X=x-4+w*(5*sin(.031*z-.021*h)+6*sin(.02*x+.014*z+.024*h)
    +9*cos(.015*z+.011*h+.52)-5+15*bell(x-64,86)*bell(h-99,38))
  const draw=bell(z-122,126)
  const tuck=bell(x+58-.42*(h-69),19)
  const gathered=bell(x+329,86)
  const depth=z+fade*(10*bell(z,171)+bell(z,110)*(7*sin(.028*x)+13*bell(x-101,86)))+w*(
    4*cos(a)+2.5*sin(.096*x-.029*z+.042*h)
    +draw*(38*tuck+24*bell(x-78+.58*(h-93),20)-12)
    +bell(z-256,104)*(12*sin(.044*x+.012*h)+6*sin(.083*x-.021*h))
    +gathered*((12*cos(.072*x-.039*h)+10)*bell(z-188,105))-bell(z-398,40))
  const pinch=depth+fade*(
    gathered*bell(depth-175,116)*(36-.67*h)
    +bell(x-101,88)*bell(depth-70,100)*(14*bell(h-42,32)-29*bell(h-96,45))
    +bell(x+101,116)*bell(depth-190,120)*(8-.185*h))
  const Z=pinch+fade*(
    9*bell(x-18,109)*bell(h-11,19)*bell(z-40,92)
    -16*bell(x+243,154)*bell(h-114,52)*bell(z-247,68)
    +bell(z-75,80)*bell(x-73,110)*(
       23*bell(x-102-.74*(h-139),15)+11*bell(x-36-.42*(h-132),14)-8))
  const crease=x+75-.54*(z-345)
  const loft=h+w*(bell(z-152,83)*(12*bell(x+103,81)+18*bell(x-17,81))
    +16*bell(x-104,50)*bell(z-117,77)
    +4.5*sin(a)+3.1*sin(.093*x+.043*z)+1.6*cos(.035*x-.099*Z+.042*h)
    +draw*(17*bell(x+7,49)-12*tuck+5*cos(.051*x+.02*z))
    +gathered*(8*sin(.084*x-.014*z-.021*h)+4*sin(.052*x+.061*z))
    +bell(Z-321,125)*(4-22*bell(crease,21)+9*bell(crease-24,21))
    +bell(Z-207,102)*(-12*bell(x+102,129)+6*cos(.039*x+.067*z))
    +14*bell(x+123,55)*bell(Z-384,75))
  const roll=loft+w*(
    -bell(x+328,84)*bell(Z-146,88)*(31+13*cos(.083*x+.011*Z))
    -12*bell(Z-128,78)*bell(x-29,121)
    +bell(x-29,73)*bell(Z-98,78)*(18-13*bell(x-16+.31*(h-127),13))
    +bell(x+33,157)*bell(Z-201,98)*(14*bell(h-84,49)-5))
  // Let the right-hand return hang down over its underfold, and
  // draw the edge of the lower hem into the stitching line.
  const seam=bell(station-3.2,.22)
  const Y=roll+fade*(
    bell(z-64,70)*bell(h-45,30)*(3.1*sin(.066*x+.04*z)-6)*bell(x-70,110)
    -2.1*seam+1.2*bell(station-2.8,.32)
    +1.4*bell(station-2.6,.84)*sin(.11*x+.017*z))
    +w*(
      -16*bell(Z-160,87)*bell(h-120,52)*bell(x+211,96)
      -11*bell(x+126+.55*(Z-282),15)*bell(Z-360,91)
      -15*bell(x-91+.8*(Z-129),19)*bell(Z-146,73)
      +3.4*sin(.060*x+.054*z+.037*h)*bell(z-197,165))
  // The seat crown eases down at the seam and towards the backrest.
  const seat=2.08-.009*Z-7.25*bell(X+367,49)-4*bell(X-188,59)
    -3.15*bell(X+398,25)-3.45*Math.max(0,(Z-300)/100)
  return [X,Y+seat,Z]
}

function smoothNormals(geo,n,m){
  // Equal weighting keeps the narrow inner bends from inheriting the
  // normal of an adjacent broad surface.
  const pos=geo.attributes.position,index=geo.index.array
  const norms=new Float32Array(pos.array.length)
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3()
  for(let k=0;k<index.length;k+=3){
    a.fromBufferAttribute(pos,index[k])
    b.fromBufferAttribute(pos,index[k+1]).sub(a)
    c.fromBufferAttribute(pos,index[k+2]).sub(a)
    b.cross(c).normalize()
    for(let j=0;j<3;j++){
      const p=index[k+j]*3
      norms[p]+=b.x;norms[p+1]+=b.y;norms[p+2]+=b.z
    }
  }
  geo.setAttribute('normal',new T.BufferAttribute(norms,3))
  geo.normalizeNormals()
  // Both sides of the UV cut meet under the hem.
  const normal=geo.attributes.normal
  for(let i=0;i<=n;i++){
    const first=i*(m+1),last=first+m
    a.fromBufferAttribute(normal,first).add(b.fromBufferAttribute(normal,last)).normalize()
    normal.setXYZ(first,a.x,a.y,a.z)
    normal.setXYZ(last,a.x,a.y,a.z)
  }
}

export function throwBlanket(parent){
  const throwGroup=group(parent,'Folded fleece throw',5,.46,4.75)
  const rows=folds.map(section)
  const left=rows[0],right=rows.at(-1)
  rows.unshift(flattenEnd(left,194,210,52,10,7),flattenEnd(left,193,201,57,68,44))
  rows.push(flattenEnd(right,-433,277,35,39,27),flattenEnd(right,-439,278,32,8,6))
  // Concentrate subdivisions on the exposed rolls, leaving broad spans
  // on the underside where it presses flat against the seat.
  const steps=[2,3,3,4,3,2,2,2,3,2,4,4,4,4,4,4,3,3,4,4,4,3,3,3,2,2,1,1,1,2]
  const stations=steps.flatMap((count,k)=>Array.from({length:count},(_,j)=>k+j/count))
  const n=102,m=stations.length,pts=[],tex=[],index=[],rgb=[]
  // Average distance around the folds away from the two compressed
  // ends. Keep the check continuous through the overhangs.
  const arc=new Float64Array(m+1), margin=7
  for(let i=0;i<=n;i++){
    const [x,...pairs]=sample(rows,(rows.length+1)*i/n-1)
    const profile=Array.from({length:steps.length},(_,k)=>[pairs[2*k],pairs[2*k+1]])
    const fade=Math.min(Math.max(0,(i-5)/9),Math.max(0,(n-i-5)/9),1)
    for(let j=0;j<=m;j++){
      const station=stations[j%m]
      const [z,h]=sample(profile,station,true)
      const [X,Y,Z]=drape(x,z,h,station,fade)
      pts.push(X*.001,Y*.001,Z*.001)
      if(j && i>=margin && i<=n-margin){
        const k=pts.length
        arc[j]+=Math.hypot(pts[k-1]-pts[k-4],pts[k-2]-pts[k-5],pts[k-3]-pts[k-6])/(n+1-2*margin)
      }
      if(i<n&&j<m){
        const p=i*(m+1)+j,q=p+m+1
        index.push(p,q,p+1,p+1,q,q+1)
      }
    }
  }
  for(let j=1;j<=m;j++)arc[j]+=arc[j-1]
  const band=t=>Math.min(1,Math.max(0,-.50-3.1*cos(t*tau)))
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const u=.8*i/n,v=arc[j]
    tex.push(u,v)
    const a=band((u+.5*v)/.131),b=band((v-.5*u)/.137)
    const print=j>12&&j<m-10 ? 1 : .09
    const tint=(j===0||j===m) ? .015 : (.223*a+.21*b)*print+(j===9 ? .10 : 0)
    rgb.push(1-tint,1-tint*1.145,1-tint*1.09)
  }
  for(const i of [0,n]){
    const first=i*(m+1),center=pts.length/3
    pts.push(pts[first*3],i ? .029 : .049,i ? .278 : .210)
    tex.push(i ? .808 : -.008,.32)
    rgb.push(.89,.85,.83)
    for(let j=0;j<m;j++){
      const p=first+j
      if(!i)index.push(p,p+1,center)
      else index.push(p+1,p,center)
    }
  }
  const geo=new T.BufferGeometry()
  for(const [name,array,size] of [['position',pts,3],['uv',tex,2],['color',rgb,3]]){
    geo.setAttribute(name,new T.Float32BufferAttribute(array,size))
  }
  geo.setIndex(index)
  smoothNormals(geo,n,m)
  mesh(throwGroup,mat('terry',{color:0xf0e3da,vertexColors:true}),geo).name='Cream and dusty rose check'
  return throwGroup
}
