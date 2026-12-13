import { Float32BufferAttribute } from 'three'
import { group, mat } from '../kit.js'
import { sheet, tau } from '../common/forms.js'

const { abs, cos, sin, sqrt, min, max, exp, hypot } = Math
const bell = t => exp(-t*t)
const knit = color => mat('cotton',{ color, vertexColors:true, roughness:.97 })

// A gathered valley with a soft ridge to either side.
function crease(t) {
  return (1.65*t*t-1)*bell(t)
}

function casePanel(u,v) {
  const a=abs(u), b=2*v-1, corner=(u*b)**4
  const fill=sqrt((1-a**2.55)*(1-abs(b)**3.1))
  const toe=bell((u-.93)/.24)*bell(v/.18)
  const x=u*(.347+.014*b*b)+.005*sin(6*v-1.3)+.003*sin(11*v+2*u)
    +.013*toe-.009*v**3
  const top=.438+.020*u-.024*bell((u+.14)/.35)+.006*sin(6*u)
    -.022*corner+.011*bell((u-.77)/.16)
  const hem=.010+.003*sin(9*u)+.002*cos(21*u)+.005*corner
  // The weight spreads the long lower edge into a flat footprint. The
  // case turns under here, leaving the seam just clear of the boards.
  const y=max(0,hem+(top-hem)*v-.100*fill*(1-v)**9)
  const z=.126*(v-.51)+.016*v*(1-u)*.5+.009*sin(3*u+v)+.004*sin(10*u-3*v)
    +.004*sin(15*v+4*u)-.015*toe

  // The visible pleats fan out from the pinched corner by the wardrobe.
  const pull=1-u, width=.044+.064*pull
  const folds=bell(pull/.99)*(
    .034*crease((v-.047-.214*pull)/width)
    +.027*crease((v-.073-.409*pull)/(width*1.07))
    +.021*crease((v-.102-.714*pull)/(width*1.32)))
    +.019*crease((u+.37-.38*(1-v))/.083)*bell((1-v)/.32)
    +.016*crease((u-.19+.55*(1-v))/.09)*bell((1-v)/.24)
    +.014*crease((u+.55-.73*v)/.102)*bell(v/.31)
  const loft=.098+.021*(1-v)**3-.018*bell((u+.19)/.36)*bell((v-.59)/.3)
    +.005*cos(5*u-3*v)+.003*sin(16*u+8*v)
  const front=z-.0025-fill*(loft+folds)
  const back=z+.0025+fill*(.92*loft+.005*sin(7*b-3*u))
  return { x,y,front,back,u:u*(.327+.021*u**6),v:.239*b+.022*b**7 }
}

function cushion(parent) {
  const p=group(parent,'Slouched cotton pillow',3.559,0,2.291,.817)
  const nx=40, ny=28
  const bias=t=>t*(1.32-.32*t*t)
  const rows=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>
    casePanel(bias(2*i/nx-1),.5+.5*bias(2*j/ny-1))))
  const cloth=mat('cotton',{color:0x91bbed})
  for(const front of [true,false]){
    sheet(p,cloth,nx,ny,(_,__,i,j)=>{
      const q=rows[j][front ? nx-i : i]
      return [q.x,q.y,front ? q.front : q.back,front ? -q.u : q.u,q.v]
    }).name=front ? 'Gathered face' : 'Back panel'
  }

  // Carry the actual cut edges around both panels. The fine recessed
  // stitch line is flanked by two lips of folded, matching fabric.
  const path=[], colors=[], arc=[0]
  for(let i=0;i<nx;i++) path.push(rows[0][i])
  for(let j=0;j<ny;j++) path.push(rows[j][nx])
  for(let i=nx;i>0;i--) path.push(rows[ny][i])
  for(let j=ny;j>0;j--) path.push(rows[j][0])
  const n=path.length
  for(let i=1;i<=n;i++){
    const a=path[i-1], b=path[i%n]
    arc.push(arc[i-1]+hypot(b.x-a.x,b.y-a.y,b.front-a.front))
  }
  const seam=sheet(p,knit(0x91bbed),n,4,(_,v,i,j)=>{
    const q=path[i%n], a=path[(i+n-1)%n], b=path[(i+1)%n]
    const dx=b.x-a.x, dy=b.y-a.y
    const r=[0,.0021,.0015,.0021,0][j]/hypot(dx,dy)
    const shade=j===2 ? .66 : 1
    colors.push(shade,shade,shade)
    return [q.x+r*dy,q.y-r*dx,q.front+v*(q.back-q.front),arc[i],v*.008]
  },1,1,true)
  seam.name='Folded and stitched welt'
  seam.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
}

// Sweep sections from the wall towards the aisle, tipping down over the
// preceding folds. Rows are centre XYZ, two radii (mm), pitch and twist (deg).
function sections(knots) {
  const rows=[]
  for(let i=0;i<knots.length;i++){
    const a=knots[i-1]||knots[i], b=knots[i], c=knots[i+1], d=knots[i+2]||c
    rows.push(b)
    if(c) rows.push(b.map((x,k)=>(9*(x+c[k])-a[k]-d[k])/16))
  }
  return rows
}

// Curl the ribbing back into the sleeve. The darker inside is continuous
// with the outer knit, including the two raised courses near the edge.
const wrist=[
  [4,.92,.93,.74],[8,.94,1.02,.99],[33,.93,.98,.96],
  [36,.96,1,.82],[39,.96,1,1.05],[42,.91,.90,1],
  [42,.82,.69,.78],[37,.79,.59,.54],[17,.68,.38,.35]
]
const hem=[[7,.95,.92,.98],[11,.88,.77,1],[10,.81,.57,.68],[4,.69,.33,.55]]

function garment(p,name,color,knots,n,phase,finish=hem,trim=false) {
  const rows=sections(knots), end=rows.length-1, last=end+finish.length
  const colors=[]
  const [, , ,w,h]=rows[Math.floor(end/2)]
  let length=0
  const surface=sheet(p,knit(color),n,last+2,(_,v,i,row)=>{
    const j=row-1, k=max(0,min(end,j)), t=k/end
    const [x,y,z,width,rise,pitch,roll]=rows[k]
    const a=tau*i/n, s=sin(a), c=cos(a)
    const angle=pitch*tau/360, twist=roll*tau/360
    if(j<0 || j>last){
      const d=j<0 ? -9 : finish.at(-1)[0]-8
      const tone=j<0 ? .87 : .29
      colors.push(tone,tone,tone)
      return [x/1000,(y-d*sin(angle))/1000,(z-d*cos(angle))/1000,
        a*(w+h)/2000,(length+(j<0 ? -1 : 1)*width*.54)/1000]
    }
    const [advance,sw,sh,shade]=j>end ? finish[j-end-1] : [0,1,1,1]
    if(!i && j>0){
      if(j<=end) length+=hypot(...rows[k].slice(0,5).map((r,l)=>r-rows[k-1][l]))
      else {
        const [d,u,r]=j===end+1 ? [0,1,1] : finish[j-end-2]
        length+=hypot(advance-d,width*(sw-u),rise*(sh-r))
      }
    }
    // A crease travels diagonally as the shoulder turns into the elbow.
    // Shorter folds collect just above the tight band at the wrist.
    const gather=sin(5*a+phase+8*t)+.64*cos(8*a-5*t+phase)+.31*sin(11*a-12*t)
    const tension=sin(3*a+phase-6*t)+.49*sin(6*a+12*t)+.32*cos(4*a-17*t)
    const pull=crease((s-.43*sin(phase+5*t)-.11*cos(8*t))/.22)*max(0,c)
    const ease=min(1,.20+5*t,.27+4*(1-t))
    const puckers=.06*gather+.066*tension+.16*pull
    const fold=1+ease*puckers
    const rib=finish===wrist && j>end ? .024*cos(12*a) : 0
    const across=width*sw*s*(1+.15*c*c)*(fold+rib)
    const up=rise*sh*c*(1+.14*s*s)*(fold+.05*ease*tension+rib)
    const u=across*cos(twist)-up*sin(twist)
    const r=across*sin(twist)+up*cos(twist)
    const d=advance+min(1,.25+5*t)*sw*(4.3*sin(3*a-6*t+phase)+2.6*cos(5*a+7*t))
    const height=y+r*cos(angle)-d*sin(angle)
    const py=height>8 ? height : max(0,height+8)**2/32
    const tone=shade*(1+.45*ease*puckers+rib*2)*(.77+.23*min(1,py/43))
    colors.push(tone,tone,tone)
    return [(x+u)/1000,py/1000,(z-r*sin(angle)-d*cos(angle))/1000,
      a*(w+h)/2000,length/1000]
  },1,1,true)
  surface.name=name
  // The closed end and the shadow inside a cuff end in triangle fans.
  const g=surface.geometry, stride=n*6
  g.setIndex(Array.from(g.index.array).filter((_,i)=>
    i<stride ? i%6>=3 : i>=(last+1)*stride ? i%6<3 : true))
  g.setAttribute('color',new Float32BufferAttribute(colors,3))
  if(trim) {
    // Lay pale piping directly along the sleeve's curving panel joint.
    const {position,normal}=g.attributes
    sheet(p,mat('cotton',{color:0xeee8d7}),4,end,(_,v,i,j)=>{
      const k=(j+1)*(n+1)+n-1, side=k+(i<2 ? -1 : 1)
      const delta=[0,1,2].map(axis=>position.getComponent(side,axis)-position.getComponent(k,axis))
      const f=abs(i-2)*.0035/hypot(...delta)
      const lift=.0028*sin(i*tau/8)-.0004
      const point=delta.map((d,axis)=>position.getComponent(k,axis)+f*d+normal.getComponent(k,axis)*lift)
      return [...point,.0035*i,g.attributes.uv.getY(k)]
    }).name='Ivory piping on blue fleece'
  }
}

function sweatshirts(parent) {
  const p=group(parent,'Clothes beside dresser',.067,0,-.048)
  garment(p,'Bunched navy fleece',0x2c3449,[
    [2788,126,2591,117, 70, 0,  6],
    [2801,141,2562,172,126, 0,  3],
    [2796,159,2492,191,175, 0, -8],
    [2809,139,2412,203,169, 0, -5],
    [2818,152,2346,213,156, 0,  6],
    [2791,129,2264,193,148, 0,  9],
    [2808,126,2225,146,101, 0, -3],
    [2803,111,2210,113, 74, 0, -8]
  ],28,2.1)
  garment(p,'Fold of faded blue jersey',0x9fbad6,[
    [2819,286,2557,102,47, 0,  5],
    [2828,293,2512,184,82, 0,  0],
    [2838,309,2430,181,94, 0, -8],
    [2845,311,2347,183,81, 6,-14],
    [2854,281,2267,186,54,16, -9],
    [2895,244,2227,129,36,28, -6],
    [2928,215,2211, 97,21,42, -3]
  ],24,4.5)
  garment(p,'Tumbled navy sleeve',0x28314a,[
    [2892,345,2519, 66,47, -8,  9],
    [2916,420,2460, 95,86,-16, -7],
    [2926,466,2393, 93,82, -5,-18],
    [2921,477,2322,106,75, 19, -5],
    [2904,419,2262, 96,64, 58,  7],
    [2887,346,2243, 84,48, 77, 14],
    [2881,256,2232, 65,43, 92, 12],
    [2890,181,2226, 59,33, 91, -9],
    [2865,136,2228, 54,25,104,-13]
  ],22,.9,wrist)
  garment(p,'Cream sweatshirt folded back',0xece7d9,[
    [2817,409,2586,104,41,  0, 12],
    [2802,428,2547,182,95,  0,  7],
    [2818,449,2480,192,99,-12,  3],
    [2829,504,2418,178,91, -5, 11],
    [2835,559,2366,174,63, 11, 15],
    [2824,551,2314,156,46, 28, 20],
    [2791,505,2272,112,43, 52, 23],
    [2769,445,2259, 91,34, 72, 18]
  ],30,5.3)
  garment(p,'Royal blue sweatshirt',0x26439c,[
    [2786,549,2583, 99, 61,  0,  0],
    [2799,576,2554,164,109,-11,  8],
    [2814,608,2519,167,122, -4, 12],
    [2821,630,2460,140,116, 10, 11],
    [2782,609,2415,135, 86, 27, 16],
    [2748,571,2382,121, 83, 55, 14],
    [2714,501,2364,105, 71, 78,  2],
    [2699,441,2367, 96, 57, 88, -3],
    [2697,385,2377, 76, 46,105,-12]
  ],32,2.93,hem,true)
  garment(p,'Oatmeal shoulder and rolled cuff',0xb5b09f,[
    [2860,686,2577, 66,44,  0,  9],
    [2835,730,2561,104,69,-13,  8],
    [2810,763,2531,127,83, -4, 16],
    [2769,766,2501,105,78, 16, 10],
    [2722,733,2467, 85,66, 37,  6],
    [2682,692,2443, 86,60, 60,-10],
    [2653,662,2421, 63,45, 74,-16],
    [2641,632,2403, 57,36, 76, -7],
    [2635,604,2388, 48,25, 57, 15]
  ],28,4.1,wrist)
}

export function floorPillow(parent,id) {
  if(id!=='D') return
  const p=group(parent,'Floor pillow and sweatshirts · D')
  cushion(p)
  sweatshirts(p)
  return p
}
