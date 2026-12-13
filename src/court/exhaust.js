import { Color, Float32BufferAttribute } from 'three'
import { disc, group, mat, paint, pi, rod, sheet, turn } from './kit.js'

export function exhaust(g){
  const a=group(g,'Exhaust',-3.56,-.498,-2.40)
  a.scale.set(1.12,1.34,1.12)
  // The round takeoff sits slightly off centre on the square flashing.
  const dx=.027,dz=-.021, head=group(a,'Galvanized cowl',dx,0,dz)
  const steel=mat(0xffffff,{vertexColors:true}), sides=32
  const {cos,sin}=Math

  // Each row is [radius, height, tint]. Keep the broad changes in the zinc
  // finish continuous around the cut, with finer rain marks down the jacket.
  function finish(part,rows,n){
    const p=part.geometry.attributes.position, colors=[], tint=new Color()
    for(let j=0;j<rows.length;j++)for(let i=0;i<=n;i++){
      const k=j*(n+1)+i, angle=Math.atan2(p.getX(k),p.getZ(k))
      const wash=.96+.24*cos(angle+.52)+.055*cos(4*angle-.6)
      const streak=.041*sin(11*angle)+.027*cos(15*angle+8*p.getY(k))
      tint.setHex(rows[j][2]).multiplyScalar(wash+streak).toArray(colors,3*k)
    }
    part.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  }
  const spin=rows=>finish(turn(head,steel,0,0,0,rows,sides),rows,sides)

  // Folded curb, then four separate gores so the corners hold a hard crease.
  paint(a,0x736c64,0,.027,0,.684,.064,.684)
  paint(a,0x9b9386,0,.071,0,.692,.024,.692)
  const shoulder=[[.341,.083,0x877f72],[.211,.345,0xb7b0a2],[.18,.377,0x999082]]
  for(let side=0;side<4;side++){
    const start=side*pi/2-pi/4
    const panel=sheet(a,steel,8,2,(u,v,i,j)=>{
      const q=start+u*pi/2, [r,h]=shoulder[j]
      const radius=j?r:r/cos((u-.5)*pi/2)
      return [radius*sin(q)+(j?dx:0),h,radius*cos(q)+(j?dz:0)]
    })
    finish(panel,shoulder,8)
    rod(a,0xbeb6a8,.482*sin(start),.083,.482*cos(start),
      dx+.211*sin(start),.345,dz+.211*cos(start),.0045,.003,5)
  }

  // Crimp at the neck, dark undercut beneath the drum and its lower hem.
  spin([[.18,.377,0x8e8475],[.188,.383,0xada697],[.188,.397,0xbbb3a6],
    [.18,.403,0x938a7c],[.18,.47,0xa49c8f],[.18,.531,0x776f64]])
  spin([[.18,.531,0x625f59],[.257,.545,0x8c867e],[.305,.563,0x857e74]])
  spin([[.305,.563,0x7b736a],[.311,.571,0xaca496],[.311,.598,0xa9a194]])

  // A straight wind band with two narrow, rolled stiffening beads.
  const bead=h=>spin([[.311,h,0x948d81],[.319,h+.006,0xb1a99d],
    [.32,h+.016,0xc9c3b8],[.315,h+.023,0xccc6bc],[.311,h+.025,0x9d968c]])
  bead(.598)
  spin([[.311,.623,0xa49b8d],[.311,.644,0xb8b0a3],[.311,.732,0xbcb6ab],
    [.311,.767,0xaba497],[.311,.775,0x8e877b]])
  bead(.775)
  spin([[.311,.8,0xb6afa3],[.311,.816,0xb8b3aa],[.315,.824,0xcac5bc],
    [.311,.829,0xccc7be],[.301,.829,0xaba598]])

  // The opening is an annulus. Return the lip down inside the band, leaving
  // a deep channel between it and the suspended cone, bridged by four tabs.
  spin([[.301,.829,0x807e77],[.301,.805,0x65635e],[.301,.636,0x393736]])
  spin([[.301,.636,0x393736],[.175,.636,0x292929]])
  spin([[.175,.636,0x323232],[.175,.779,0x514f49],[.246,.8,0x756e63]])
  spin([[.246,.8,0x928d81],[.252,.808,0xb0aa9e],[.252,.814,0xccc5b9]])
  spin([[.252,.814,0xada699],[.232,.823,0xbeb7ac],[.034,.914,0xbcb5aa],
    [.019,.917,0xaaa397]])
  disc(head,0xb9b4aa,0,.913,0,.021,.008,12)
  for(let i=0;i<4;i++){
    const q=(1+8*i)*pi/16
    const joint=group(head,'Lap seam',0,0,0,q)
    paint(joint,0x938d83,0,.795,.271,.023,.012,.078)
    paint(joint,0x999284,0,.699,.311,.008,.151,.004)
    for(const h of [.662,.743])
      rod(joint,0x777066,0,h,.312,0,h,.318,.007,.005,6)
    rod(joint,0xa49c90,0,.814,.25,0,.914,.034,.0038,.002,5)
  }
}
