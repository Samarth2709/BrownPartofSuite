import { Float32BufferAttribute } from 'three'
import { group, mat } from '../kit.js'
import { pi, sheet, tau } from '../common/forms.js'

// Estimated placements in the dresser's room-local frame.
const tees = {
  A:{x:1.872, z:2.378, yaw:-.096, color:0x285760, phase:.4},
  F:{x:2.219, z:2.392, yaw: .139, color:0xa28e7e, phase:2.1}
}

const {sin,cos,exp,max,min} = Math
const bell = t => exp(-t*t)
const mix = (a,b,t) => a+(b-a)*t

// Millimetres from the neck opening, height above the jersey, dye value.
// Start on the exposed inside back, roll up over the rib and dip at its seam.
const neck = [
  [-30,-9,.78],[-16,-8.5,.75],[-6,-8,.62],[-3,-7,.42],[-1,-3,.60],
  [0,1,.82],[2,3,1.13],[5,3.2,1],[11,2.4,.91],[12.5,.3,.64],
  [14,1.2,1.08],[17,0,1]
]

// Outward offset, fraction of the loft, dye value. The two turned hems
// disappear into a single continuous roll at the drawer front.
const hems = [
  [5,.97,1.02],[8.5,.89,1.03],[9.5,.76,.96],[8,.67,.82],[4,.61,.55],
  [3.2,.56,.35],[4.1,.52,.56],[7,.48,.91],[7.2,.41,.84],[5,.37,.65],
  [3,.34,.47],[2.5,.30,.32],[4,.25,.60],[8.5,.19,.94],[8,.08,.81],[0,0,.48]
]

// Twelve spans per straight edge and four per bend. Station six lines
// up with the centre of the back neck.
function edge(i,phase) {
  const side=Math.floor(i/16), k=i%16, a=max(0,k-12)*pi/8
  const s=.86*(min(k,12)/6-1)+.14*sin(a), t=.86+.14*cos(a)
  const [u,v]=[[-s,t],[-t,-s],[s,-t],[t,s]][side]
  const angle=side*pi/2+a
  const x=133*u+3*sin(4*v+phase)+1.6*u*cos(10*v-phase)
  const z=149*v-15*max(0,v)**2*u*u+2.2*cos(5*u+phase)+1.2*sin(12*u-phase)
  return {x,z,h:loft(x,z,phase),nx:-sin(angle),nz:cos(angle)}
}

function loft(x,z,phase) {
  // Short gathered ridges pull away from the shoulder binding. The long
  // diagonal tuck below the arm fades out across the pressed chest.
  const shoulder=bell((z-113)/38)
  const pucker=sin(.104*x-.063*z+phase)+.44*cos(.147*x+.06*z)
  const tuck=(x+101-.28*z+6*sin(.04*z+phase))/13
  return 23+1.6*sin(.042*x+.017*z+phase)+.9*cos(.061*z-.02*x)
    +shoulder*(3+1.8*pucker)-3*bell(tuck)*bell((z-23)/92)
    +1.8*bell((z+123+.15*x)/15)*cos(.031*x+phase)
}

export function foldedTee(parent,id) {
  if(id!=='A' && id!=='F') return
  const {x,z,yaw,color,phase}=tees[id]
  const g=group(parent,'Folded cotton T-shirt · '+id,x,.658,z,yaw)
  const jersey=mat('cotton',{color,vertexColors:true})
  const n=64, chest=13, rim=neck.length+chest, end=rim+hems.length+1
  const outline=Array.from({length:n},(_,i)=>edge(i,phase))
  const colors=[]
  function vertex(x,y,z,shade,s=x,t=z) {
    const yarn=.045*sin(.72*z+.085*x+phase)+.029*cos(.39*z-.18*x)
    const c=shade*(1+yarn)
    colors.push(c,c,c)
    return [x/1000,y/1000,z/1000,s/1000,-t/1000]
  }
  const cloth=sheet(g,jersey,n,end,(_,__,i,j)=>{
    if(!j) return vertex(0,16,85,.82)
    if(j===end) return vertex(0,0,0,.48)
    i%=n
    const p=outline[i]
    if(j<=rim) {
      const [r,lift,dye]=neck[min(j,neck.length)-1]
      const a=tau*(i-6)/n, t=max(0,(j-neck.length)/chest)
      const u=mix(-(72+r)*sin(a)*(1+.06*cos(a)),p.x,t)
      const v=mix(85+(42+r)*cos(a)-2*sin(2*a+phase),p.z,t)
      return vertex(u,loft(u,v,phase)+lift,v,dye)
    }
    const [width,f,shadow]=hems[j-rim-1]
    const front=max(0,-p.nz)
    const roll=mix(width,12*Math.sqrt(4*f*(1-f)),front)
    const slip=(1-f)*(3*sin(.048*p.z+phase)+2*cos(.064*p.x))
    const shade=mix(shadow,.64+.38*Math.sqrt(f),front)
    // Unroll the texture in the direction of the local edge normal.
    return vertex(p.x+p.nx*roll+slip,p.h*f,p.z+p.nz*roll-2*(1-f),shade,
      p.x+p.nx*38*(1-f),p.z+p.nz*38*(1-f))
  },1,1,true)
  cloth.name='Heathered jersey · crew neck and turned hems'
  const geo=cloth.geometry, stride=n*6
  // Each pole closes with one triangle per station.
  geo.setIndex(Array.from(geo.index.array).filter((_,k)=>
    k<stride ? k%6>=3 : k>=(end-1)*stride ? k%6<3 : true))
  for(let i=0;i<=n;i++) {
    geo.attributes.normal.setXYZ(i,0,1,0)
    geo.attributes.normal.setXYZ(end*(n+1)+i,0,-1,0)
  }
  geo.setAttribute('color',new Float32BufferAttribute(colors,3))
  return g
}
