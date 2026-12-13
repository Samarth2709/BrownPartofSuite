// Exterior finishes are grouped by texture and shaded in linear light in
// courtyard.js. Base colors are sRGB. All coordinates are in metres.
import {box,mat} from '../kit.js'
export {box,mat,mesh,group,rod,pipe} from '../kit.js'
export {seeded,turn,disc,sheet,pi} from '../common/forms.js'
export const paint=(p,c,x,y,z,w,h,d,r=0)=>box(p,c,x,y,z,w,h,d,r,1)
export const brick=(c)=>mat('brick',{color:c})
export const stone=(c)=>mat('concrete',{color:c})
