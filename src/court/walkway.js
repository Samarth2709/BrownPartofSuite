import { Float32BufferAttribute } from 'three'
import { brick, disc, mat, paint, pi, rod, seeded, sheet, stone } from './kit.js'

export function walkway(w){
  const rand=seeded(2608)
  const start=-8.16, end=8.74, length=end-start, mid=(start+end)/2
  const blocks=16, pitch=length/blocks, cap=.974, deck=.756

  // The backing stays at Z=0. Only the spandrels and the end pier come
  // forward of the glazing. The pier closes the gap to the distant wing.
  paint(w,brick(0x5f3934),mid,-4.773,-.22,length,11.014,.44)
  paint(w,brick(0x673e37),8.415,-5.29,.092,.65,9.98,.184)
  for(let i=1;i<=3;i++){
    const y=-.32-2.64*i
    paint(w,brick(0x623933),-.035,y+.353,.049,16.25,.582,.098)
    paint(w,0x3f3030,-.035,y+.031,.064,16.25,.062,.128)
  }

  // Twelve courses under the shadow band. Water tracks start at the
  // coping joints and fade unevenly down the wall.
  const clay=mat('brick',{color:0x77443a,vertexColors:true})
  const wash=Array.from({length:blocks+1},()=>.1+.29*rand()), colors=[]
  const face=sheet(w,clay,blocks*6,5,(u,v,i)=>{
    const x=start+length*u, y=-.3+.828*v
    const wet=i%6===0?wash[i/6]*v*v:0
    const gain=(.89+.19*rand()-wet)*(1-.28*v**5)
    colors.push(gain,gain*(1+.07*rand()),gain*(1+.11*rand()))
    return [x,y,.194,x,y+.3]
  })
  face.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  paint(w,0x402d2b,mid,-.309,.099,length,.022,.212)
  paint(w,brick(0x4f3735),mid,.636,.101,length,.22,.213)
  paint(w,0x362929,mid,.744,-.002,length,.024,.486)
  for(const x of [start+.012,end-.012])
    paint(w,brick(0x673d36),x,.114,.097,.024,.828,.194)

  // Recessed bedding shows through the joints. Each bevelled stone has
  // its own damp lower corners, continuing the marks on the brick below.
  const concrete=[0xb9afa6,0xbeb6af,0xb2aaa4,0xc1b8ad].map(color=>
    mat('concrete',{color,vertexColors:true}))
  paint(w,stone(0x7a726e),mid,.857,-.077,length-.022,.202,.714)
  for(let i=0;i<blocks;i++){
    const finish=concrete[Math.floor(rand()*concrete.length)]
    const block=paint(w,finish,start+pitch*(i+.5),(cap+deck)/2,-.077,pitch-.013,cap-deck,.75,.009)
    const geo=block.geometry.clone(), pos=geo.attributes.position, shade=[]
    for(let j=0;j<pos.count;j++){
      const damp=wash[pos.getX(j)<0?i:i+1]*(pos.getY(j)<0?.65:.09)
      shade.push(1-damp,1-damp,1-.88*damp)
    }
    geo.setAttribute('color',new Float32BufferAttribute(shade,3))
    block.geometry=geo
  }
  paint(w,stone(0x827e7a),0,deck-.08,-4,16.2,.16,7.51)
  paint(w,stone(0x716b68),8.42,deck-.08,-4,.64,.16,7.51)

  // The front rail is socketed into the stone. Keep the feet clear of
  // joints and leave the underside of each horizontal tube visible.
  const z=-.172, top=1.704, post=0x403331, railStart=-8.02
  for(let i=0;i<=10;i++){
    const x=-7.975+1.605*i
    paint(w,0x503b34,x,cap+.009,z,.122,.018,.132)
    paint(w,i%3?0x493531:0x5b4034,x,cap+.047,z,.069,.076,.073)
    paint(w,post,x,(top+cap)/2,z,.043,top-cap,.05)
    for(const s of [-1,1])disc(w,0x756052,x+.045*s,cap+.018,z+.046,.009,.011,6)
    if(i%3===1)rod(w,0x483833,x-.05,top,z,x+.05,top,z,.029,.029,8)
  }
  for(let i=0;i<=3;i++){
    const h=top-.186*(3-i)
    if(i<3)rod(w,0x413333,railStart,h,z,end,h,z,.014,.014,8)
    rod(w,post,end-.063,h,z,end,h,z,.035,.043,8)
  }

  // The exposed crown of the handrail is rubbed paler than its underside.
  const wear=[], patina=Array.from({length:33},()=>.13+.44*rand())
  const rail=sheet(w,mat(0x473934,{vertexColors:true}),8,32,(u,v,i,j)=>{
    const up=Math.cos(2*pi*u), front=Math.sin(2*pi*u)
    const k=.88+patina[j]*Math.max(0,up)
    wear.push(k,k,k)
    return [railStart+(end-railStart)*v,top+.024*up,z+.024*front]
  },1,1,true)
  rail.geometry.setAttribute('color',new Float32BufferAttribute(wear,3))
  rod(w,post,railStart-.014,top,z,railStart+.014,top,z,.026,.026,8)

  // A second, lower rail across the walk meets the return of the ribbed
  // screen behind the last bays. Both bear on the roof slab.
  const back=-2.11
  paint(w,stone(0x756d69),-4,deck+.053,back,8.1,.106,.164)
  for(let i=0;i<=5;i++)paint(w,post,-7.98+1.596*i,1.221,back,.038,.724,.044)
  for(let i=0;i<4;i++){
    const h=.978+.202*i
    rod(w,0x4b3e3a,-8,h,back,.025,h,back,i===3?.021:.012,undefined,7)
  }
  paint(w,0x574541,3.94,1.277,-.628,7.86,1.042,.095)
  paint(w,0x493937,.01,1.277,-1.388,.092,1.042,1.546)
  paint(w,0x6a554c,3.947,1.806,-.63,7.91,.035,.144)
  for(let i=0;i<=19;i++)paint(w,i%4?0x483633:0x503e3b,.04+i*.41,1.277,-.561,.042,1.02,.053)
}
