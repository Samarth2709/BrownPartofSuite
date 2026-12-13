import {V,ease,mix} from './rig.js'

const {sin,cos,atan2,exp,abs}=Math
const arc=a=>atan2(sin(a),cos(a))

// Keep the walking root under the torso, even in the air. Its parent is the
// world-aligned residents group. Targets are copied, never attached to the eye.
export function makeCarry({root,torso,b,gait,core,paws,step,floor}){
  const start=V(),target=V(),follow=V()
  const pose={point:V(),turn:0,phase:0,motion:0,crouch:0,load:0,attention:0,held:false}
  let active=false,age,startYaw,yaw,followYaw
  const joints=Object.values(b).map(bone=>({
    bone,p:V(),q:bone.quaternion.clone(),s:V()
  }))
  const contacts=[core,...paws].map(mesh=>({mesh,at:V(),opacity:0}))

  // Catch the current step, including a paw in flight or a crouch on the
  // scratcher. Reversing a lift or a set-down starts from this exact pose.
  function begin(held){
    active=true;pose.held=held;age=0
    start.copy(root.position)
    startYaw=root.rotation.y
    for(const {bone,p,q,s} of joints){
      p.copy(bone.position);q.copy(bone.quaternion);s.copy(bone.scale)
    }
    for(const c of contacts){
      c.at.copy(c.mesh.position);c.at.y+=start.y
      c.opacity=c.mesh.material.opacity
    }
  }
  function pickup(){
    if(pose.held)return false
    begin(true)
    follow.copy(start);target.copy(start);target.y+=.65
    yaw=followYaw=startYaw
    return true
  }
  function hold(point,turn){
    if(!pose.held)return false
    target.copy(point);target.y-=torso.position.y
    yaw=turn
    return true
  }
  function place(point,turn){
    if(!pose.held)return false
    begin(false)
    target.copy(point);yaw=startYaw+arc(turn-startYaw)
    // Plan a relaxed stagger at the destination. Only the common-room
    // sampler knows the rug and scratcher. Other stories use the given Y.
    gait.reset();gait.move(0,target,yaw)
    const heading=V(sin(yaw),0,cos(yaw)),surface=floor(target.x,target.z)
    const common=abs(target.y)<.001||abs(surface-target.y)<.001
    pose.surface=common?surface:target.y
    gait.tracks.forEach((pad,j)=>{
      pad.contact=common?step(j,target,heading,pad):target.y
    })
    return true
  }
  function move(dt){
    if(!active)return null
    age+=dt
    // Rise clear of the surface before reaching inwards. On the way down
    // finish the horizontal motion first and take weight with bent knees.
    if(pose.held){
      const damping=1-exp(-dt*30)
      follow.lerp(target,damping)
      followYaw+=arc(yaw-followYaw)*damping
      const reach=ease(.13,.69,age)
      pose.point.lerpVectors(start,follow,reach)
      pose.point.y=mix(start.y,follow.y,ease(0,.65,age))
      pose.turn=mix(startYaw,followYaw,ease(.12,.66,age))
      pose.load=0
    }else{
      // A quick second click can reverse the lift before the feet clear.
      const clearance=Math.max(0,target.y+.14-start.y)
      const reach=ease(clearance?.13:0,.55,age)
      pose.point.lerpVectors(start,target,reach)
      pose.point.y=mix(start.y+clearance*ease(0,.23,age),target.y,ease(.04,.72,age))
      pose.turn=mix(startYaw,yaw,reach)
      pose.load=.49*ease(.58,.77,age)*ease(1.06,.77,age)
    }
    return pose
  }

  // Let the pelvis hang a little lower than the supported chest. Elbows
  // and knees fold in opposite directions and the relaxed toes turn down.
  // Retain the original bone lengths, with a small lag from wrist to paw.
  function suspend(t){
    b.body.rotation.set(-.183+.017*sin(2.31*t),0,.031*sin(1.85*t))
    b.ribs.rotation.x=-.05
    for(const {name,front,sign} of gait.tracks){
      const phase=2.61*t+.61*sign+(front?0:1.9)
      const a=b[name]
      a.position.copy(a.userData.bind)
      a.rotation.set((front?.29:-.18)+.048*sin(phase),0,sign*(front?-.036:.041),'ZXY')
      b[name+'K'].rotation.x=(front?-.61:.49)+.057*sin(phase-.43)
      b[name+'H'].rotation.x=(front?.70:-.26)+.068*sin(phase-.78)
      b[name+'P'].rotation.set((front?.52:.71)+.065*sin(phase-1.1),.086*sign,0,'XZY')
    }
    b.tail.rotation.set(-.096+.066*sin(t*1.36),.26+.21*sin(t*1.1),0)
    b.t2.rotation.set(.054,.33+.17*sin(t*1.1-.51),0)
    b.t3.rotation.set(.42+.14*sin(t*1.1-.87),.41,0)
    b.tip.rotation.y=.51+.17*sin(t*2.13)
  }
  function blend(){
    const held=pose.held
    const weight=held?ease(.045,.55,age):ease(.11,.655,age)
    if(weight<1)for(const {bone,p,q,s} of joints){
      bone.position.lerp(p,1-weight)
      bone.scale.lerp(s,1-weight)
      // The gaze has its own continuous damping, including during a lift.
      if(bone!==b.head)bone.quaternion.slerp(q,1-weight)
    }
    if(held||age<.134){
      const fade=ease(.134,0,age)
      for(const {mesh,at,opacity} of contacts){
        mesh.position.copy(at)
        mesh.position.y=fade?at.y-root.position.y:0
        mesh.material.opacity=opacity*fade
      }
    }else{
      const fade=ease(.58,.72,age)
      for(const {mesh} of contacts)mesh.material.opacity*=fade
    }
  }
  function reset(){
    if(active)for(const {bone} of joints)bone.rotation.set(0,0,0)
    active=pose.held=false
  }
  return {pickup,hold,place,move,suspend,blend,reset}
}
