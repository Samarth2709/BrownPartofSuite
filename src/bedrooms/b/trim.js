import {box,group,rod,mat} from '../../kit.js'
import {alarm} from '../../detail/alarm.js'

// The low shadow line over the framed shell continues along the desk wall.
// The adjacent edge around the window pier belongs to the original shell.
export function trim(p){
  const edge=group(p,'Upper raceway and ceiling return')
  box(edge,'wall',2.111,2.388,.017,4.222,.164,.034,.0018,2)
  box(edge,'trim',2.111,2.316,.0345,4.222,.010,.002,.0007)
  const x=1.275,z=1.31
  alarm(edge,x,2.47,z)
  box(edge,'trim',x/2-.029,2.463,z,x-.058,.014,.015,.001)
  for(const q of [.124,.774,1.17])box(edge,'trim',q,2.461,z,.021,.018,.020,.001)

  // Round painted blank above the wardrobe.
  const ivory=mat('whiteMetal',{color:0xeeeae0,roughness:.72})
  rod(edge,ivory,0,2.241,.895,.006,2.241,.895,.066,.066,32)
  rod(edge,ivory,.006,2.241,.895,.008,2.241,.895,.062,.060,32)
  // A small strip of coloured tape to the right of the distressed frame.
  const tape=group(p,'Printed tape remnant',2.455,1.523,2.6595)
  tape.rotation.z=-.047
  box(tape,0x454038,0,0,0,.043,.017,.001,.0003)
  for(const [i,c] of [0x857664,0xc4775a,0x4e8572,0x83b9ae].entries())
    box(tape,c,(i-1.5)*.0096,0,-.00061,.0092,.012,.00022)
}
