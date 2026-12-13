import {collar} from './collar.js'
import {thumbs} from './thumbs.js'
import {book} from './book.js'
import * as T from 'three'
import {group} from '../kit.js'
import {hair} from './hair.js'
import {headwear} from './headwear.js'
import {headphones} from './headphones.js'
import {face} from './face.js'
import {rig,loadBody,ease,contact} from './rig.js'
const {sin,cos}=Math

// The face and its expressions are original procedural geometry. The
// animated student retains the same chair, clothes, book and headphones.
function studentHead(parent){
  const p=group(parent,'Reading',0,1.183,.149)
  p.rotation.order='YXZ'
  p.rotation.x=.552
  hair(p)
  headwear(p)
  headphones(p)
  return {head:p,animateFace:face(p)}
}
export async function student(parent){
  const [hands,body,shoes]=await Promise.all([loadBody('wrists',.71),loadBody('sweater',.88),loadBody('trainers',.81)])
  thumbs(hands)
  const g=group(parent,'Reader at the north chair',1.351,0,2.449,-.008)
  const anchors={pelvis:[0,.542,-.042],spine:[0,.704,.009,'pelvis'],shoulders:[0,.912,.062,'spine'],
    forearms:[0,.794,.162,'shoulders'],wrists:[0,.841,.292,'forearms']}
  const bind=(x,y,z)=>{
    // Fingertips above the wrist stay rigidly attached as the elbow
    // bends. A height cutoff here would peel thumbs through the cover.
    const arm=ease(.63,.75,y)*ease(1.00,.946,y)*ease(.132,.263,z)
    if(arm>0)return {forearms:arm,shoulders:1-arm}
    const top=ease(.67,.95,y),mid=ease(.522,.71,y)
    return {shoulders:top,spine:mid*(1-top),pelvis:(1-mid)*(1-top)}
  }
  // The knit compresses around the cuff where it bears on the maple.
  // Find the low point after compression in bind space. The same contact
  // can be held analytically through shoulder and back movement.
  const cloth=body.geo.attributes.position
  const cuffs=[]
  for(let i=0;i<cloth.count;i++){
    const x=cloth.getX(i),y=cloth.getY(i),z=cloth.getZ(i)
    if(z<.267||y<.75||y>.89)continue
    const cy=y+.0052*ease(.801,.794,y)
    cloth.setY(i,cy)
    if(cy-.195*z<.758)cuffs.push([x,cy-.794,z-.162])
  }
  body.geo.computeVertexNormals()
  function deskAngle(bend,yaw,lean){
    const C=cos(lean+bend),S=sin(lean+bend)
    const base=.704+.208*cos(bend)-.053*sin(bend)-C*.118-S*cos(yaw)*.100
    let angle=Infinity
    // Either sleeve can be the first to touch down when the shoulders turn.
    for(const [u,v,w] of cuffs){
      const a=C*v-S*cos(yaw)*w,b=C*w+S*cos(yaw)*v
      const h=.76012-base-S*sin(yaw)*u
      angle=Math.min(angle,Math.atan2(a,b)-Math.asin(h/Math.hypot(a,b)))
    }
    return angle
  }
  // The skin asset also includes the neck inside the crew collar. Keep
  // that disconnected patch with the shoulders when flexing the wrists.
  const skin=(x,y,z)=>z>.24?{wrists:1}:bind(x,y,z)
  const rigs=[rig(hands,anchors,skin),rig(body,anchors,bind)]
  for(const {mesh}of rigs)g.add(mesh)
  const boot=new T.Mesh(shoes.geo,shoes.m);boot.name='trainers';g.add(boot)
  const spine=group(g,'Neck and hood',0,.912,.062)
  const local=group(spine,'Collar',0,-.912,-.062)
  collar(local)
  const {head,animateFace}=studentHead(local),notebook=book(g)
  for(const s of [-1,1])contact(g,.137*s,.0015,.468,.203,.451,.58,.025*s)
  contact(g,0,.001,.117,.895,.932,.26)
  contact(g,0,.459,.02,.488,.417,.61)
  // A glance, a longer pause over a paragraph, then a grip adjustment.
  // Give each movement its own cadence, with a much faster attack than release.
  function beat(t,period,peak,rise,hold,fall){
    const u=(t-peak+2.5*period)%period-period*.5
    return ease(-rise,0,u)*ease(hold+fall,hold,u)
  }
  let last=0,impact=-100,noticed=-100,side=0
  function update(time,eye){
    last=time
    const t=time-impact
    const kick=ease(0,.09,t)*ease(.48,.10,t)
    const startle=ease(0,.14,t)*ease(2.05,.48,t)
    const attend=ease(0,.31,time-noticed)*ease(3.1,1.98,time-noticed)
    const alert=Math.max(startle,attend)
    const dx=(eye?.x??g.position.x)-g.position.x
    const dz=(eye?.z??g.position.z+1)-g.position.z-.15
    const turn=T.MathUtils.clamp(Math.atan2(dx,dz),-1.24,1.24)
    const look=T.MathUtils.clamp(Math.atan2((eye?.y??1.28)-1.19,Math.hypot(dx,dz)),-.67,.64)

    const inhale=.69*sin(time*1.37)+.31*sin(time*1.831+.55)
    const shift=.51*sin(.828*time)+.49*sin(.3*time+.63)
    const listen=beat(time,18.6,10.68,.57,.68,.91)
    const glance=beat(time,11.8,3.16,.47,1.39,.72)*(1.-listen)
    const read=beat(time,8.3,6.21,.86,1.16,1.48)*(1.-listen)*(1.-glance)
    const lift=beat(time,13.38,5.2,.64,1.94,1.6)
    // Keep both hands on the cover. Relax the elbows onto the table
    // edge, then tip the pages a little as the reader glances at the screen.
    const pitch=.049+.015*shift+.008*inhale+.039*read-.029*listen
    const yaw=.031*shift+.052*listen-.025*read+.012*glance+.034*alert*turn-.025*side*kick
    const bend=.0067*inhale+.012*read-.008*listen-.047*kick
    const wrist=.018*sin(.764*time+.4)-.114*lift+.022*listen-.035*read
    const elbow=deskAngle(bend,yaw,pitch)
    for(const {bones:b}of rigs){
      b.spine.rotation.x=bend
      b.shoulders.rotation.x=pitch
      b.shoulders.rotation.y=yaw
      b.forearms.rotation.x=elbow
      b.wrists.rotation.x=wrist
    }
    spine.rotation.x=pitch+bend
    spine.rotation.y=yaw
    // The book is about 52 degrees below horizontal. Aim the head
    // thirty degrees down and leave the remaining angle to the eyes.
    head.rotation.x=.517+.036*shift+.018*inhale+.085*read-.271*glance-.352*listen-.057*lift
    head.rotation.y=.074*sin(1.184*time)+.019*sin(2.358*time)+.159*glance+.724*listen
    head.rotation.z=.039*sin(time*.37)-.047*read+.062*listen
    head.rotation.x=T.MathUtils.lerp(head.rotation.x,-.63*look-.075,alert)+.165*kick
    head.rotation.y=T.MathUtils.lerp(head.rotation.y,.77*turn,alert)-.18*side*kick
    head.rotation.z+=.099*side*kick
    head.position.z=.149+.036*ease(.23,.67,head.rotation.x)
    const blink=Math.max(beat(time,4.17,1.61,.062,.024,.108),beat(time,7.31,4.57,.069,.015,.123),
      ease(0,.052,t)*ease(.325,.16,t))
    const eyeX=T.MathUtils.lerp(.13*sin(4.8*time)-.12*read,.49*turn,alert)
    const eyeY=T.MathUtils.lerp(-.54+.21*glance+.31*listen,.72*look,alert)
    animateFace(time,blink,eyeX,eyeY,alert)
    notebook(bend,yaw,pitch,elbow,wrist)
  }
  update.root=g
  update.greet=()=>{noticed=last}
  update.react=point=>{
    if(last-impact<.45)return false
    impact=noticed=last
    side=point?.x<g.position.x?-1:1
    return true
  }
  update.reset=()=>{impact=noticed=-100;last=side=0}
  return update
}
