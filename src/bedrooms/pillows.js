import {bedLift} from './bearing.js'
import { Float32BufferAttribute } from 'three'
import { group, mat } from '../kit.js'
import { sheet } from '../common/forms.js'

const { abs, cos, sin, exp, sqrt, PI } = Math
const mix = (a,b,t) => a + (b-a)*t
function smooth(t) {
  t=Math.max(0,Math.min(1,t))
  return t*t*(3-2*t)
}
// More samples where the fabric turns under, without starving the crown.
const bias = t => t*(1.29-.29*t*t)

// A tapered valley with two ridges, curling away from a gathered stitch.
function tuck(s, inward, start, drift, width, reach) {
  const t=inward/reach, x=(s-start-drift*t*(1-.22*t))/(width*(1+.4*t))
  return (1.8*x*x-1)*exp(-x*x-t*t)
}

// In D the doubled comforter presses a broad hollow into the back corner,
// with the fabric pinched almost flat at the tip beneath the return fold.
function underDuvet(x,z) {
  const roll=smooth((x-.028)/.11)*smooth((-.16-z)/.095)
  const tip=smooth((x-.14)/.06)*smooth((-.27-z)/.065)
  return 1-.56*roll-.10*tip
}

function pillow(parent, {
  name, color, x, z, yaw, w, d, loft, phase, rumple, nx=17, nz=23,
  open=false, rise=0, headLift=0, spill=false
}) {
  const g=group(parent,name,x,rise ? .6597 : .6593,z,yaw)
  const cloth=mat('cotton',{color})
  const rows=[]
  for(let j=0;j<=nz;j++){
    const v=bias(2*j/nz-1), row=[]
    for(let i=0;i<=nx;i++){
      const u=bias(2*i/nx-1)
      const a=abs(u), b=abs(v)
      const px=u*(w/2-.008*(1-v*v)+.004*v**8)
        +.004*sin(4*v+phase)+.002*u*sin(11*v+phase)
      const pz=v*(d/2-.006*(1-u*u)+.004*u**8)
        +.003*cos(5*u-phase)+.0015*v*sin(12*u+phase)

      // The loose mouth faces the nightstand in D. Its lower flap rests
      // on the fitted sheet and extends beyond the gathered pleats.
      const mouth=open ? smooth((1-a)/.26)*smooth((v-.76)/.24) : 0
      const folds=rumple*(
        .016*tuck(u,1-v,-.42,.16,.083,.34)
        +.010*tuck(u,1-v,-.72,.19,.09,.23)
        +.014*tuck(u,1-v,.14,-.22,.115,.28)
        +.008*tuck(u,1-v,.65,-.34,.09,.32)
        +.010*tuck(u,1+v,.33,.28,.12,.35)
        +.011*tuck(v,1-u,-.56,.14,.069,.41)
        +.008*tuck(v,1-u,.66,-.21,.072,.58)
        +.009*tuck(v,1+u,.42,.28,.08,.52)
        +.007*tuck(v,1+u,-.31,-.25,.07,.38))
      // In C the two headboard edges curl upwards, especially the cream
      // case behind the gray one. Keep the weight on the broad underside.
      const corner=(u*v)**4, lift=headLift*smooth((-u-.22)/.78)
      const seam=.041+.006*sin(4*u+3*v+phase)+.004*cos(8*v-2*u-phase)
        +corner*(.011*cos(phase+2*u)-.015*v)+.48*folds+lift
      const hollow=exp(-((u-.12*v+.11)**2/.24+(v-.08)**2/.16))
      const crown=loft+folds+.37*lift+rumple*(.004*sin(5*u-2*v+phase)
        +.002*sin(9*v+4*u+phase)-.015*hollow)
      const fill=sqrt((1-a**2.45)*(1-b**3.3))
      // The case bears flat in the middle, then follows the shallow ridges
      // of the fitted sheet towards the aisle and the foot of the bed.
      const support=.00046*fill*fill+rise*smooth(v/.4)+(open ? .00045*smooth((u-.4)/.3) : 0)
      const compression=open ? underDuvet(px,pz) : 1
      const top=support+compression*mix(seam+.0019+mouth*.012,crown,fill)
      const bottom=support+compression*mix(seam-.0019,.0035,mouth)*Math.max(0,1-fill/.78)**2
      // The free corner on the aisle side is pulled in. Leave the flap
      // near the lead and the compressed rear corner on their supports.
      const tuckIn=open ? .113*smooth((px-.033)/.184)*smooth((pz+.238)/.415):0
      row.push({px:px-tuckIn,pz,top,bottom,mouth,tu:u*(w/2+.019*u**6),tv:v*(d/2+.017*v**6)})
    }
    rows.push(row)
  }

  // Opposite windings, with the grain following the cloth over the roll.
  sheet(g,cloth,nx,nz,(_,__,i,j)=>{
    const p=rows[nz-j][i]
    return [p.px,p.top,p.pz,p.tu,-p.tv]
  }).name='Crown'
  sheet(g,cloth,nx,nz,(_,__,i,j)=>{
    const p=rows[j][i]
    return [p.px,p.bottom,p.pz+.013*p.mouth,p.tu,p.tv]
  }).name='Compressed underside'

  // Join the actual panel boundaries with a rounded cord. At the opening
  // this cross section folds inwards under the upper hem and back out.
  const edge=[]
  for(let i=0;i<nx;i++) edge.push(rows[nz][i])
  for(let j=nz;j>0;j--) edge.push(rows[j][nx])
  for(let i=nx;i>0;i--) edge.push(rows[0][i])
  for(let j=0;j<nz;j++) edge.push(rows[j][0])
  const count=edge.length, inset=[0,0,.006,.032,.038,.031,.006,0,0]
  const arc=[0]
  for(let i=1;i<=count;i++){
    const a=edge[i-1], b=edge[i%count]
    arc.push(arc[i-1]+Math.hypot(b.px-a.px,b.pz-a.pz,b.top-a.top))
  }
  const steps=open ? 8 : 5
  const tint=[]
  const welt=sheet(g,mat('cotton',{color,vertexColors:true}),count,steps,(_,t,i,j)=>{
    const p=edge[i%count], prev=edge[(i+count-1)%count], next=edge[(i+1)%count]
    const dx=next.px-prev.px, dz=next.pz-prev.pz
    const r=.0023*sin(PI*t)/Math.hypot(dx,dz)
    const f=(1-cos(PI*t))*.5, recess=open ? p.mouth**3*inset[j] : 0
    const shade=.96-13*recess
    tint.push(shade,shade,shade)
    return [p.px-dz*r,mix(p.bottom,p.top,f),p.pz+dx*r+.013*p.mouth*(1-f)-recess,
      arc[i],.007*t+p.mouth*.109*t]
  },1,1,true)
  welt.geometry.setAttribute('color',new Float32BufferAttribute(tint,3))
  welt.name=open ? 'Piping and envelope hem' : 'Self piping'
  if(spill){
    // The near end of C's pillow hangs down in front of the mattress.
    // Bend the assembled case around the same seam axis, so the lower
    // face, upper panel and piping all meet after the bend.
    const bend=(x,y,z)=>{
      const edge=.974+.005*sin(13*x-1.55)
      const run=Math.max(0,z-edge)
      const wrap=Math.min(1.45,run/.067)
      const tail=run-.067*wrap
      const h=.067+y
      return [x,y-h*(1-cos(wrap))-sin(wrap)*tail,z-run+h*sin(wrap)+cos(wrap)*tail]
    }
    for(const piece of g.children){
      const geo=piece.geometry,position=geo.attributes.position
      for(let i=0;i<position.count;i++){
        const px=position.getX(i),sz=z+position.getZ(i)
        const end=smooth((sz-.55)/.585), loose=smooth((px+.166)/.16)
        const lift=.069*smooth((-.049-px)/.176)**1.6
        const [a,b,c]=bend(px,position.getY(i)+lift,sz-.164*end*(1-loose))
        position.setXYZ(i,a,b,c-z)
      }
      geo.computeVertexNormals()
    }
  }
}

// Unfilmed rooms use a flatter single insert with a different cotton case.
const plain={
  A:{color:0xddd9cf,x:.611,z:.531,yaw:-.024,w:.406,d:.646,loft:.118,phase:1.7},
  B:{color:0xa9b5b2,x:.615,z:.557,yaw:.041,w:.402,d:.663,loft:.128,phase:3.1},
  E:{color:0xc7bbae,x:.610,z:.492,yaw:-.035,w:.399,d:.632,loft:.123,phase:4.6},
  F:{color:0xc4c9d1,x:.614,z:.542,yaw:.016,w:.414,d:.679,loft:.133,phase:5.2}
}

export function pillows(parent,id) {
  const g=group(parent,'Pillows · '+id,0,bedLift(id))
  if(id==='D'){
    pillow(g,{name:'Navy cotton',color:0x254368,x:.617,z:.589,yaw:.028,w:.418,d:.695,
      loft:.131,phase:.8,rumple:1.2,nx:33,nz:41,open:true,rise:.0012})
  }else if(id==='C'){
    pillow(g,{name:'Warm white',color:0xe8decd,x:.608,z:.216,yaw:-.024,w:.398,d:.276,
      loft:.147,phase:3.2,rumple:.6,nx:21,nz:18,headLift:.048})
    pillow(g,{name:'Dove grey',color:0x97999e,x:.618,z:.730,yaw:0,w:.442,d:.688,
      loft:.201,phase:2.5,rumple:1.13,nx:35,nz:53,rise:.0019,headLift:.028,spill:true})
  }else{
    pillow(g,{name:'Washed cotton',...plain[id],rumple:.57})
  }
  return g
}
