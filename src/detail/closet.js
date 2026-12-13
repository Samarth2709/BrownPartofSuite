import {utilityCloth} from './utilityCloth.js'
import {lowRack} from './lowRack.js'
import {group,box,block,rod} from '../kit.js'
import {pi} from '../common/forms.js'
import {shoe} from './shoes.js'
import {L} from '../layout.js'

// Utility closet seen from the entry. The overhead supply is in services.js.
export function utility(p){
  const r=L.closets.sprinkler
  const g=group(p,'Low trainer stand',9.094,r.y,1.279,pi)
  lowRack(g)
  const finish=[
    {upper:0xa4a09a,base:0xeae3d4,tread:0x665554,tip:0xaba49c,liner:0x2b2322,lace:0xeeece5},
    {upper:0x201b21,base:0x4e453c,tip:0x504c4b,tape:0xecdfd0,liner:0x211d21,lace:0x2e2b2e},
    {upper:0x5b4139,base:0xefdfcd,tip:0x76524b,yoke:0x372d31,liner:0xb82b19,lace:0x3b2f2e}
  ]
  for(const [i,y] of [.057,.247,.43].entries()){
    for(let k=0;k<3;k++){
      if(i===1&&k===1)continue
      const a=group(g,'Utility trainers',-.254+.253*k,y+.006,.004*Math.sin(k+i),pi*.5+.017*(i-k))
      for(const f of [-1,1])shoe(a,{length:i===1?254:268,width:91,h:i===1?87:103,s:27,...finish[(i+2*k)%3]},f,
        1+f*5,57*f,.036*f)
    }
  }
  block(g,0,.249,0,.831,.498,.314)
  const h=group(p,'Painted utility rails',0,r.y,0)
  box(h,'trim',9.474,1.304,.567,.032,.214,.893,.003)
  box(h,'trim',9.07,1.304,1.446,1.179,.214,.028,.003)
  for(let i=0;i<4;i++){
    rod(h,'whiteMetal',9.456,1.314,.231+i*.219,9.46,1.314,.231+i*.219,.0035,.0036,9)
    rod(h,'whiteMetal',8.574+i*.322,1.31,1.43,8.574+i*.322,1.31,1.435,.0035,.0036,9)
  }
  utilityCloth(g,h)
}
