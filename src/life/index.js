import {group} from '../kit.js'
import {student} from './people.js'
import {houseCat} from './cats.js'

export async function populate(world){
  const root=group(world.scene,'Life in H206')
  root.userData.noBake=true
  const [reader,cat]=await Promise.all([student(root),houseCat(root,world)])
  let time=0,pending=0
  const clear={x:0,y:-3,z:0}
  return {root,cat,reader,
    update(dt,eye){
      if(!root.visible)return
      if(pending>0){
        // A saved camera is a moment in the walk. Advance the same gait,
        // weight transfers and scratcher visit used in free exploration.
        // The visitor only enters the cat's path after arriving here.
        cat.tick(0,clear,true)
        const n=Math.floor(pending*30)
        for(let i=0;i<n;i++)cat.tick(1/30,clear,true)
        dt+=pending-n/30
        time=n/30
        pending=0
      }
      time+=dt
      reader(time,eye)
      cat.tick(dt,eye)
    },
    reset(seconds=0){time=0;pending=seconds;cat.reset();reader.reset()},
    set visible(v){root.visible=v},
    get visible(){return root.visible}
  }
}
