import {harbor} from '../detail/harbor.js'
import {napkin} from '../detail/napkin.js'
import {slide} from '../detail/slide.js'
import {chair} from '../detail/diningChair.js'
import {flask} from '../detail/flask.js'
import {rollingCase} from '../detail/rollingCase.js'
import {mapleTable} from '../detail/mapleTable.js'
import {laptop} from '../detail/diningLaptop.js'
import {smallBag} from '../detail/satchel.js'
import {group} from '../kit.js'
import {pi} from './forms.js'

function table(p,f){
  // Long axis along Z. Local +Z points north, toward the chair with the laptop.
  const g=group(p,'Dining · hardwood table for six',f.x,0,f.z,pi+f.yaw)
  const {w,d,h}=f
  mapleTable(g,f)
  // The back almost disappears behind the far edge at 1:31. At 1:35.5
  // it is still just inside the corner post, with the seat pushed in.
  chair(g,.128,-d/2+.065,-.055)
  chair(g,-.035,d/2+.143,pi-.058)
  chair(g,w/2-.034,-.195,-pi/2+.074)
  chair(g,w/2+.110,.287,-pi/2+.081)
  chair(g,-w/2+.081,-.435,pi/2+.089)
  // The pullover is visible in front of the sofa arm from the kitchen.
  chair(g,-w/2-.559,.654,pi/2-.596,true)
  const desk=group(g,'Place setting',0,h,0)
  laptop(desk,-.091,.702)
  flask(desk)
  napkin(desk)
  smallBag(p,1.98,2.485)
}

export function buildDining(parent,config) {
  const p=group(parent,'Table and loose belongings')
  table(p,config.table)
  rollingCase(p,...config.speaker)
  // Worn by the camera operator at 0:51, then left at the island in reverse.
  const pair=group(p,'Pool slides by island')
  pair.userData.noBake=true
  slide(pair,4.052,2.424,-.59)
  slide(pair,4.192,2.407,-.67)
  harbor(p,...config.art)
}
