import { Color, Float32BufferAttribute } from 'three'
import { brick, disc, group, mat, paint, pi, rod, seeded, sheet, stone } from './kit.js'
import { windows } from './windows.js'

// Fix the bed joints to the neighboring wing's sill datum. Box geometries
// are shared by the kit, so only change the UVs on a private copy.
function masonry(g,tint,x,y,z,w,h,d){
  const block=paint(g,brick(tint),x,y,z,w,h,d)
  block.geometry=block.geometry.clone()
  const {normal,uv}=block.geometry.attributes
  for(let i=0;i<uv.count;i++){
    if(normal.getY(i))continue
    const u=x*normal.getZ(i)-z*normal.getX(i)
    uv.setXY(i,uv.getX(i)+u,uv.getY(i)+y-.977)
  }
}

// The parapet runs back into the wing on either side of an open roof.
// In section the stone projects beyond the brick, then falls to the roof.
function coping(g,w,d,base,weather){
  const radius=.46, side=d-radius, front=w-2*radius
  const path=[]
  function station(x,z,nx,nz,joint=false){
    const p=path.at(-1)
    const u=p?p.u+Math.hypot(x-p.x,z-p.z):0
    path.push({x,z,nx,nz,u,joint,wash:joint?.53+.24*weather():.9+.19*weather()})
  }
  function run(x,z,nx,nz,length){
    const n=Math.round(length/1.07)
    for(let i=0;i<=n;i++){
      const joint=i>0&&i<n
      for(const delta of joint?[-.014,0,.014]:[0]){
        const s=i*length/n+delta
        station(x+nz*s,z-nx*s,nx,nz,joint&&delta===0)
      }
    }
  }
  function corner(sign){
    for(let i=1;i<4;i++){
      const a=(sign<0?i-4:i)*pi/8, nx=Math.sin(a), nz=Math.cos(a)
      station(sign*front/2+radius*nx,side+radius*nz,nx,nz)
    }
  }
  run(-w/2,0,-1,0,side)
  corner(-1)
  run(-front/2,d,0,1,front)
  corner(1)
  run(w/2,side,1,0,side)

  const clay=mat('brick',{color:0xffffff,vertexColors:true})
  const stonework=mat('concrete',{color:0xffffff,vertexColors:true})
  const color=new Color()
  function strip(material,section){
    for(let k=1;k<section.length;k++){
      const colors=[]
      const band=sheet(g,material,path.length-1,1,(u,v,i,j)=>{
        const {x,z,nx,nz,wash,joint}=path[i]
        const [inset,y,tint,stain]=section[k-1+j]
        const cut=joint&&material===stonework&&y>.994?.006:0
        const a=x-(inset+cut)*nx, b=z-(inset+cut)*nz
        color.setHex(tint).multiplyScalar(1+(wash-1)*stain).toArray(colors,colors.length)
        return [a,y-cut,b,...(section[k-1][1]===section[k][1]?[a,b]:[path[i].u,y-.977])]
      })
      band.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
    }
  }
  strip(clay,[[.458,base,0x412c29,0],[.075,base,0x643d36,.18],
    [.075,.839,0x784a41,.58],[.075,.994,0x493334,1]])
  strip(stonework,[[.075,.994,0x564747,1],[.008,.994,0x756565,1],
    [0,1.011,0x857572,1],[0,1.216,0xaea49c,.85],[.018,1.234,0xbcb4aa,1],
    [.355,1.234,0xb9b1a8,1],[.355,.873,0x716963,.7]])
  paint(g,stone(0x655956),0,.865,(d-.312)/2,w-.624,.09,d-.312)
}

function pier(g,d,head,foot,weather){
  const x=-.618, height=head-foot
  masonry(g,0x603832,x,foot+height/2,d-.155,.946,height,.669)
  // Runoff gathers at the two ends of the little projecting wash.
  const finish=mat('brick',{color:0x74433a,vertexColors:true}), colors=[]
  const panel=sheet(g,finish,8,6,(u,v)=>{
    const edge=Math.abs(2*u-1), y=head-height*(1-v)**1.6
    const damp=.31*edge**5*v+.43*v**12+.27*(1-v)**3
    const gain=(.88+.22*weather())*(1-damp)
    colors.push(gain,gain*(.96+.09*weather()),gain*(1+.2*damp))
    const a=x+.946*(u-.5)
    return [a,y,d+.184,a,y-.977]
  })
  panel.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  paint(g,stone(0x826d61),x,head-.03,d-.068,1.01,.06,.611)
  paint(g,0x472d2c,x,head-.076,d+.147,.965,.032,.141)
  masonry(g,0x593735,x,foot+.77,d+.18,.984,1.54,.094)
}

function core(g,random,weather,z,w,d,near){
  const a=group(g,'Projecting stair bay',-17.19,0,z,pi/2)
  const head=near?-.382:-.075, foot=-9.665, reveal=d-.45
  coping(a,w,d,head,weather)
  masonry(a,0x653d36,0,(foot+.88)/2,reveal/2,w-.46,.88-foot,reveal)
  const width=near?2.38:1.89, axis=near?-.15:-.54
  const glass=group(a,'Stacked windows',axis,0,reveal)
  for(let i=0;i<4;i++){
    const y=near?-1.49-i*2.2:-.825-i*2.6
    windows(glass,0,y,width,near?2.004:1.2,2,1,random,false)
  }
  // The two lights of the near stack continue beside a single deep pier.
  // Outer jambs step back twice from the face of the curved lintel.
  const outer=w/2-.148
  for(const s of [-1,1]){
    const jamb=width/2+.065+s*axis
    masonry(a,near?0x73443b:0x71433c,s*(outer+jamb)/2,(head+foot)/2,(d-.22)/2,outer-jamb,head-foot,d-.22)
    masonry(a,0x563736,s*(jamb+.035),(head+foot)/2,d-.293,.084,head-foot,.296)
  }
  masonry(a,0x653e37,axis,foot+.15,d-.354,width+.14,.30,.25)
  if(near) pier(a,d,head,foot,weather)
  // Short metal vent above the coping, with a rolled weather hood.
  const x=near?-.12:-.69
  disc(a,0x645655,x,.9,d-.89,.179,.091,8)
  disc(a,0x8e8279,x,.991,d-.89,.088,.31,8)
  disc(a,0xcac3b8,x,1.301,d-.89,.132,.094,8,.052)
}

function passage(g){
  // The bridge is tucked just ahead of the long wall. The opening below
  // its sill spans from the covered walk to the first stair return.
  const a=group(g,'Covered passage',-16.853,0,4.157,pi/2)
  const width=3.41
  masonry(a,0x956e5c,0,-4.333,-.013,width,.918,.414)
  masonry(a,0x82584a,0,-2.535,-.024,width,.115,.431)
  paint(a,0x433635,0,-3.804,.116,width,.141,.227)
  paint(a,0x392c2c,0,-4.861,-.012,width+.055,.153,.5)
  paint(a,0x513b34,0,-4.791,.224,width+.04,.049,.068)
  windows(a,0,-3.19,3.219,1.102,4,1,seeded(2813))
  for(const s of [-1,1]){
    masonry(a,0x74483d,s*1.69,-3.185,-.009,.096,1.21,.367)
    masonry(a,0x643c34,s*1.881,-4.47,.023,.405,10.396,.691)
  }
  paint(a,stone(0xb0a59c),-1.811,.85,.038,.272,.248,.736)
  // A warm, sheltered rear wall and the dark service doors are recessed
  // behind the lower beam. Pipework turns into the right-hand jamb.
  paint(a,stone(0xe1ae77),0,-7.286,-.185,width,4.758,.139)
  paint(a,0x514339,-1.02,-7.67,-.065,1.254,3.985,.1)
  for(const x of [-1.315,-.723]){
    paint(a,0x363535,x,-7.68,-.008,.539,3.84,.063)
    paint(a,0x72624e,x,-6.155,.033,.524,.789,.038)
  }
  paint(a,0x302d2a,.275,-5.426,-.024,.445,1.026,.169)
  for(const y of [-5.711,-5.824]){
    rod(a,0x64503e,.995,y+.211,-.041,1.309,y,-.041,.032,.032,6)
    rod(a,0x64503e,1.309,y,-.041,1.748,y,-.041,.032,.032,6)
  }
}

export function bridge(g,random){
  const weather=seeded(88255)
  core(g,random,weather,.888,3.254,4.09,true)
  core(g,random,weather,-10.064,4.094,3.336,false)
  core(g,random,weather,-20.071,4.482,3.467,false)
  // A lower, straight return continues behind the last projecting bay.
  masonry(g,0x64403a,-15.907,-4.344,-25.21,2.58,10.64,6.216)
  paint(g,stone(0x918680),-15.883,1.067,-25.21,2.674,.194,6.28)
  passage(g)
}
