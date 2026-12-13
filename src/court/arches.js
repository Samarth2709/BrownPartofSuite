import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { brick, group, mat, mesh, paint, pi, seeded, sheet, stone } from './kit.js'
import { windows } from './windows.js'

// The stone belt turns a corner in the 1:21 and 1:31 views. Both elevations
// are drawn looking into -Z, with the corner at the origin of each face.
// The long wall runs past the near jamb even when looking along the
// glass. Its far end is off camera. Continue the observed bay spacing.
const sideBays=18, long=sideBays*1.82+.12, short=7.92, top=9.81
const floors=[2.51,4.24,6.13,7.94,9.39]

function masonry(wall,start,length,bays,rand){
  const clay=mat('brick',{color:0x73443e,vertexColors:true})
  const stains=Array.from({length:bays*4+1},()=>rand()**3)
  const tint=[], levels=[-8.59,1.2,2.81,3.51,3.77,4.89,5.52,6.47,7.16,7.59,8.59,8.98,top]
  const face=sheet(wall,clay,bays*4,levels.length-1,(u,v,i,j)=>{
    const x=start+length*u, y=levels[j]
    // Damp streaks below projecting courses and the cornice. Carry mortar
    // joints around the corner at the same height on the two elevations.
    const drip=j===3||j===8||j===10
    const gain=(.82+.28*rand())*(drip?.76-.4*stains[i]:1-.13*stains[i])
    tint.push(gain,gain*(.94+.14*rand()),gain*(.91+.19*rand()))
    return [x,y,0,x,y]
  })
  face.geometry.setAttribute('color',new Float32BufferAttribute(tint,3))

  // A narrow joint exposes the continuous darker bedding behind each cut
  // length. The short elevation carries the last stone across the corner.
  for(const [y,h,depth] of [[3.656,.128,.209],[7.224,.102,.17]]){
    const finishes=[0xb4a694,0x9d8e7e,0xa89a8c,0x998775]
    const step=length/(2*bays)
    for(let i=0;i<2*bays;i++){
      const extra=start===0&&i===0?depth:0
      const x=start+step*(i+.5)-extra/2
      const d=extra||.052
      paint(wall,stone(finishes[i%4]),x,y,depth-d/2,step+extra-.014,h-.004,d)
    }
  }
}

// Flat normals at the edges of the cut stones. The soffit, bevel and back
// of the recess are visible from below and at grazing angles.
function carving(wall,rand){
  const position=[], color=[], index=[], tint=new Color()
  function face(c,a,b,d,e){
    const k=position.length/3
    tint.setHex(c)
    for(const p of e?[a,b,d,e]:[a,b,d]){
      position.push(...p)
      color.push(tint.r,tint.g,tint.b)
    }
    index.push(k,k+1,k+2)
    if(e)index.push(k,k+2,k+3)
  }
  function arch(x,y){
    const point=(a,r,z)=>[x+r*Math.cos(a),y+r*Math.sin(a),z]
    const section=a=>[point(a,.38,.029),point(a,.38,.154),
      point(a,.422,.202),point(a,.553,.182),point(a,.553,0)]
    let a=section(0)
    face(0x432d2a,a[0],a[4],a[3],a[1])
    face(0x432d2a,a[1],a[3],a[2])
    for(let i=0;i<9;i++){
      const b=section((i+1)*pi/9)
      const voussoir=i===4?0xb69b7e:i%2?0x845347:rand()<.5?0x9c7260:0x986856
      face(0x613d38,[x,y,.029],a[0],b[0])
      face(0x362627,a[0],a[1],b[1],b[0])
      face(0x57342f,a[1],a[2],b[2],b[1])
      face(voussoir,a[2],a[3],b[3],b[2])
      face(0x71463f,a[3],a[4],b[4],b[3])
      a=b
    }
    face(0x432d2a,a[0],a[1],a[3],a[4])
    face(0x432d2a,a[1],a[2],a[3])
    // Small pale bosses sit inside the brick tympana, below the keystones.
    const rim=a=>[x+.094*Math.cos(a),y+.172+.126*Math.sin(a),.036]
    for(let i=0;i<8;i++)face(i<4?0xbaa48b:0x876e5f,
      [x,y+.172,.116],rim(i*pi/4),rim((i+1)*pi/4))
  }
  function trim(x,y,w,h,f,lit,returnBay){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2
    const strip=(c,a,b,d,e,z)=>face(c,[a,b,z],[d,b,z],[d,e,z],[a,e,z])
    const pale=f===1?0xc6bbaa:0xb3a899
    for(const edge of [l-.015,r+.015])strip(pale,edge-.038,b,edge+.038,t+.02,.153)
    strip(0xa79b88,l-.052,t-.028,r+.052,t+.052,.157)
    if(f===4){
      for(const dx of [-.27,0,.27])strip(pale,x+dx-.017,b,x+dx+.017,t,.15)
      return
    }
    strip(0xbcb6a9,l,y-.019,r,y+.019,.186)
    paint(wall,stone(f%2?0xb1a18d:0x998a7b),x,b-.055,.145,w+.244,.089,.282)
    // High sashes catch the sky. On the return the warm pools of light
    // in the two upper panes stop above the meeting rails.
    if(returnBay && lit && (f===1||f===2)){
      strip(0xeac480,l+.056,t-.237,r-.093,t-.103,.122)
      strip(0x534a45,l+.034,b+.048,r-.052,y-.041,.122)
    }else if(!lit && (f>1||returnBay&&f===1)){
      strip(rand()<.5?0x94a6b2:0xa1b0b7,l+.046,y+.057,r-.043,t-.045,.122)
    }
    if(f===0){
      face(0xa28c76,[x-.062,t+.053,.154],[x+.062,t+.053,.154],
        [x+.096,t+.221,.087],[x-.096,t+.221,.087])
    }
    if(f!==1)return
    const spring=t+.077
    for(const sign of [-1,1]){
      const u=x+sign*.466
      paint(wall,brick(0x653934),u,(spring+b)/2,.078,.166,spring-b,.156)
      paint(wall,stone(0x94755f),u,spring-.044,.099,.224,.088,.208)
    }
    arch(x,spring)
  }
  function finish(){
    const geo=new BufferGeometry()
    geo.setAttribute('position',new Float32BufferAttribute(position,3))
    geo.setAttribute('color',new Float32BufferAttribute(color,3))
    geo.setIndex(index)
    geo.computeVertexNormals()
    mesh(wall,mat(0xffffff,{vertexColors:true}),geo)
  }
  return {trim,finish}
}

export function arches(south,random){
  const rand=seeded(21831)
  const end=group(south,'Arched return above the adjoining roof',2.59,-.124,2.955)
  const side=group(end,'Long brick elevation',0,0,0,-pi/2)
  masonry(side,-long,long,sideBays,rand)
  masonry(end,0,short,4,rand)
  const block=(m,y,h,overhang)=>paint(end,m,short/2,y,-long/2,
    short+2*overhang,h,long+2*overhang)
  block(brick(0x603934),(top-8.59)/2,top+8.59,-.012)
  block(0x462e2e,3.561,.078,.121)
  block(stone(0x715b50),3.656,.128,.181)
  block(stone(0x705c52),7.224,.102,.143)
  block(0x4f3433,8.847,.156,.162)
  block(stone(0x826655),8.973,.107,.237)
  block(stone(0x998979),9.079,.112,.315)
  block(stone(0x9e8f7e),top,.108,.156)
  paint(end,brick(0x693a34),.119,5.45,-.119,.39,3.48,.39)
  paint(end,stone(0x8c6956),.119,4.742,-.119,.457,.092,.457)
  const broad=carving(side,rand), narrow=carving(end,rand)
  const recess=seeded(31942)
  for(let f=0;f<floors.length;f++)for(let n=0;n<13;n++){
    const returnBay=n>=10, attic=f===4
    const x=returnBay?1.16+(n-10)*1.74:-.927-(9-n)*1.82
    const y=floors[f],w=attic?1.102:.608,h=attic?.328:.942
    // Keep the original occupancy draw plus the tall single-sash template's
    // five draws per opening. The first two rooms on the return glow amber.
    const occupied=random()>.83
    const lit=f===1||f===2 ? (returnBay?n<12:n<6&&occupied) : !attic&&occupied
    windows(returnBay?end:side,x,y,w,h,1,attic?1:2,random,lit,true)
    const detail=returnBay?narrow:broad
    detail.trim(x,y,w,h,f,lit,returnBay)
  }
  // Preserve the shared sequence for the rest of the court. Only the
  // top of the fourth bay rises above the perpendicular low wing.
  for(let f=0;f<floors.length;f++){
    const y=floors[f],attic=f===4,w=attic?1.102:.608,h=attic?.328:.942
    for(let bay=10;bay<sideBays;bay++){
      const x=-.927-bay*1.82,lit=!attic&&recess()>.875
      windows(side,x,y,w,h,1,attic?1:2,recess,lit,true)
      broad.trim(x,y,w,h,f,lit,false)
    }
    if(f<3)continue
    const x=6.464
    windows(end,x,y,w,h,1,attic?1:2,recess,false,true)
    narrow.trim(x,y,w,h,f,false,true)
  }
  broad.finish()
  narrow.finish()
}
