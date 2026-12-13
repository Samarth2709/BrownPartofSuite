import {ease} from './rig.js'

const {sin,cos,sqrt,abs,min,max,hypot}=Math
const tilt=24*Math.PI/180,C=cos(tilt),S=sin(tilt)

// In the plane of each finger, two joint centres (reach, height) and
// flexion in radians, then the centre of the nail. Units are millimetres.
const fingers=[
  [29,-21,.494,50,-27,.41,65,30.5],
  [31,-26,.6135,56,-34,.39,71,3.5],
  [16,-27,.598,41,-34,.43,57,-17.5],
  [-10,-22,.395,9,-26,.34,23,-36]
]

function bend(d,y,p,h,angle){
  const a=angle*ease(p-10,p+10,d),c=cos(a),s=sin(a)
  return [p+c*(d-p)-s*(y-h),h+s*(d-p)+c*(y-h)]
}

// Keep the underlying skin tones. Warm the folds and catch a little
// reflected light on the nail plate without a separate mesh or texture.
function tint(color,i,shadow,nail){
  const r=color.getX(i),g=color.getY(i),b=color.getZ(i)
  color.setXYZ(i,r*(1-.75*shadow)+(.57-r)*nail,
    g*(1-shadow)+(.33-g)*nail,b*(1-shadow)+(.25-b)*nail)
}

export function thumbs({geo}){
  const {position:p,color}=geo.attributes
  for(let i=0;i<p.count;i++){
    // Undo the tilt about the notebook's bind-space pivot in book.js.
    const sign=Math.sign(p.getX(i)),x=abs(p.getX(i))*1000
    const dy=p.getY(i)*1000-894.66,dz=p.getZ(i)*1000-367.14
    const y=C*dy-S*dz,z=S*dy+C*dz
    if(y>40||z< -100)continue
    let X,Y,Z
    const d=.75*(100-x)+.661438*(z+20),q=.75*(z+20)-.661438*(100-x)
    if(d> -20&&y<0&&x<136&&q<42&&q> -46){
      // Curl the fingertips back under the board, leaving the heel of
      // the palm fixed. The little finger hangs slightly looser.
      const j=q>16?0:q> -6.65?1:q> -27?2:3
      const [u,h,a,v,k,b,tip,mid]=fingers[j]
      if(d<=u-10)continue
      const [r,H]=bend(...bend(d,y,v,k,b),u,h,a)
      X=x-.75*(r-d);Y=H;Z=z+.661438*(r-d)
      const nail=ease(1.2,.79,hypot((d-tip)/(j===3?5:6.5),(q-mid)/(j===3?4:5.8)))*ease(k-2,k-8,y)
      const fold=ease(3,0,min(abs(d-u),abs(d-v)))
      tint(color,i,.075*fold+.16*ease(-17,-3,Y),.39*nail)
    }else{
      // Project onto the original thumb axis, nail normal and width.
      // Feather the rotation into the web, clear of the wrist and palm.
      const dx=x-160,up=y-9
      const t=-.46*dx+.44*up+.77*z
      const a=.808*dx-.151*up+.569*z,w=.367*dx+.885*up-.286*z
      const weight=ease(-30,5,t)*ease(-19,-10,w)*ease(-16,-9,a)
      if(!weight)continue

      // Sweep each cross-section up the fore edge, round the joint and
      // onto the page. Vary the reach to follow the unequal leaf crowns.
      const reach=1.16*t,drift=.39+.065*sign,across=sqrt(1-drift*drift)
      const radius=15.5,start=.30,lead=11
      const length=across*reach-lead,arc=max(0,min(length,radius*(1.77-start)))
      const angle=start+arc/radius,c=cos(angle),s=sin(angle)
      const cx=154-lead*sin(start)+radius*(c-cos(start))-(length-arc)*s
      const cy=16.67+.115*sign+lead*cos(start)+radius*(s-sin(start))+(length-arc)*c
      const pad=(a-1.4)*(1+.37*ease(18,36,t)),width=w-.7
      const h=pad*cos(.36)+width*sin(.36),side=width*cos(.36)-pad*sin(.36)
      X=x+weight*(cx+h*c-side*drift*s-x)
      Y=y+weight*(cy+h*s+side*drift*c-y)
      Z=z+weight*(drift*reach-side*across-z)
      const nail=ease(1.15,.84,hypot((t-37.6)/6,w/6.4))*ease(2,5,a)
      const fold=ease(3,0,abs(t-19+.03*w*w))
      tint(color,i,weight*(.09*fold+.17*ease(1,-6,a)),.48*nail)
    }
    p.setXYZ(i,sign*X*.001,(894.66+C*Y+S*Z)*.001,(367.14-S*Y+C*Z)*.001)
  }
  p.needsUpdate=true
  geo.computeVertexNormals()
}
