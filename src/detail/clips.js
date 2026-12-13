import {ball,group,mat,pipe,rod} from '../kit.js'
import {turn} from '../common/forms.js'
import {L} from '../layout.js'

// Index of the pin in the cord path, sideways offset to the bare
// twisted pair and height of the cradle under the cable, in mm.
const seats=[[0,6,-2.34],[10,-6,-2.62],[21,6,-1.56],[32,6,-2.52],[42,-7,-3.91]]

export function clips(p,points,beamOffset){
  const g=group(p,'Festoon cable clips')
  const finish=mat('blackMetal',{color:0x282725,roughness:.42})
  for(const [index,dx,seat] of seats){
    const [x,y,z]=points[index]
    const pin=group(g,'Beam pin and wire cradle',x,y,z+beamOffset)
    const back=L.passage.z1-pin.position.z
    // The flared foot seats against the beam and sleeves the existing pin.
    const foot=turn(pin,'white',0,0,0,[
      [.0065,back-.0003],[.0065,back+.0015],[.0059,back+.0021],
      [.0043,back+.0021],[.0037,back+.003],[.0034,-.0085]
    ],8)
    foot.rotation.x=Math.PI/2
    foot.name='Painted stand-off'
    rod(pin,finish,0,0,-.009,0,0,-.0033,.0039,.0035,8).name='Crimp sleeve'

    // Kick sideways out of the sleeve, then roll up in front of both wires.
    const path=[
      [dx*.38,-.7,-7.6],[dx*.8,-1.1,-6.7],[dx,seat+.35,-4.4],
      [dx,seat-.75,-2.2],[dx,seat-1.1,0],[dx,seat-.45,2.45],
      [dx,seat+1.35,3.65],[dx,seat+4.1,3.75],[dx,seat+5.4,4.25]
    ].map(point=>point.map(mm=>mm*.001))
    pipe(pin,finish,path,.0011,11,5).name='Bent retaining wire'
    ball(pin,finish,...path.at(-1),.00152,.00152,.00152,5).name='Rounded tip'
  }
  return g
}
