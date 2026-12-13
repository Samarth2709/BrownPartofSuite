import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {disc, extrude, seeded, sheet, tau, turn} from '../common/forms.js'

const {sin, cos, exp, PI} = Math
const mm=.001, sides=40
const alloy=mat('aluminum',{roughness:.26,metalness:.76})
const rolled=mat('aluminum',{roughness:.195,metalness:.86})

// Flat artwork in millimetres, with the origin at the foot of the can.
// The wrap closes on the unprinted side between the two panels.
let lacquer
function citrusPrint() {
  if(lacquer)return lacquer
  const w=576, h=504, scale=3, rand=seeded(1647)
  const paper=0xf4f4ef, mint=0x5aafa7, ink=0x163f43, grey=0x677774
  const art=new Uint32Array(w*h).fill(paper)
  art.fill(mint,109*scale*w)
  function rect(x,y,a,b,c) {
    const l=Math.round(x*scale),r=Math.round((x+a)*scale)
    for(let j=Math.round(y*scale);j<Math.round((y+b)*scale);j++)art.fill(c,j*w+l,j*w+r)
  }
  function oval(x,y,a,b,c,tilt=0) {
    for(let i=Math.ceil((x-a)*scale);i<=(x+a)*scale;i++){
      const dx=i/scale-x,dy=b*Math.sqrt(Math.max(0,1-(dx/a)**2))
      const mid=y+dx*tilt
      for(let j=Math.ceil((mid-dy)*scale);j<=(mid+dy)*scale;j++)art[i+j*w]=c
    }
  }
  function stroke(c,r,...points) {
    for(let i=2;i<points.length;i+=2) {
      const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y
      const n=Math.ceil(Math.hypot(dx,dy)*scale)
      for(let k=0;k<=n;k++)oval(x+dx*k/n,y+dy*k/n,r,r,c)
    }
  }
  // Hand-drawn geometric type. Only the drink and flavour are identified.
  const glyph={
    F:[0,0,0,8,6,8,0,8,0,4.3,4,4.3], I:[3,0,3,8], Z:[0,8,6,8,0,0,6,0],
    C:[6,7,5,8,1,8,0,7,0,1,1,0,5,0,6,1],T:[3,0,3,8,0,8,6,8],
    R:[0,0,0,8,5,8,6,7,6,5,5,4,0,4,2,4,6,0],U:[0,8,0,1,1,0,5,0,6,1,6,8],
    S:[6,7,5,8,1,8,0,7,0,5,1,4,5,4,6,3,6,1,5,0,1,0,0,1]
  }
  function title(word,x,y,size,r) {
    for(let j=0;j<word.length;j++){
      const left=x+size*(9*(j-(word.length-1)/2)-3)
      stroke(ink,r,...glyph[word[j]].map((v,i)=>v*size+(i%2?y:left)))
    }
  }
  const x=134
  for(let j=0;j<60;j++){
    const a=x+(rand()-.5)*90,b=110+rand()*47,r=.4+rand()**2*1.45
    if(Math.abs(a-x)>21){oval(a,b,r,r,0x8ccac1);oval(a,b,r*.65,r*.65,mint)}
  }
  rect(x-20,135,40,13,ink)
  rect(x-18,134,36,.9,0xe28b59)
  for(let k=0;k<2;k++)for(let j=-46;j<=46;j++){
    const t=j/3
    oval(x+t,140+3*k+1.3*sin(t*.56),.81,.81,paper)
  }
  title('FIZZ',x,116,1.19,1.48)
  // A whole lemon, two leaves and a cut wheel overlapping the rind.
  oval(x,70,17,1.1,0xd7dfcb)
  oval(x-8,95,7,3.8,0x426d46,-.76)
  oval(x+8,93,10,4.4,0x6e923e,.38)
  stroke(0x355c37,.58,x-1,87,x+2,94,x+1,100)
  stroke(0xc6c95c,.28,x+2,90,x+14,95)
  oval(x-3,81,14.4,9,0xd99d16,.23)
  oval(x-3,82,13.6,9.3,0xf8c628,.23)
  oval(x-8,85,5.5,1.6,0xffe978,.33)
  for(let j=0;j<34;j++)oval(x-12+rand()*13,76+rand()*6,.27,.36,0xe7aa1d)
  for(const [r,c] of [[8.2,0xe1ac10],[7.4,0xfff4be],[6.5,0xf9d035]])oval(x+10,77,r,r,c)
  for(let j=0;j<8;j++)stroke(0xfff4be,.35,x+10,77,x+10+6.8*sin(tau*j/8),77+6.8*cos(tau*j/8))
  title('CITRUS',x,59,.63,.55)
  rect(x-15,54,30,.65,mint)
  // Short, broken lines of fine print and a striped panel on the reverse.
  function line(cx,y,length,c=grey) {
    for(let t=0;t<length;t+=1.5+rand())rect(cx-length/2+t,y,.5+rand(),.75+rand()*.95,c)
  }
  for(const [y,l] of [[49,28],[44,22],[35,31],[30,26],[18,20]])line(x,y,l)
  for(let j=0;j<7;j++)line(38,99-3*j,34-j%3*4)
  for(let j=0;j<3;j++) {
    const a=tau*j/3,b=a+1.87
    const u=38+8*sin(b),v=64+8*cos(b)
    stroke(grey,1.05,38+8*sin(a),64+8*cos(a),u,v)
    stroke(grey,1,u-4*sin(b),v-4*cos(b),u,v,u-3*cos(b),v+3*sin(b))
  }
  for(let j=0;j<3;j++)line(38,49-3*j,32)
  for(let i=23;i<53;i+=.8+rand()*1.2)rect(i,21,.35+rand()*.75,14,0x444b4a)
  line(38,18,30)
  rect(82,25,26,67,grey)
  rect(83,26,24,65,paper)
  rect(84,85,22,5,grey)
  for(let j=0;j<10;j++){
    line(92,79-5.4*j,15)
    rect(84,77-5.4*j,22,j%4===0?1:.4,grey)
  }
  const data=new Uint8ClampedArray(4*w*h)
  for(let i=0;i<art.length;i++){
    const c=art[i],noise=Math.round((rand()-.5)*4)
    data[4*i]=(c>>16)+noise
    data[4*i+1]=((c>>8)&255)+noise
    data[4*i+2]=(c&255)+noise
    data[4*i+3]=255
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),w,h)
  map.name='Citrus · seafoam and lemon'
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  map.repeat.set(1/(tau*.03),1/.168)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  lacquer=mat(0xffffff,{map,roughness:.32,metalness:.085,userData:{bakeColor:0xc9dcd6}})
  return lacquer
}

function body(g) {
  // A narrow bearing ring and a dished underside, then the drawn wall.
  turn(g,alloy,0,0,0,[[.012,.008],[.021,.004],[.0235,.0006],[.0244,0],
    [.0255,0],[.0264,.00075],[.0267,.0023],[.0272,.0033]],sides)
  const base=new T.CircleGeometry(.012,sides,PI/2).rotateX(PI/2)
  mesh(g,alloy,base,0,.008,0)
  const rows=[[27.2,3.3],[28.3,4.2],[29.65,6.5],[30,8.8],[30,32],[30,56],[30,70],
    [30,80],[30,90],[30,103],[30,127],[30,152],[29.84,155],[29.3,157],
    [27.1,161.4],[26.7,163.1],[26.7,164.8]]
  sheet(g,citrusPrint(),sides,rows.length-1,(u,v,i,j)=>{
    const [radius,y]=rows[j],a=tau*u
    const fade=Math.min(1,j/4,(rows.length-1-j)/4)
    const pinch=exp(21*(cos(a-3.44)-1)-((y-80-12*sin(a-3.44))/13)**2)
    const r=mm*(radius+fade*(.042*sin(5*a+.033*y)+.03*cos(9*a-.012*y)-.46*pinch))
    return [r*sin(a),y*mm,r*cos(a),u*tau*.03,y*mm]
  },1,1,true).name='Drawn wall · citrus enamel'
}

// Plan coordinates use +Z towards the drinking edge. Each press tool
// shares the exact perimeter of its cutout in the flat end plate.
const loop=(n,f)=>Array.from({length:n},(_,i)=>f(tau*i/n))
const plan=points=>points.map(([x,z])=>new T.Vector2(x*mm,-z*mm))
function plate(g,m,edge,holes,y) {
  const shape=new T.Shape(plan(edge))
  for(const hole of holes)shape.holes.push(new T.Path(plan(hole)))
  return mesh(g,m,new T.ShapeGeometry(shape).rotateX(-PI/2),0,y*mm,0)
}
function press(g,edge,center,profile) {
  sheet(g,alloy,edge.length,profile.length-1,(u,v,i,j)=>{
    const [k,y]=profile[j], [x,z]=edge[i%edge.length]
    return [x*k*mm,y*mm,(center+(z-center)*k)*mm]
  },.055,.003,true)
}

function lid(g) {
  // Double seam over the neck, inward curl, countersink and raised centre.
  turn(g,rolled,0,0,0,[[.0267,.1648],[.02712,.16496],[.02746,.16552],[.02748,.1671],
    [.02726,.1677],[.02684,.168],[.02629,.16794],[.02591,.16751],[.02573,.1666],
    [.024,.1621],[.0235,.1614],[.02265,.16135],[.02175,.16255],[.02105,.16285]],sides)
  const edge=loop(sides,a=>[21.05*sin(a),21.05*cos(a)])
  const mouth=loop(24,a=>[11.15*sin(a)*(1+.19*cos(a)),11.8+8.7*cos(a)])
  const seat=loop(20,a=>[10.5*sin(a),-10.65+8.85*cos(a)])
  plate(g,alloy,edge,[mouth,seat],162.85).name='Pierced end plate'
  press(g,mouth,11.8,[[1,162.85],[.963,163.05],[.924,162.95],[.90,162.53],[.896,162.13]])
  press(g,seat,-10.65,[[1,162.85],[.91,162.34],[.81,162.23]])
  plate(g,alloy,seat.map(([x,z])=>[.81*x,-10.65+.81*(z+10.65)]),[],162.23)

  // The scored tongue stays attached at the narrow end and folds inside.
  const flap=mouth.map(([x,z])=>[x*.87,(z-3.1)*.87])
  const tongue=plate(g,mat('steel',{color:0x868985,side:T.DoubleSide}),flap,[],162.22)
  tongue.position.z=.00396
  tongue.rotation.x=1.18
  const shadow=mat(0x1f2422,{roughness:.63,metalness:.27})
  turn(g,shadow,0,0,0,[[.023,.1614],[.028,.152],[.028,.078],[.006,.074]],24)
  mesh(g,shadow,new T.CircleGeometry(.006,24).rotateX(-PI/2),0,.074,0)

  const half=[[0,-18.1],[3.5,-17.85],[6.2,-16.5],[7.4,-14.2],[7.55,-10],
    [7,-5],[7.25,-1],[6.9,3.1],[5.1,5.3],[2.6,6.4],[0,6.55]]
  const tab=new T.Shape(plan(half.concat(half.slice(1,-1).reverse().map(([x,z])=>[-x,z]))))
  tab.holes.push(new T.Path(plan(loop(16,a=>[5.35*sin(a),-11.62+4.18*cos(a)]))))
  tab.holes.push(new T.Path(plan(loop(12,a=>[2.24*sin(a),2.24*cos(a)]))))
  const pull=extrude(g,rolled,tab,0,.16383,0,.00094,.00023,3)
  pull.name='Stay-on pull tab'
  pull.rotation.x=.069
  disc(g,alloy,0,.1628,0,.002,.00156,16)
  disc(g,rolled,0,.16436,0,.00296,.00059,16,.00244)
}

export function can(top) {
  const g=group(top,'Open can',.163,0,.496,.16)
  body(g)
  lid(group(g,'Pressed aluminum end',0,0,0,2.63))
  return g
}
