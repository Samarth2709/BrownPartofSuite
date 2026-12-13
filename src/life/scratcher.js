import {V,ease,mix} from './rig.js'

const {atan2,sin,cos,min,max,PI}=Math
const settle=t=>t*t*t*(t*(6*t-15)+10)
const rise=2.35,turnStart=1.50,turnDuration=1.92,approach=turnStart+turnDuration+.55
// Distance down the regular route where its tangent points directly
// away from the cardboard. Both systems use the same stagger at rest.
export const resumeAt=.578

// A short, deliberate step over the ball race. Plan each contact on a
// real surface. No paws can be planted in the trough, and the paws that
// are still on the insert stay there while the shoulders dip to the floor.
export function scratcher(gait,step,disc,route,tangent) {
  const origin=disc.getWorldPosition(V())
  const d=route.clone().sub(origin),length=d.length(),heading=PI+atan2(-d.x,-d.z)
  const exit=heading+atan2(tangent.x*d.z-tangent.z*d.x,tangent.dot(d))
  const start=-.014,brake=.21,pace=.361
  const end=(length-start)/pace+brake
  function travel(t){
    if(t<brake)return start+.5*pace*max(0,t)**2/brake
    if(t>end-brake)return length-.5*pace*max(0,end-t)**2/brake
    return start+pace*(t-.5*brake)
  }
  // Lift, landing, longitudinal distance from centre, height above the
  // upper contact. Diagonally opposing legs take turns carrying the weight.
  const sequence={
    backL:[-.091,[.046,.306,.050,.026],[.573,.918,.279,.046],[1.075,1.347,.432,.032],[1.621,1.908]],
    foreL:[.101,[.213,.508,.298,.047],[.749,1.027,.493,.032],[1.301,1.566,.676,.032],[1.847,2.121]],
    backR:[-.075,[.303,.575,.098,.029],[.846,1.123,.322,.046],[1.374,1.641,.516,.031],[1.882,2.169]],
    foreR:[.083,[0,.283,.247,.046],[.486,.761,.408,.032],[1.025,1.297,.598,.032],[1.576,1.849,.752,.03],[1.994,2.203]]
  }
  function mark(j,angle,z,ref=origin){
    const pad=gait.tracks[j],x=pad.restX
    const q=V(ref.x+cos(angle)*x+sin(angle)*z,0,ref.z-sin(angle)*x+cos(angle)*z)
    q.y=step(j,q,{x:sin(angle),z:cos(angle)},{...pad,x:0,z:0,heading:0})
    return {q,angle}
  }
  function path(from,flights){
    return flights.map(([a,b,to,h])=>{
      const part={a,b,from,to,arc:h??min(.031,from.q.distanceTo(to.q)*.23)}
      from=to
      return part
    })
  }
  const paths=gait.tracks.map((pad,j)=>{
    const [first,...flight]=sequence[pad.name]
    return path(mark(j,heading,first),flight.map(([a,b,s,h])=>[
      a,b,s===undefined?mark(j,exit,pad.restZ+pad.stagger,route):mark(j,heading,s),h
    ]))
  })
  // On a return visit the starting pads depend on the visitor and the
  // preceding sidestep. Use the actual last footfalls to enter the turn.
  const entry={
    backL:[[.017,.308,-.346,.025],[.638,1.016,-.091,.046]],
    foreL:[[.327,.711,-.064,.049],[1.014,1.311,.101,.026]],
    backR:[[.282,.575,-.265,.027],[.918,1.307,-.075,.044]],
    foreR:[[.071,.471,-.095,.045],[.667,.974,.083,.026]]
  }
  let clock=0,inbound=null,baseAngle,beginAngle,distance,startAt=V()
  function arrive(point,angle){
    clock=-approach
    startAt.copy(point).sub(origin)
    beginAngle=angle;baseAngle=atan2(-startAt.x,-startAt.z);distance=startAt.length()
    inbound=gait.tracks.map((pad,j)=>{
      const foot=V(pad.fx,0,pad.fz)
      foot.y=step(j,foot,{x:sin(pad.angle),z:cos(pad.angle)},{...pad,x:0,z:0,heading:0})
      const parts=entry[pad.name].map(([a,b,z,h])=>[a,b,mark(j,baseAngle,z),h])
      // Advance the outside forepaw and opposite hind paw first so the
      // inside pair have room to follow, without shuffling planted toes.
      const lead=pad.front===(pad.sign>0)
      for(let k=0;k<4;k++){
        const a=turnStart+k*.48+(lead?0:.24)+(pad.front?0:.031)
        const to=k===3?paths[j][0].from:mark(j,mix(baseAngle,heading,(k+1)/4),sequence[pad.name][0])
        parts.push([a,a+.194,to,.0135])
      }
      return path({q:foot,angle:pad.angle},parts)
    })
  }
  function lift(pad,parts,t){
    let m=parts[0].from
    pad.air=pad.height=pad.heel=0
    for(const {a,b,from,to,arc} of parts){
      if(t<a)break
      if(t>=b){m=to;continue}
      const u=(t-a)/(b-a),v=settle(u),r=sin(PI*u)
      pad.fx=mix(from.q.x,to.q.x,v)
      pad.fz=mix(from.q.z,to.q.z,v)
      pad.angle=mix(from.angle,to.angle,v)
      // Transfer weight only after the toe has cleared the far lip.
      const y=from.q.y>to.q.y+.025?ease(.36,1,u):to.q.y>from.q.y+.025?ease(0,.64,u):v
      pad.contact=mix(from.q.y,to.q.y,y)
      pad.height=arc*r**1.58
      pad.heel=-.29*r*sin(2*PI*u)
      pad.air=u
      pad.support=0
      return
    }
    pad.fx=m.q.x;pad.fz=m.q.z;pad.contact=m.q.y;pad.angle=m.angle
    pad.support=1
  }
  const pose={point:V()}
  function enter(t){
    // Accelerate and brake horizontally while the spine and paws rise
    // separately. The rear feet reach the raised surface half a beat later.
    const ramp=.242,stop=1.443
    const run=t<ramp?.5*t*t/ramp:t>stop-ramp?stop-ramp-.5*max(0,stop-t)**2/ramp:t-ramp*.5
    const s=mix(-distance,start,run/(stop-ramp))
    const a=min(1,max(0,(t-turnStart)/turnDuration))
    const angle=mix(baseAngle,heading,.57*a+.43*ease(0,1,a))
    pose.point.set(origin.x+s*sin(angle),0,origin.z+s*cos(angle))
    pose.turn=mix(beginAngle,angle,ease(0,.493,t))
    pose.point.y=.024*ease(.138,.498,t)+.024*ease(.73,1.104,t)
    pose.motion=ease(0,.304,t)*ease(stop,stop-.371,t)+.44*ease(turnStart-.06,turnStart+.25,t)*ease(turnStart+turnDuration,turnStart+turnDuration-.27,t)
    pose.phase=t/.605
    pose.crouch=ease(turnStart+turnDuration-.081,approach,t)
    pose.load=-.45*ease(.1,.548,t)*ease(1.26,.897,t)
    pose.attention=ease(turnStart+turnDuration-.34,approach,t)
    for(let j=0;j<inbound.length;j++)lift(gait.tracks[j],inbound[j],t)
    gait.place(pose.point,pose.turn)
    return pose
  }
  function play(dt,eye){
    if(clock===null)return null
    // If the visitor stands in the landing spot, wait on the insert.
    // Do not arrest the cat in the middle of a step.
    const occupied=eye.y>.4&&eye.y<2.4&&eye.z<origin.z&&eye.z>route.z-.18&&Math.abs(eye.x-origin.x)<.28
    if(!(clock>=1.3&&clock<1.5&&occupied))clock+=dt
    if(clock<0)return enter(approach+clock)
    const t=clock-rise
    if(t>end+.15){clock=null;gait.reset();return null}
    const s=travel(t)
    pose.motion=ease(.018,.219,t)*ease(end,end-.197,t)
    pose.crouch=1-ease(-.72,-.08,t)
    pose.attention=1-ease(-.82,.26,t)
    pose.turn=mix(heading,exit,ease(end-.56,end,t))
    pose.phase=t/.542+.18
    pose.point.copy(origin).addScaledVector(d,s/length)
    pose.point.y=.048-.026*ease(.105,.425,t)-.022*ease(.658,.976,t)
    // Settle the hindquarters and take the weight on the forelegs before
    // stepping down. The toe targets remain stationary through this shift.
    pose.load=ease(-.36,.221,t)*ease(.97,.317,t)
    for(let j=0;j<paths.length;j++)lift(gait.tracks[j],paths[j],t)
    gait.place(pose.point,pose.turn)
    return pose
  }
  return {arrive,play,reset(){clock=0}}
}
