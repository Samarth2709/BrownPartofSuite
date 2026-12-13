import * as T from 'three'
import {group,mat,ball} from '../kit.js'
import {sheet,seeded,pi,tau} from '../common/forms.js'

const {abs,sin,cos,hypot,min,exp}=Math
const bell=x=>exp(-x*x)
const ramp=(a,b,v)=>T.MathUtils.smoothstep(v,a,b)

// Leave the metric UVs to the cotton twill normal and roughness maps. The
// second set follows the cut edges, so even very fine threads can mip away.
function thread(d,s){
  if(abs(d)>1.05)return 0
  const loop=cos(tau*s/3.2)
  return (.29-.17*loop)*bell(d/.36)-(.13+.09*loop)*bell((d-.42)/.53)
}

function dye(peak){
  const w=peak?384:448,h=peak?96:704
  const data=new Uint8Array(w*h*4),random=seeded(720)
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){
    const x=(i+.5)/4,y=(j+.5)/4
    let value=.783+.09*(random()-.5)+.04*sin((x+y)*5.7)
    if(peak){
      for(const row of [5.5,9.5,13.5,17.5])value+=thread(y-row,x+.15*row)
    }else{
      const d=min(x,112-x)
      if(d<7)value+=thread(d-3.1,y)-.38*bell(d/.78)+.12*bell((d-1.55)/.72)
      value+=thread(y-5,x)
      // Compensate for the narrowing gore so the eyelet stays circular.
      if(abs(x-56)<8&&abs(y-102)<5){
        const dx=.61*(x-56),dy=y-102,r=hypot(dx,dy)
        const stitches=cos(26*Math.atan2(dx,dy))
        value*=.055+.945*ramp(1.05,1.9,r)
        value+=(.13+.09*stitches)*bell((r-2.38)/.74)-.14*bell((r-3.27)/.45)
      }
    }
    const c=min(255,Math.round(value*255))
    data[k++]=c;data[k++]=c;data[k++]=c;data[k++]=255
  }
  const map=new T.DataTexture(data,w,h)
  map.channel=1
  map.wrapS=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

const finishes=[]
function cloth(p,peak,n,m,point){
  const material=finishes[+peak]??=mat('denim',{color:peak?0x324867:0x4c6889,roughness:.924,
    side:T.DoubleSide,vertexColors:true,map:dye(peak)})
  const color=[],cut=[]
  const obj=sheet(p,material,n,m,(u,v,i,j)=>{
    const [x,y,z,s,t,a,b,k]=point(u,i,j)
    cut.push(a,b)
    color.push(k,k,k)
    return [x*.001,y*.001,z*.001,s*.001,t*.001]
  },1,1,!peak)
  obj.geometry.setAttribute('uv1',new T.Float32BufferAttribute(cut,2))
  obj.geometry.setAttribute('color',new T.Float32BufferAttribute(color,3))
  return obj
}

// Millimetres about the original cap pivot. Both pieces follow the same
// transverse bend and downward pitch along the visor's insertion line.
function bend(x,z){
  const roll=(x/96.8)**2
  return -13.35-.159*(z-109)-roll*(22+29.67*roll)
}

// Radius, height, remaining pull of the edge, length up the gore, tint.
// The first few sections turn under into the shadow of the sweatband.
const crown=[
  [.935,  0,1, -7,.30],[.949, 1,1, -5,.48],[.982,-.9,1, -2,.75],
  [.996,-.4,1, .7,1.06],[1,1.2,1,2.3,1.12],[1,4,1,5,.97],
  [.999,  8,.99,  9,1.04],[1.003,15,.95,16,.99],[1.007,22,.88,24,1],
  [1.009,29,.79,32,1],[1.004,36,.69,40,1],[.994,44,.59,49,1],
  [.973, 53,.49,59,1],[.942,62,.40,69,1],[.894,71,.30,80,1],
  [.828, 79,.21,91,1],[.735,87,.13,104,1],[.628,94,.08,117,1],
  [.509,99.5,.04,130,1],[.383,103.3,.02,143,1],[.252,105.6,0,156,1],
  [.122,106.5,0,169,.94],[.036,106.4,0,175,.51]
]
const cuts=[0,.015,.041,.102,.195,.296,.398,.5,.602,.704,.805,.898,.959,.985]

function panels(p){
  const n=cuts.length
  cloth(p,false,6*n,crown.length+1,(u,i,j)=>{
    const panel=Math.floor(i/n),q=cuts[i%n],a=tau*(panel+q)/6
    const s=sin(a),c=cos(a)
    // The dark inner fold slips behind the glasses, down at the temples
    // and into the hair under the ear pads.
    if(j<2){
      const y=-46+23*ramp(.35,.78,c)+50*ramp(.18,.64,-c)
      return [(80+2*j)*s,y+4*j,(82+2*j)*c+16,95*(panel+q),-40+4*j,panel+q,(j-2)/18,.28+.07*j]
    }
    const [r,h,pull,v,shade]=crown[j-2]
    const front=ramp(.01,.35,c),side=1-front
    const fullness=1+.14*front*pull*sin(2*a)**2
    const bx=96*s*fullness,bz=121*c*fullness-6
    const edge=(3-10*c)*side+front*bend(bx,bz)
    // Loose diagonal folds above the rigid insert. Their crests taper out
    // into the flatter front panels and under the headphone band.
    const slack=(1-.70*front)*ramp(4,17,v)*(1-ramp(83,148,v))
    const tuck=v-30-7*sin(3*a+.5)-4*sin(7*a)
    const fold=slack*(2.1*bell((tuck+8)/7)-3.3*bell(tuck/5.7)
      +1.22*sin(8*a+v*.069)+.86*sin(13*a-v*.101)+1.09*cos(4*a+v*.108))
    const seam=q===0 ? -1.15 : (q===.015||q===.985) ? .48 : 0
    const rise=ramp(47,156,v)
    const relief=fold+seam*ramp(0,10,v)*(1-ramp(139,175,v))
    const bulge=(1-rise)*relief
    const x=bx*r+bulge*s+1.5*sin(3*a+.07*v)*slack
    const z=(bz+6)*r-6+bulge*c
    const y=h+pull*edge+rise*relief
    const wash=1+.031*sin(5*a+.09*v)+.028*cos(11*a-.052*v)+.029*fold+.083*seam
    const warp=panel+q-(1-r)*sin(tau*q)/tau
    return [x,y,z,112*(panel+q),v,warp,v/176,shade*wash]
  })
}

// Trace the upper face, around the binding, then back along the underside.
// Insets are distances along the outline normal, not a scaled-down ellipse.
const edge=[
  [0,2.35,.58],[.31,2.45,.86],[.6,2.45,1],[1,2.45,1],
  [11,2.45,1.03],[7,2.45,1.04],[3,2.46,1.1],[1,2.47,1.16],
  [-.65,2.24,1.21],[-1.79,1.43,1.17],[-2.2,0,1.01],
  [-1.79,-1.43,.88],[-.65,-2.24,.8],[1,-2.47,.73],[3,-2.46,.72],
  [7,-2.45,.72],[11,-2.45,.71],[1,-2.45,.71],[.6,-2.45,.65],[.31,-2.45,.52],[0,-2.35,.37]
]
function visor(p){
  const arc=[]
  const n=42,m=edge.length-1,reach=142.9
  const {geometry}=cloth(p,true,n,m,(u,i,j)=>{
    const a=pi*(.5-u),s=sin(a),c=cos(a)
    const x0=96.8*s*(1-.09*c*c),z0=39+reach*c
    const dx=reach*s,dz=96.8*c*(.91+.27*s*s),length=hypot(dx,dz)
    const nx=dx/length,nz=dz/length
    if(!j)arc.push(i?arc[i-1]+length*pi/n:0)
    const root=1.165*(1-2*u),rx=87*sin(root),rz=115*cos(root)-6
    const [step,h,k]=edge[j],inside=j<4||j>m-4
    const d=inside?12:step
    const f=inside?step:1
    const x=rx+(x0-d*nx-rx)*f,z=rz+(z0-d*nz-rz)*f
    const y=bend(x,z)+h
    const wear=1+.029*sin(x*.27+z*.083)+.032*cos(x*.092-z*.134)
    const inset=d+(1-f)*hypot(x0-d*nx-rx,z0-d*nz-rz)
    return [x,y,z,x,z+.25*h,(arc[i]+.1*h)/96,(inset+2.3)/24,k*wear]
  })
  // Fold the binding over both short ends and close the edge in the band.
  const index=Array.from(geometry.index.array)
  for(const i of [0,n])for(let j=0;j<m/2;j++){
    const a=i+j*(n+1),b=i+(m-j)*(n+1),c=a+n+1,d=b-n-1
    if(i)index.push(a,b,c)
    else index.push(a,c,b)
    if(c!==d){
      if(i)index.push(b,d,c)
      else index.push(b,c,d)
    }
  }
  for(let i=0;i<n;i++){
    const b=m*(n+1)+i
    index.push(i,b,i+1,i+1,b,b+1)
  }
  geometry.setIndex(index)
  geometry.computeVertexNormals()
}

export function headwear(p){
  const cap=group(p,'Six-panel cap',0,.025,-.002)
  panels(cap)
  visor(cap)
  ball(cap,mat('cotton',{color:0x415575}),0,.10735,-.006,.00785,.0046,.00785,16)
  return cap
}
