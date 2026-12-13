import * as T from 'three'
import { group, mat } from '../kit.js'
import { seeded, sheet } from '../common/forms.js'

const { sin, cos, abs, exp, min, max, hypot } = Math
const bell = (x,w) => exp(-x*x/(w*w))
const cut = .38

// A pulled ink print on the front panel. Each knot describes the brush
// centre and half width in the flat pattern, seen from the room.
let fabric
function printFabric() {
  if (fabric) return fabric
  const n=512, rand=seeded(3571), ink=new Uint32Array(n*n).fill(0x292230)
  function stroke(color,knots,dry=.12) {
    const curve=new T.CatmullRomCurve3(knots.map(k=>new T.Vector3(...k)),false,'catmullrom',.46)
    const steps=Math.ceil(1.65*curve.getLength())
    const path=curve.getPoints(steps)
    for(let i=0;i<=steps;i++) {
      const a=path[max(0,i-1)], b=path[min(steps,i+1)], p=path[i]
      const dx=b.x-a.x, dy=b.y-a.y, f=p.z/hypot(dx,dy)
      p.nx=-dy*f
      p.ny=dx*f
    }
    // Separate bristle lengths leave ragged ends. Short gaps and ridges
    // of lighter pigment follow the direction of the stroke through turns.
    const hairs=Math.ceil(3.2*max(...knots.map(k=>k[2])))
    for(let j=0;j<hairs;j++) {
      const t=2*(j+rand())/hairs-1
      const skip=dry*(.35+t**6)
      const start=Math.floor(steps*skip*rand()*.43), end=steps*(1-skip*rand())
      const strength=.97+.09*rand()+.03*sin(j*.31)
      const channel=bit=>min(255,Math.round(((color>>bit)&255)*strength))
      const rgb=channel(16)<<16|channel(8)<<8|channel(0)
      for(let i=start;i<end;i++) {
        if(rand()<skip*.038) { i+=Math.floor(rand()*13);continue }
        const p=path[i], x=Math.floor(p.x+t*p.nx), y=Math.floor(p.y+t*p.ny)
        if(x>=0 && y>=0 && x<n && y<n) ink[x+y*n]=rgb
      }
    }
  }

  // Graphite sweeps visible below the colour, and a red return at the hem.
  stroke(0x453544,[[17,96,34],[152,131,66],[361,65,32],[485,79,17]])
  stroke(0x473b49,[[-22,417,43],[158,404,48],[305,451,43],[530,414,19]])
  stroke(0x73626b,[[532,431,20],[341,460,8],[197,420,15],[-30,412,4]],.32)
  stroke(0x938079,[[489,452,4],[324,469,4],[185,438,7],[49,423,1]],.37)
  stroke(0xcc3540,[[461,303,17],[487,351,16],[498,395,1]])
  // Broad dry passes, then the tighter turns of the orange overprint.
  stroke(0xb43829,[[19,334,44],[125,187,94],[280,138,103],[449,190,57]],.19)
  stroke(0xf95630,[[73,358,57],[119,197,81],[205,92,66],[338,26,7]])
  stroke(0xff801e,[[30,254,22],[138,129,61],[260,109,72],[424,152,47],[475,130,4]])
  stroke(0x95292c,[[81,377,5],[211,239,67],[345,192,43],[464,222,18]])
  stroke(0xff6922,[[66,303,14],[151,279,36],[327,179,63],[444,167,46],[481,202,3]])
  stroke(0xf54b25,[[454,162,14],[389,269,83],[265,342,59],[97,383,7]])
  stroke(0xff8126,[[493,231,1],[426,307,33],[301,325,56],[178,328,6]])
  stroke(0xffac42,[[53,225,4],[166,134,26],[307,102,5],[391,119,1]],.31)
  stroke(0x60232d,[[454,172,2],[411,248,19],[362,299,14],[298,385,1]])
  stroke(0xff9a22,[[466,224,15],[389,302,23],[290,337,11],[230,397,2]])
  stroke(0xff5840,[[12,334,6],[89,339,19],[204,288,4]],.26)
  stroke(0xffb156,[[213,266,2],[308,192,14],[403,162,3]],.29)
  stroke(0x3b202e,[[38,315,1],[83,224,7],[179,181,12],[251,144,1]])
  stroke(0xffe1ab,[[58,276,2],[125,210,14],[201,183,5],[279,130,1]],.24)
  stroke(0xffb29b,[[59,132,6],[116,93,3],[185,76,1]],.32)
  stroke(0xeba180,[[103,372,1],[171,343,4],[244,344,1]],.35)
  stroke(0x492438,[[350,394,2],[425,360,7],[454,325,1]],.24)
  stroke(0xcd341c,[[418,132,5],[348,122,9],[272,151,6],[201,269,2]],.34)
  stroke(0xff6942,[[283,389,2],[404,327,16],[448,247,7],[400,129,2]],.18)
  stroke(0xffb734,[[453,313,2],[411,354,9],[290,373,1]],.31)
  stroke(0x892732,[[112,402,2],[302,313,4],[357,255,2],[326,193,1]],.16)
  stroke(0xffdaa2,[[182,196,1],[161,263,3],[126,308,3],[94,321,1]])
  stroke(0xff9352,[[12,350,1],[79,374,4],[258,316,1]],.2)
  stroke(0xf66536,[[214,67,1],[279,36,3],[380,33,1]])
  for(let i=0;i<72;i++) {
    const x=rand()*472+20, y=rand()*348+40, r=.6+3*rand()**3
    stroke([0xf55525,0x65222b,0xffc76e][i%3],[[x,y,r],[x+rand()*13,y-6,.4]],.25)
  }

  const rgba=new Uint8ClampedArray(4*n*n).fill(255)
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const edge=min(x,y,n-1-x,n-1-y), along=x+y
    const wear=max(0,1-edge/13)
    const stitch=edge===5 && along%6<4
    const slub=((x+y)%2-.5)*6+(rand()+rand()-1)*17
    const fade=slub+wear*rand()*32+(stitch?43:0)
    const c=ink[x+y*n], k=4*(n-1-x+y*n)
    rgba[k]=(c>>16)+fade
    rgba[k+1]=((c>>8)&255)+fade
    rgba[k+2]=(c&255)+fade
  }
  const map=new T.DataTexture(new Uint8Array(rgba.buffer),n,n)
  map.name='Tangerine and coral · pulled ink'
  map.colorSpace=T.SRGBColorSpace
  map.repeat.set(1/cut,1/cut)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=8
  map.needsUpdate=true
  fabric=mat('cotton',{color:0xffffff,map,roughness:.93,userData:{bakeColor:0xbf6741}})
  return fabric
}

const cx=.409, cz=-1.238, yaw=-.453
const C=cos(yaw), S=sin(yaw)

// One ridge of slack beside the narrow depression of a pulled stitch.
function pinch(s,t,drift,length) {
  const q=s+t*(drift-.22*t)
  return (bell(q+.081,.076)*.54-bell(q,.047))*bell(t-.09,length)
}

// Pattern coordinates run from -1 to +1. Both cloth panels share a cut
// edge. The extra strip between them describes the turned seam in mm.
function point(a,b,side,reach=0,lip=side*3.2) {
  const A=1-a*a, B=1-b*b
  const rear=bell(a+1,.38)*bell(b+1,.55)
  const slack=.0016*sin(9*a+5*b)+.0012*sin(13*b-4*a)+.0007*cos(18*a-21*b)
  let x=a*(.175-.011*B+reach*.001+slack)+.0054*rear+.0035*B
  let z=-b*(.177-.012*A+reach*.001-slack)-.004*A
  const seam=.032+.004*a-.005*b+.0025*sin(4*b+1.7*a)+.52*slack+.007*b**4
    +.010*bell(a-1,.28)*bell(b+1,.43)+.006*bell(a+1,.28)*bell(b-1,.36)
  let y=seam+lip*.001
  if(side>0) {
    const draw=.006*pinch(a-.68,1-b,.37,.31)+.004*pinch(a-.5,1-b,.14,.23)
      +.008*pinch(b+.56,1-a,-.57,.46)+.004*pinch(b-.37,1-a,.28,.3)
      +.006*pinch(b-.8,1+a,.68,.42)+.006*pinch(a+.33,1+b,-.4,.28)
      +.004*pinch(a-.72,1+b,.63,.32)
    const fullness=.061-.007*b+.004*cos(3*a+2*b)-.004*bell(a-.05,.45)*bell(b-.26,.27)
    y+=fullness*(A*B)**.63+min(1,13*A*B)*(draw-.72*slack)
  } else if(side<0) {
    // The insert flattens on the seat and bridges the gap between pads.
    const gap=cz-S*x+C*z+1.3305
    const seat=.001648+.002*a+.0024*b-.00305*bell(gap,.051)+.00027*bell(a-.18,.23)
    y+=(seat-y)*Math.sqrt((1-a**6)*(1-b**6))
  }

  // Roll the trapped tip up the backrest. Bend around the stitching
  // line, preserving the separation of the printed and natural cotton.
  const into=.258-(cx+C*x+S*z)
  if(into>0) {
    const r=.054, angle=min(1.29,into/r), tail=into-angle*r
    const dx=into-(r+.031-y)*sin(angle)-tail*cos(angle)
    y=.031+r-(r+.031-y)*cos(angle)+tail*sin(angle)
    x+=C*dx
    z+=S*dx
  }
  return [x,y,z]
}

// More samples near the gathered edges than across the broad crown.
const axis=u=>{
  const t=2*u-1
  return t+.21*t*(1-t*t)
}
const welt=[
  [0,-3.2,0xd9ccb9],[1.6,-1.6,0xf5e9d5],[2.9,-.65,0xeadac6],
  [3.1,.05,0xbba991],[2.2,.55,0x392834],[3.2,1.3,0x68515b],
  [2.1,2.5,0x483541],[0,3.2,0x382b38]
]

export function printed(p) {
  const g=group(p,'Printed cushion · tangerine brushwork',cx,.46,cz,yaw)
  const n=40
  sheet(g,printFabric(),n,n,(u,v)=>{
    const a=axis(u), b=axis(v)
    return [...point(a,b,1),cut*(a+1)/2,cut*(b+1)/2]
  }).name='Printed cotton · gathered corners'
  sheet(g,mat('cotton',{color:0xe2d6c4}),n,n,(u,v)=>{
    const a=axis(u), b=axis(1-v)
    return [...point(a,b,-1),cut*(a+1)/2,cut*(1-b)/2]
  }).name='Unbleached backing'

  const colors=[]
  const binding=mat('cotton',{vertexColors:true,color:0xffffff})
  const rim=sheet(g,binding,4*n,welt.length-1,(u,v,i,j)=>{
    const t=axis((i%n)/n), k=Math.floor(i/n)%4
    const a=k===0?t:k===1?1:k===2?-t:-1
    const b=k===0?-1:k===1?t:k===2?1:-t
    const [reach,lip,dye]=welt[j]
    const s=i%(4*n)
    const wear=1+.065*sin(s*1.81)+.048*cos(s*.77)
    const tint=new T.Color(dye).multiplyScalar(wear)
    colors.push(tint.r,tint.g,tint.b)
    return [...point(a,b,0,reach,lip),4*cut*u,.001*lip]
  },1,1,true)
  rim.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  rim.name='Turned edge · two-tone welt'
  return g
}
