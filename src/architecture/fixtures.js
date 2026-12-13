import {patternedLens} from '../detail/pattern.js'
import {linear} from '../detail/linear.js'
import {taskLamp} from '../detail/taskLamp.js'
import {flush} from '../detail/flush.js'
import {redShade as wrapShade} from '../detail/redShade.js'
import {group,light,mat,rod} from '../kit.js'
import {L} from '../layout.js'

export function fixtures(parent){
  const p=group(parent,'Installed lighting')
  // Centers from the sweep past the couch. Orthorectifying the near
  // diffuser against the ceiling gives a diameter of about 450 mm.
  // White balance differs across the two halves of the common room.
  // The dining end is amber even on the same white vinyl and wall paint.
  flush(p,1.596,2.47,4.091,0xffcf89,3.66,.219)
  flush(p,4.547,2.47,4.08,0xffedd5,3.13,.219)
  flush(p,1.590,2.47,1.325,0xffe3b4,4.13,.219)
  // Match the luminous rim and the reflected highlight on the return
  // at 0:44.5. The centre of emission sits 20 mm below the lens.
  // The downward lobe lights the amber patch visible from both flights
  // without washing the nearby door head in the same amount of light.
  flush(p,7.4,2.47,2.218,0xffb77d,7.82,.201,0,.075,'opal')
  flush(p,5.99,-.33,-.69,0xe8f1ff,2.65)
  // Long prismatic lens just inside the kitchen bulkhead at 0:48–0:49.
  const task=group(p,'Kitchen task light',4.105,2.47,1.22)
  taskLamp(task)
  for(const x of [-.39,.39])light(task,x,-.113,0,0xecf5ff,2.23,.208,5)
  flush(p,6.27,-.33,.88,0xfff0db,3.05)
  flush(p,7.55,-.33,.88,0xfff1df,2.3)
  flush(p,7.361,1.07,4.905,0xeff6ff,2.64,.185)
  flush(p,9.161,1.07,2.626,0xeef4ff,2.42)
  redShade(p)
  // Daylight-blue fill near the open fourth flight, observed at 2:26.
  // The uncovered half of the cool bulkhead spills up the stairwell.
  light(p,8.281,3.48,5.264,0xc1d6e3,1.77,.34,3.09)
  flush(p,6.90,5.27,2.16,0xfff5e7,3.14)
  flush(p,5.544,5.27,2.655,0xfff3e6,3.68,.157)
  flush(p,5.51,5.27,4.707,0xebf4ff,2.25,.199)
  flush(p,7.395,5.27,.651,0xfff8f1,3.76,.245)
  flush(p,6.54,2.29,.87,0xedf4ff,1.84,.082,1)
  flush(p,7.89,2.29,.88,0xfff7f0,1.078,.082,1)
  // The two reflected spots on the east tile panel at 2:03.5–2:04
  // locate a second small lamp in the short bay over the door.
  flush(p,9.1987,2.29,-.1155,0xecf0ff,2.28,.074,1)
  flush(p,9.1987,2.29,.9642,0xecf0ff,2.04,.074,1)
  const s=group(p,'Cool bulkhead',7.295,3.64,5.42)
  s.rotation.x=Math.PI/2
  flush(s,0,0,0,0x94d4ff,3.88,.150)
  patternedLens(s)
  for(const room of Object.values(L.rooms)){
    const {x0,x1,y,z0,z1,id}=room
    const p2=group(p,'Linear bedroom light · '+id,(x0+x1)/2,y+L.clear,(z0+z1)/2)
    const lit=id!=='C'
    linear(p2,id)
    if(lit)for(const dx of [-.39,.39]){
      const source=light(p2,dx,-.132,0,id==='B'?0xfff8ef:0xffedda,id==='B'?2.97:2.3,.22,5)
      source.userData.source.circuit=id==='D'?2:id==='B'?3:0
    }
  }
}

// The red light is fabric over a round ceiling fixture. Its hem is gathered
// into one longer triangular fold. Give the light a full cloth silhouette
// and a separate emissive lobe, without baking an opaque cover over the LED.
function redShade(parent){
  const p=group(parent,'Red fabric at H206C and D',9.035,3.87,2.725)
  rod(p,'whiteMetal',0,0,0,0,-.023,0,.181,.180,32)
  const led=mat('diffuser',{emissive:0xff9284,emissiveIntensity:5})
  rod(p,led,0,-.023,0,0,-.052,0,.17,.157,40)
  wrapShade(p)
  // Most light leaves through the gap above the cloth. The seam on the
  // far side transmits more than the doubled near hem. Keep its light
  // on the upper landing instead of flooding the open bedroom leaves.
  light(p,0,-.162,0,0xff003e,1.14,.159,1.23).userData.source.direction=[.23,.91,-.35]
  light(p,0,-.196,-.113,0xff0035,.735,.162,1.59).userData.source.direction=[.075,-.16,-.984]
  light(p,0,-.432,.013,0xff122b,.046,.088,2.18).userData.source.direction=[0,-1,0]
}
