import {scratcher,resumeAt} from './scratcher.js'
import {tuxedoCoat} from './tuxedo.js'
import {makeSteps} from './steps.js'
import {whiskers} from './whiskers.js'
import {makeCarry} from './carry.js'
import {floorSampler,footSupport} from './footing.js'
import * as T from 'three'
import {group} from '../kit.js'
import {rig,loadBody,V,ease,mix,contact,fuzz} from './rig.js'

const tau=Math.PI*2, {sin,cos,abs,max,min,atan2,exp}=Math
const cycle=x=>x-Math.floor(x)
const gaitRoute=[
 [5.281,2.784],[5.541,2.563],[5.556,2.185],[4.952,1.701],[4.619,1.255],[4.34,.868],
 [3.21,.922],[2.286,.98],[1.552,1.348],[1.665,1.857],[2.009,2.146],[2.197,2.225],[2.463,2.291],
 [2.813,2.473],[3.43,2.646],[4.194,2.81],[4.59,3.15],[4.792,3.351],[4.995,3.112],[5.114,2.89]
]
const walk=new T.CatmullRomCurve3(gaitRoute.map(([x,z])=>V(x,0,z)),true,'centripetal')
walk.arcLengthDivisions=1536
const length=walk.getLength()
const legs=[
 ['backL',1,false,0],['foreL',1,true,.242],['backR',-1,false,.50],['foreR',-1,true,.742]
]
const anchors={
  body:[0,0,0],ribs:[0,.041,.088,'body'],head:[0,.303,.536,'ribs'],
  earR:[-.164,.577,.673,'head'],earL:[.164,.577,.673,'head'],
  hip:[0,.141,-.239,'body'],
  tail:[0,.162,-.425,'hip'],t2:[0,-.008,-.593,'tail'],
  t3:[0,-.202,-.691,'t2'],tip:[0,-.264,-.813,'t3']
}
for(const [name,sign,front] of legs) {
  const x=sign*.142
  anchors[name]=[x,front?.063:.105,front?.397:-.299,'body']
  anchors[name+'K']=[x,front?-.321:-.257,front?.314:-.18,name]
  anchors[name+'H']=[x,front?-.561:-.493,front?.391:-.47,name+'K']
  anchors[name+'P']=[x,-.715,front?.43:-.397,name+'H']
}
const weights=(a,b,q)=>({[a]:1-q,[b]:q})
function bind(x,y,z){
  const front=z>0,left=x>0
  const key=(front?'fore':'back')+(left?'L':'R')
  if(z<-.462&&y>-.32&&abs(x)<.103 && z<-.528+.137*y) {
    if(z>-.579)return weights('hip','tail',ease(-.503,-.579,z))
    if(z>-.682)return weights('tail','t2',ease(-.579,-.682,z))
    if(z>-.792)return weights('t2','t3',ease(-.682,-.792,z))
    return weights('t3','tip',ease(-.792,-.875,z))
  }
  // The neck blends through the breast just behind the jaw. Keep the
  // cranium together, including the scalp between both ear pivots.
  const head=ease(.437,.838,z+.63*y)*ease(.187,.466,z)*ease(-.15,.192,y)
  if(head>0){
    const ear=head*ease(.56,.739,y)*ease(.079,.171,abs(x))
    return {ribs:1-head,head:head-ear,[left?'earL':'earR']:ear}
  }
  const h=anchors[key+'H'][1],k=anchors[key+'K'][1]
  if(y<h+.066){
    if(y<h-.042)return weights(key+'H',key+'P',ease(-.618,-.755,y))
    return weights(key+'K',key+'H',ease(h+.066,h-.042,y))
  }
  if(y<k+.052&&abs(z)>.078)return weights(key,key+'K',ease(k+.056,k-.058,y))
  const shoulder=ease(.13,-.297,y)*ease(front?.154:.053,front?.301:.205,abs(z))
  const ribs=ease(-.258,.323,z)
  if(y<-.25&&abs(z)>.09)return weights(key,key+'K',ease(k+.056,k-.058,y))
  return {[key]:shoulder,hip:(1-shoulder)*(1-ribs),ribs:(1-shoulder)*ribs}
}
// In the grounded portion of a step each toe travels backward at route speed.
// The knee and hock turn independently. Resolve the two distal links with the
// cosine rule and compensate the ankle to keep each paw level on the floor.
function stride(b,pad,lift,bodyLift,crouch){
  const {name,front,du,dv:swing,heading,heel}=pad
  const A=b[name],B=b[name+'K'],C=b[name+'H'],D=b[name+'P']
  const k=B.userData.bind,h=C.userData.bind,p=D.userData.bind
  // A cat's shoulder blades slide along the ribs as each foreleg
  // reaches out. Split the travel between that glide and the hinges.
  const slide=(front?.326:.178)*swing, side=(front?.21:.14)*du
  A.position.copy(A.userData.bind)
  A.position.x+=side; A.position.z+=slide
  const sz=k.z+h.z+p.z+swing-slide
  const L0=k.length(),L1=h.length(),L2=p.length()
  // Over a ledge the shoulder can dip before the body follows. Keep the
  // outstretched foot reachable without lengthening the lower bones.
  const span=L0+L1+L2-.004
  const drop=max(0,bodyLift-k.y-h.y-p.y-lift-Math.sqrt(max(0,span*span-sz*sz-(du-side)**2)))
  A.position.y-=drop
  const height=k.y+h.y+p.y+lift-bodyLift+drop
  const sy=-Math.hypot(du-side,height)
  // Roll the full leg at the shoulder, then solve the three hinges in
  // the resulting plane. The ankle undoes both rotations before toe yaw.
  const roll=atan2(du-side,-height)
  const guide=atan2(k.z,-k.y)+(front?.94:.945)*(swing-slide)+lift*(front?-.68:1.41)+crouch*(front?-.487:.66)
  const extent=Math.hypot(sz,sy),axis=atan2(sz,-sy)
  const limit=Math.acos(T.MathUtils.clamp((L0*L0+extent*extent-(L1+L2-.002)**2)/(2*L0*extent),-1,1))
  const theta=T.MathUtils.clamp(guide,axis-limit,axis+limit)
  A.rotation.set(atan2(k.z,-k.y)-theta,0,roll,'ZXY')
  const dy=sy+cos(theta)*L0,dz=sz-sin(theta)*L0
  const len=Math.sqrt(dy*dy+dz*dz)
  const d=min(.9998*(L1+L2),max(.0001,len))
  const alpha=Math.acos(T.MathUtils.clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1))
  const beta=Math.acos(T.MathUtils.clamp((L2*L2+d*d-L1*L1)/(2*L2*d),-1,1))
  const q=atan2(dz,-dy),s=front?1:-1
  B.rotation.x=atan2(h.z,-h.y)-(q+s*alpha)-A.rotation.x
  C.rotation.x=atan2(p.z,-p.y)-(q-s*beta)-A.rotation.x-B.rotation.x
  D.rotation.set(-A.rotation.x-B.rotation.x-C.rotation.x+heel,heading,-A.rotation.z,'XZY')
}

// The center line was fitted to the furniture. Only allow an extra visitor
// avoidance step where there is room for both shoulders and the turning head.
function walkingSpace(world) {
  const obstacles=world.blocks.filter(b=>b.y-b.half<.38&&b.y+b.half>.009&&
    b.x-b.dx<6.24&&b.z-b.dz<4.02)
  // Keep a sidestep outside the rolled lip of the scratcher.
  obstacles.push({x:5.61,z:3.044,a:.156,b:.156,c:1,s:0})
  const bag=world.scene.getObjectByName('Soft bag and webbing')
  if(bag) {
    const {min:l,max:h}=new T.Box3().setFromObject(bag,true)
    obstacles.push({x:(l.x+h.x)/2,z:(l.z+h.z)/2,a:(h.x-l.x)/2,b:(h.z-l.z)/2,c:1,s:0})
  }
  const floor=floorSampler(world.scene)
  function limit(p,d){
    let available=.128
    for(const b of obstacles){
      const dx=p.x-b.x,dz=p.z-b.z,u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c
      if(abs(u)-b.a>.43||abs(v)-b.b>.43)continue
      const s=d.x*b.c-d.z*b.s,c=d.x*b.s+d.z*b.c
      for(let i=-2;i<=2;i++){
        const a=max(0,abs(u+s*i*.08)-b.a),k=max(0,abs(v+c*i*.08)-b.b)
        available=min(available,Math.sqrt(a*a+k*k)-(i===2?.107:.086))
        if(available<=0)return 0
      }
    }
    return available
  }
  return {floor,limit}
}
export async function houseCat(parent,world) {
  const {floor,limit}=walkingSpace(world)
  const asset=tuxedoCoat(await loadBody('poppy',.91))
  const fur=fuzz(asset,22300,.69)
  // Hair and skin share the animated skeleton and bind transform.
  const base=rig(asset,anchors,bind)
  const rigs=[base,rig(fur,anchors,bind,base)]
  const root=group(parent,'Grey and white shorthair')
  const g=group(root,'Poppy',0,.798*.197,0)
  g.scale.set(.203,.197,.228)
  const step=footSupport(asset.geo,g.scale,floor)
  const gait=makeSteps(legs,anchors,g.scale)
  for(const {mesh} of rigs)g.add(mesh)
  const blink=whiskers(rigs[0].bones.head)
  const paws=legs.map(([,s,f])=>contact(root,.029*s,.002,f?.1:-.09,.092,.124,.68))
  const core=contact(root,0,.001,0,.305,.531,.43)
  const carry=makeCarry({root,torso:g,b:base.bones,gait,core,paws,step,floor})
  let petUntil=0,stroke=0
  let dist=resumeAt,time=0,pause=0,speed=0,stage=0,side=0
  const stop=[.14,.46,.69,.85,1]
  const loc=V(),tan=V(),frontPt=V(),backPt=V(),ch=V(),ground=new Float32Array(4)
  const scratch=world.scene.getObjectByName('Cat scratcher with ball race')
  const toy=scratcher(gait,step,scratch,walk.getPointAt(resumeAt/length),
    walk.getPointAt((resumeAt+.115)/length).sub(walk.getPointAt((resumeAt-.115)/length)).normalize())
  const walking={attention:0,crouch:0,load:0}
  function advance(dt,eye){
    walk.getPointAt(cycle(dist/length),loc)
    // A heading fitted over the animal's wheelbase removes sharp pivots
    // while the front and rear paws straddle opposite sides of a corner.
    walk.getPointAt(cycle((dist+.115)/length),frontPt)
    walk.getPointAt(cycle((dist-.115)/length),backPt)
    tan.subVectors(frontPt,backPt).normalize()
    const circle=cycle(dist/length)*length
    // Turn back toward the path while still at the scratcher. Leaving and
    // turning simultaneously would drag the planted forepaws sideways.
    const settling=stage===0?ease(.023,.944,pause):1
    const lean=settling*ease(.264,.0,min(circle,length-circle))
    const sniff=lean*(.935+.037*sin(5.19*time)+.026*cos(3.57*time))
    const turn=mix(atan2(tan.x,tan.z),1.116,lean)
    tan.set(sin(turn),0,cos(turn))
    let dx=eye.x-loc.x,dz=eye.z-loc.z,near=Math.hypot(dx,dz)
    const visitor=eye.y>.4&&eye.y<2.4&&near<.715
    const approach=visitor&&(dx*tan.x+dz*tan.z>.09*near)
    const resting=pause>0||approach
    if(pause>0)pause-=dt
    const corner=ease(.228,.149,frontPt.distanceTo(backPt))
    const pace=resting?0:(visitor&&near<.38?.312:.372+.029*cos(3*time))*(1-.61*corner-.33*lean)
    speed=mix(speed,pace,1-exp(-dt*6.9))
    dist+=speed*dt
    if(dist>=length*stop[stage]){
      if(++stage===stop.length){stage=0;dist-=length}
      pause=1.62+2.75*(.5+.5*cos(time*.34))
    }
    const motion=min(1,speed/.27)
    // On each circuit, stop with the head over the near edge of the
    // scratcher. The shoulders and neck tip independently to smell the rim.
    const target=visitor?(1-ease(.1,.66,near))*.092*Math.tanh(19*(-dx*tan.z+dz*tan.x)):0
    const room=visitor||abs(side)>.0001?limit(loc,tan):0
    const slide=dt?T.MathUtils.clamp((target-side)*(1-exp(-dt*6.3)),-.175*dt,.175*dt):target-side
    const sidestep=side=T.MathUtils.clamp(side+slide,-room,room)
    ch.set(loc.x+tan.z*sidestep,0,loc.z-tan.x*sidestep)
    ch.y=floor(ch.x,ch.z)
    root.position.lerp(ch,dt?1-exp(-dt*33):1)
    root.rotation.y=turn
    walking.phase=gait.move(dt,root.position,turn)
    if(stage===0&&pause>0&&pause<1.09&&speed<.023&&abs(side)<.004&&
      !visitor&&gait.tracks.every(pad=>!pad.air)){
      toy.arrive(root.position,turn)
      dist=resumeAt;pause=speed=side=0
    }
    walking.motion=motion;walking.lean=lean;walking.sniff=sniff;walking.resting=resting
    return walking
  }
  function tick(dt,eye,seeking=false){
    time+=dt
    const handling=carry.move(dt)
    const visit=handling||toy.play(dt,eye)
    const {phase,motion,crouch,load,lean=0,sniff=0,resting=true,attention:look}=visit||advance(dt,eye)
    if(visit){
      root.position.copy(visit.point)
      root.rotation.y=visit.turn
      loc.copy(visit.point);tan.set(sin(visit.turn),0,cos(visit.turn))
    }
    // Intermediate seek steps need the path and planted toes only. Solve
    // the limbs, contact ellipses and coat once at the destination.
    if(seeking)return
    const dx=eye.x-loc.x,dz=eye.z-loc.z
    const visitor=handling?eye.y>loc.y&&Math.hypot(dx,dz)<1.65:eye.y>.4&&eye.y<2.4&&Math.hypot(dx,dz)<.715
    const petting=time<petUntil
    stroke=mix(stroke,petting?1:0,1-exp(-dt*(petting?9:4.7)))
    const breathe=sin(time*3.08)
    const bob=(.011*cos(2*tau*phase)-.034)*motion-.018*sniff-.274*crouch-.092*load
    core.material.opacity=.44+.105*sniff+.13*crouch
    // Keep the contact ellipse on the receiving surface as the body
    // passes beyond the insert. The live projected shadows span both levels.
    core.position.y=(handling?.surface??floor(root.position.x,root.position.z))-root.position.y+.001
    const ahead=dx*tan.x+dz*tan.z
    const gaze=visitor?T.MathUtils.clamp(atan2(dx*tan.z-dz*tan.x,handling?max(.16,ahead):ahead),-.77,.77):.32*sin(time*.93)+.155*sin(time*1.86)
    const attention=visitor?gaze:mix(gaze,.481+.143*sin(time*2.27),look)
    // During the tight turn by the island the tail follows the previous
    // heading. The tip otherwise cuts inside the bend and through the plinth.
    const curve=ease(2.056,2.289,loc.x)*ease(2.93,2.506,loc.x)*ease(1.78,2.16,loc.z)
    const tail=mix(.39*sin(time*.92)+.23*sin(time*2.02),.39,curve)
    const b=base.bones
    b.body.position.y=bob
    b.ribs.scale.set(1.124+.014*breathe,1.024+.012*breathe,1)
    b.hip.scale.x=1.09+.067*crouch
    b.hip.position.y=b.hip.userData.bind.y-.094*crouch+.041*load
    b.ribs.rotation.x=.172*sniff+.049*motion-.086*crouch+.093*load
    b.head.position.copy(b.head.userData.bind)
    b.head.position.y-=.307*sniff
    b.head.position.z+=.141*sniff
    b.ribs.rotation.z=.024*sin(tau*phase)*motion
    b.hip.rotation.y=.064*sin(tau*phase)*motion
    b.ribs.rotation.y=-.046*sin(tau*phase)*motion
    const down=.15+.101*sin(time*.82)+(resting&&!visitor?.218*sin(time*.52)-.051:0)-(visitor?.363:0)
    const tilt=mix(down,.761+.054*sin(time*2.7),lean)+.37*load-.061*crouch-.216*stroke
    b.head.rotation.x=mix(b.head.rotation.x,tilt,dt||handling?1-exp(-dt*7):1)
    b.head.rotation.y=mix(b.head.rotation.y,mix(attention*(1-.49*motion),-.384+.078*sin(3.41*time),lean),dt||handling?1-exp(-dt*6):1)
    b.head.rotation.z=.073*sin(time*.91)+stroke*(.24+.041*sin(5.34*time))
    b.earR.rotation.set(-.442*sniff-.23*stroke,.178*sin(time*2.6)+.39*Math.pow(max(0,cos(2.01*time)),48),0)
    b.earL.rotation.x=.32*Math.pow(max(0,cos(2.44*time-.95)),54)-.37*sniff
    b.tail.rotation.set(mix(.955+.37*sin(time*.561)+.14*motion+.08*lean,.08,crouch),
      mix(tail,.836+.08*sin(time*2.08),crouch),0)
    b.t2.rotation.set(mix(.489+.205*sin(time*1.222),-.042,crouch),
      mix(mix(.304*sin(time*.928-.21),.162,curve),.852,crouch),0)
    b.t3.rotation.set(mix(-.201+.34*sin(time*1.196-.54),.134,crouch),crouch*.56,0)
    b.tip.rotation.y=.361*sin(time*3.6)
    if(handling?.held)carry.suspend(time)
    else for(let j=0;j<4;j++){
      const pad=gait.tracks[j]
      const foot=visit?pad.contact:step(j,root.position,tan,pad)
      ground[j]=(foot-root.position.y)/g.scale.y
      const surface=visit&&pad.air?floor(pad.fx,pad.fz):foot
      paws[j].position.set(pad.x,surface-root.position.y+.0016,pad.z)
      paws[j].material.opacity=.77*max(0,1-pad.height*21)
      stride(b,pad,pad.height/g.scale.y+ground[j],bob,crouch)
    }
    if(handling){
      if(!handling.held)b.body.rotation.set(0,0,0)
      carry.blend()
    }
    blink(time)
  }
  return {root,tick,length,gait,pickup:carry.pickup,hold:carry.hold,place:carry.place,
    pet(){petUntil=time+.68},
    reset(){
      time=speed=stage=side=pause=petUntil=stroke=0
      dist=resumeAt;gait.reset();toy.reset();carry.reset()
    }
  }
}
