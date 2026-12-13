import * as T from 'three'
import {box, ball, rod, group, door, light, collect, pipe} from '../../src/kit.js'
export function buildWorld({opened=false, sealed = false, stress = false, complex = false, neutral = false, skyOnly = false, circuit=0,contacts=false,gloss=false}={}) {
  const scene = new T.Scene()
  scene.background = new T.Color(0x7bb5e4)
  const shell = group(scene,'Fixture')
  const floor=box(shell,'floor',3,-.05,2,6,.1,4)
  if(gloss)floor.userData.glossField=[.15,.306]
  box(shell,'ceiling',3,2.53,2,6,.1,4)
  box(shell,'wall',3,1.24,-.05,6,2.48,.1)
  box(shell,'wall',3,1.24,4.05,6,2.48,.1)
  box(shell,'wall',6.05,1.24,2,.1,2.48,4)
  box(shell,'wall',-.05,.42,2,.1,.84,4)
  box(shell,'wall',-.05,2.30,2,.1,.36,4)
  box(shell,'wall',-.05,1.48,.48,.1,1.28,.96)
  box(shell,'wall',-.05,1.48,3.52,.1,1.28,.96)
  box(shell,sealed?'wall':'glass',-.05,1.48,2,.035,1.28,2.08)
  box(shell,'blackMetal',-.03,1.48,2,.1,1.28,.045)
  box(shell,'trim',.018,.84,2,.24,.055,2.12,.005)
  box(shell,'wall',4,1.24,.65,.1,2.48,1.3)
  box(shell,'wall',4,1.24,3.15,.1,2.48,1.7)
  box(shell,'wall',4,2.3,1.8,.1,.36,1)
  const hinge = group(scene,'Door',4,0,1.30)
  if(contacts){
    // Same panel and knob, using the suite's hinge-local +X span.
    hinge.rotation.y=-Math.PI/2
    box(hinge,'walnut',.5,1.055,0,.998,2.10,.045,.003)
    ball(hinge,'chrome',.92,1,.06,.045)
    hinge.userData.leaf={x:.5,z:0,w:.998,h:2.10,half:.0225,bottom:.005}
  }else{
    box(hinge,'walnut',0,1.055,.5,.045,2.10,.998,.003)
    ball(hinge,'chrome',-.06,1,.92,.045)
  }
  door(hinge,'A',1.6,opened?1:0)
  box(shell,'navy',1.32,.26,3.49,2.35,.34,.84,.095,4)
  box(shell,'navy',1.32,.59,3.84,2.35,.72,.27,.116,4)
  box(shell,'navy',2.45,.4,3.49,.3,.61,.84,.075,4)
  for (const x of [.4,2.29]) for (const z of [3.23,3.65]) rod(shell,'black',x,0,z,x,.14,z,.035)
  box(shell,neutral ? 0x6b6b6b : 0xc33128,1.6,.65,.34,2.1,1.3,.63,.024,3)
  box(shell,'quartz',1.6,1.31,.34,2.22,.035,.69,.008)
  ball(shell,'chrome',1.56,1.5,.35,.178,.172,.178,32)
  ball(shell,'porcelain',1,1.475,.25,.144,.144,.144,24)
  pipe(shell,'steel',[[1.66,.78,.674],[1.66,.78,.716],[1.94,.78,.716],[1.94,.78,.674]],.012)
  box(shell,'oak',1.25,.69,1.93,.95,.052,.77,.018,3)
  for (const x of [.87,1.65]) for (const z of [1.61,2.25]) rod(shell,'black',x,0,z,x,.69,z,.025)
  for (let i=0; i<18; i++) {
    box(shell,i%2?'paper':'plastic',.9+.030*i,.837,1.85,.023,.23,.16,.002)
  }
  if (!sealed && !skyOnly) {
    light(scene,2.22,2.33,2.09,0xffeadb,4.25,.2,5).userData.source.circuit=circuit
    rod(scene,'diffuser',2.22,2.47,2.09,2.22,2.4,2.09,.212,.198,24)
  }
  if (stress) for (let i=0; i<2400; i++) {
    box(shell,(123457*i)&0xffffff, .6+i%40*.06, 1.36+Math.floor(i/400)*.093, .08+Math.floor(i/40)%10*.055, .04,.072,.032,.003)
  }
  if (complex) {
    for (const dx of [1.25,3.04,5.34]) light(scene, dx,2.35,dx<2?.85:3.23,0xffeedc,2.2,.16,5)
    for(let i=0; i<1000; i++) {
      box(shell,(525341*i)&0xffffff,.6+i%40*.06,1.36+Math.floor(i/200)*.09,.08+Math.floor(i/40)%5*.055,.04,.071,.032,.002)
    }
    const original=scene.children.slice()
    for(let i=1;i<8;i++){
      const room=group(scene,'Test room '+i,(i&1)*6.2,Math.floor(i/4)*2.70,((i>>1)&1)*4.22)
      for(const a of original)room.add(a.clone(true))
    }
  }
  return collect(scene)
}
