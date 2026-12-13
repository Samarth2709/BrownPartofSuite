import { Float32BufferAttribute } from 'three'
import { brick, group, mat, paint, seeded, sheet, stone } from './kit.js'
import { windows } from './windows.js'

export function wing(r,random){
  const local=seeded(7219), start=-20.5, end=44.5, foot=-12.19, cornice=6.045
  const clay=mat('brick',{color:0x8f695d,vertexColors:true})
  const jamb=brick(0x68473c), soffit=brick(0x513b35), depth=.18
  const count=46, pitch=(end-start)/count
  const wash=Array.from({length:count+1},()=>.03+.21*local())
  const frames=group(r,'Recessed sashes',0,0,-.168)
  paint(r,brick(0x694b43),12,(foot+cornice)/2,-.28,65,cornice-foot,.2)

  // The head and sill heights describe the masonry openings, including
  // the lintel and projecting sill of the common window assembly.
  function opening(row,left,right,k,lit,bottom=row.bottom){
    const {top}=row
    row.holes.push([left,right,bottom])
    windows(frames,(left+right)/2,(top+bottom)/2+.021,right-left-.108,top-bottom-.186,k,1,random,lit)
  }
  // Outer jambs read along the wall at 1:28. Each pair straddles a bay.
  // The four-light strips alternate which jamb they share with the pair.
  const bays=[[-5.99,-1.26],[-.60,4.07],[4.77,9.29],[9.95,14.38],
    [15.04,19.37],[20.04,24.14],[24.78,28.72],[29.39,33.24],[33.91,37.76]]
  const landL=-11.73, landR=-6.78
  const rows=[], landings=[], south=[]
  for(let floor=0;floor<5;floor++){
    const top=floor===0 ? 4.76 : 2.322-(floor-1)*2.554
    const row={top,bottom:top-(floor ? 1.375 : 1.325),holes:[]}
    rows.push(row)
    for(const [i,[a,b]] of bays.entries()){
      const span=(b-a)*.732, w=(b-a)*.23
      const left=floor && i%2 ? b-span : a, right=floor && !(i%2) ? a+span : b
      if(floor%2){
        // Beyond the second stair the sills meet the high coping.
        const sill=floor===1 && i>=3 ? 1.193 : row.bottom
        opening(row,left,right,4,random()>.95,sill)
      }else{
        opening(row,left,left+w,1,random()>.925)
        opening(row,right-w,right,1,random()>.925)
      }
    }
    // At the walk junction the second landing starts immediately below
    // the green spandrel, well above the neighboring classroom lintels.
    const head=floor===0 ? 4.81 : 2.756-(floor-1)*2.554
    const landing={top:head,bottom:head-(floor ? 1.45 : 1.36),holes:[]}
    landings.push(landing)
    opening(landing,landL,landR,5,true)
    const side={top,bottom:row.bottom,holes:[]}
    south.push(side)
    opening(side,-14.53,-12.67,3,false)
  }

  // Continuous metre UVs around the openings keep the bed joints level.
  // A little variation in firing and rain below the overhang breaks up
  // the long repeated bond without varying the shared window RNG.
  function face(a,b,low,high){
    if(b<=a)return
    const colors=[], n=Math.ceil((b-a)/(high===cornice ? .28 : 1.16))
    const panel=sheet(r,clay,n,1,(u,v)=>{
      const x=a+(b-a)*u, y=v ? high : low
      const s=(x-start)/pitch, joint=Math.round(s)
      const stain=wash[joint]*Math.max(0,1-4*Math.abs(s-joint))
      const gain=(.955+.09*local())*(y===cornice ? .86-stain : 1)
      colors.push(gain,gain*(.977+.046*local()),gain*(.96+.075*local()))
      return [x,y,0,x,y-.977]
    })
    panel.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  }
  function section(a,b,courses,landing=false){
    let last=cornice
    for(const {top,bottom:base,holes} of courses){
      if(landing && last<cornice){
        paint(r,0x46605b,(a+b)/2,(top+last)/2,-.091,b-a,last-top,.15)
        paint(r,0x314443,(a+b)/2,top+.028,-.012,b-a,.056,.044)
        for(const x of [a+.019,b-.019])
          paint(r,0x354745,x,(top+last)/2,-.038,.038,last-top,.076)
      }else face(a,b,top,last)
      let x=a
      for(const [left,right,bottom] of holes){
        face(x,left,base,top)
        if(bottom>base)face(left,right,base,bottom)
        // Turn the brick into the recess on both sides and across the
        // head. The sill nose projects clear of the outer face.
        for(const edge of [left,right])sheet(r,jamb,1,1,(u,v)=>{
          const z=-depth*(edge===left ? u : 1-u), y=v ? top : bottom
          return [edge,y,z,edge-z,y-.977]
        })
        for(const y of [top,bottom])sheet(r,soffit,1,1,(u,v)=>{
          const z=-depth*(y===top ? 1-v : v), x=u ? right : left
          return [x,y,z,x,z]
        })
        x=right
      }
      face(x,b,base,top)
      last=base
    }
    face(a,b,foot,last)
  }
  section(start,landL,south)
  section(landL,landR,landings,true)
  section(landR,end,rows)
  for(const x of [start,end])sheet(r,jamb,1,1,(u,v)=>{
    const y=v ? cornice : foot, z=-depth*(x===start ? 1-u : u)
    return [x,y,z,z,y-.977]
  })
  for(const y of [foot,cornice])sheet(r,jamb,1,1,(u,v)=>{
    const x=u ? end : start, z=-depth*(y===foot ? 1-v : v)
    return [x,y,z,x,z]
  })

  // Recessed slots follow the bay ends. The short brick piers carry a
  // header course, a thin flashing and a jointed overhanging stone cap.
  paint(r,brick(0x57413c),12,6.1485,-.228,65,.207,.304)
  const slots=[[-17.53,-12.54],[landL,landR],...bays,[38.43,43.22]]
  for(let i=0;i<=slots.length;i++){
    const a=i ? slots[i-1][1] : start, b=i<slots.length ? slots[i][0] : end
    paint(r,brick(0x896457),(a+b)/2,6.1485,-.19,b-a,.207,.38)
  }
  paint(r,brick(0x7e5c50),12,6.302,-.178,65,.1,.404)
  paint(r,0x4a3e3c,12,6.377,-.154,65,.05,.492)
  paint(r,stone(0x675955),12,6.518,-.165,65,.22,.594)
  const stones=[0x82756e,0x796d69,0x81736d,0x86786f].map(stone)
  for(let i=0;i<count;i++){
    const finish=stones[Math.floor(local()*stones.length)]
    paint(r,finish,start+(i+.5)*pitch,6.518,-.165,pitch-.014,.232,.63)
  }
}
