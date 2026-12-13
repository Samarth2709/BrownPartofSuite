import {group} from '../kit.js'
import {L} from '../layout.js'
import {buildLounge} from './lounge.js'
import {buildDining} from './dining.js'
import {buildWindow} from './window.js'
import {buildKitchen} from './kitchen.js'

// Anchors in metres, measured from the NW inside corner of the common room.
// The estimates are independent of camera settings and are shared by GI and client.
export const commonFit = {
  sofa:{x:2.715,z:5.37,depth:.736,long:1.89,short:1.305},
  rug:{x:3.879,z:4.03,w:2.884,d:2.328,yaw:.02},
  console:{x:5.474,z:3.928,diameter:.992,screen:1.526,top:.424},
  nest:{x:3.752,z:3.833,w:.896,d:.634,yaw:-1.14,h:.283,side:3.453},
  lamp:[5.619,5.235],
  scratch:[5.61,3.044],
  speaker:[.65,2.205],
  art:[1.572,1.841,L.living.z1-.014],
  table:{x:1.37,z:3.611,w:.90,d:1.93,h:.76,yaw:.05},
  radiator:{low:2.413,high:4.082,h:.773,d:.386},
  string:{x0:2.226,x1:4.762,y:2.337,z:1.741},
  island:{x0:2.249,x1:4.209,z0:1.405,z1:2.137,h:.915},
  kitchen:{
    wall:L.living.recess.z0,end:L.passage.kitchenBack-.003,depth:.639,returnDepth:.656,
    fridgeX:2.701,fridgeW:.809,fridgeH:1.695,rangeX:4.403,rangeW:.765,
    low:1.405,middle:1.688,high:1.945,work:.914,sinkZ:.782
  }
}

export function buildCommon(parent,settings=commonFit){
  const g=group(parent,'H206 · common room',0,L.living.y,0)
  buildLounge(g,settings)
  buildDining(g,settings)
  buildWindow(g,settings)
  buildKitchen(g,settings)
  return g
}

// Call after setupLighting, so probe lighting can be applied to each shoe.
export function setSlides(scene,visible){
  const pair=scene.getObjectByName('Pool slides by island')
  if(pair)pair.visible=!!visible
}
