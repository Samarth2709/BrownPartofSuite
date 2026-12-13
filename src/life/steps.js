// Position the pads in world space. Rigidly carrying the stance leg along a
// tangent works on a straight path but drags it around a tight turn. These
// tracks hold a planted point through rotation, braking and lateral steps.
const {hypot,abs,min,max,sin,cos,atan2,exp,PI,floor}=Math
const clamp=(x,a,b)=>max(a,min(x,b))
const smooth=t=>t*t*t*(t*(6*t-15)+10)
const mix=(a,b,t)=>a+(b-a)*t
const wrap=t=>atan2(sin(t),cos(t))
const stance=.61

export function makeSteps(legs,anchors,scale){
  const tracks=legs.map(([name,sign,front,offset])=>{
    const [tx,,tz]=anchors[name+'P']
    // Center of the loaded patch of each paw, relative to the ankle.
    const x=sign*(front?.1456:.1649), z=front?.494:-.339
    return {name,sign,front,offset,tx,tz,dx:x-tx,dz:z-tz,restX:x*scale.x,restZ:z*scale.z,
      stagger:sign*(front?.0165:-.009),fx:0,fz:0,angle:0,air:0,height:0,du:0,dv:0,
      velocityX:0,velocityZ:0,heading:0,support:0,reach:0,heel:0}
  })
  let px,pz,heading,phase,walking,previousRate
  function reset(){
    heading=null;phase=stance-.001;walking=false;previousRate=1.38
  }
  function place(loc,yaw){
    const s=sin(yaw),c=cos(yaw)
    for(const pad of tracks){
      const x=pad.fx-loc.x,z=pad.fz-loc.z
      const out=(x*c-z*s)-pad.restX,fwd=(x*s+z*c)-pad.restZ
      const a=pad.heading=clamp(wrap(pad.angle-yaw),-.54,.54)
      const h=cos(a),k=sin(a)
      // The yaw pivot is at the ankle, a little behind the pad centroid.
      pad.du=out/scale.x+(1-h)*pad.dx-k*pad.dz
      pad.dv=fwd/scale.z+(1-h)*pad.dz+k*pad.dx
      pad.x=pad.restX+out;pad.z=pad.restZ+fwd
    }
  }
  reset()
  function move(dt,loc,yaw){
    if(dt<=0&&heading!==null)return phase
    const first=heading===null||dt<=0
    const s=sin(yaw),c=cos(yaw)
    const vx=first?0:(loc.x-px)/dt, vz=first?0:(loc.z-pz)/dt
    const spin=first?0:wrap(yaw-heading)/dt, velocity=hypot(vx,vz)
    const active=velocity+.116*abs(spin)>.006
    const departure=active&&!walking
    if(departure)phase=stance-.243
    walking=active
    // Shorten the step on a bend. A paw on the outside of an arc travels
    // faster than the root and needs to lift sooner to avoid overextension.
    const demand=(velocity+abs(spin)*.117)/.211+abs(spin)*.239
    const rate=clamp(max(demand,previousRate*exp(-dt*3.75)),1.72,3.14)
    previousRate=rate
    const prior=phase
    if(active)phase+=dt*rate
    px=loc.x;pz=loc.z;heading=yaw
    let airborne=0
    for(const p of tracks)if(p.air>0)airborne++
    for(const pad of tracks){
      const {sign,restX,restZ,stagger,offset}=pad
      const naturalX=loc.x+c*restX+s*restZ, naturalZ=loc.z-s*restX+c*restZ
      if(first){
        pad.fx=naturalX+s*stagger;pad.fz=naturalZ+c*stagger;pad.angle=yaw
        pad.velocityX=pad.velocityZ=pad.air=pad.heel=pad.height=0
        pad.support=1;pad.since=1;pad.scheduled=false
      }
      const av=1-exp(-dt*24)
      pad.velocityX=mix(pad.velocityX,vx+spin*(c*restZ-s*restX),av)
      pad.velocityZ=mix(pad.velocityZ,vz-spin*(s*restZ+c*restX),av)
      const start=floor(phase+offset-stance)>floor(prior+offset-stance)
      const dx=pad.fx-naturalX,dz=pad.fz-naturalZ
      const outward=(c*dx-s*dz)*sign,advance=s*dx+c*dz
      const limit=outward<-.012||outward>.041||advance<-.071||advance>.085
      if(start&&pad.air===0&&pad.since>.094)pad.scheduled=true
      if(departure&&offset===.5)pad.scheduled=true
      if(!active)pad.scheduled=false
      if((pad.scheduled||limit)&&pad.air===0&&pad.since>.031&&airborne<(limit?3:2)){
        pad.x0=pad.fx;pad.z0=pad.fz;pad.a0=pad.angle
        pad.air=1e-8;pad.support=0;pad.scheduled=false;airborne++
      }
      // During flight predict the next half stance under the moving
      // shoulder. Ease in from the last real contact and stop the paw in
      // world space before committing the next footprint.
      if(pad.air>0){
        const u=pad.air=min(1,pad.air+dt*rate/(1-stance)*1.075)
        const travel=(1-u+stance*.477/(1-stance))*(1-stance)/rate
        const side=clamp((c*pad.velocityX-s*pad.velocityZ)*travel,-.043,.043)
        const reach=clamp((s*pad.velocityX+c*pad.velocityZ)*travel,-.048,.158)
        const lateral=sign*clamp(sign*side,-.004,.036)
        const x=naturalX+c*lateral+s*reach,z=naturalZ-s*lateral+c*reach
        const t=smooth(u),arc=sin(PI*u)
        // Commit early enough for the metacarpus to slow before landing.
        const a=clamp((.90-u)/.20,0,1)
        if(a===1||pad.targetX===undefined){
          pad.targetX=x;pad.targetZ=z;pad.targetA=yaw+spin*travel
        }else{
          pad.targetX=mix(pad.targetX,x,a)
          pad.targetZ=mix(pad.targetZ,z,a)
          pad.targetA+=wrap(yaw+spin*travel-pad.targetA)*a
        }
        pad.fx=mix(pad.x0,pad.targetX,t);pad.fz=mix(pad.z0,pad.targetZ,t)
        pad.angle=pad.a0+wrap(pad.targetA-pad.a0)*t
        const height=clamp(hypot(pad.targetX-pad.x0,pad.targetZ-pad.z0)*.26,.011,.031)
        pad.height=height*arc**1.52
        pad.heel=-.42*arc*sin(2*PI*u)
        if(u===1){pad.air=0;pad.height=pad.heel=0;pad.support=1;pad.since=0}
      }else pad.since+=dt
    }
    place(loc,yaw)
    return phase
  }
  return {reset,move,place,tracks}
}
