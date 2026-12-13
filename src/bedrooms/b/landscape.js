import * as T from 'three'
import { box, group, mat, mesh } from '../../kit.js'
import { seeded } from '../../common/forms.js'

const width=1024, height=752
const { abs, floor, min, max, round, sqrt }=Math
const clamp=x=>min(1,max(0,x))
const mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>t*t*(3-2*t)

// The print is painted top down. The shore recedes to the bridge at left,
// so its reflection and the lip of the weir have different vanishing lines.
function river() {
  const random=seeded(206027)
  const field=Float32Array.from({length:65536},()=>2*random()-1)
  function noise(x,y) {
    const i=floor(x), j=floor(y), u=smooth(x-i), v=smooth(y-j)
    const l=i&255, r=(i+1)&255, a=(j&255)*256, b=((j+1)&255)*256
    return mix(mix(field[a+l],field[a+r],u),mix(field[b+l],field[b+r],u),v)
  }
  const paint=new Uint8ClampedArray(width*height*4).fill(255)
  function dab(x,y,c,a=1,light=0) {
    const k=(y*width+x)*4
    paint[k]=mix(paint[k],(c>>16)+light,a)
    paint[k+1]=mix(paint[k+1],(c>>8&255)+light,a)
    paint[k+2]=mix(paint[k+2],(c&255)+light,a)
  }
  const shore=x=>419+.022*x
  // Long diagonal break in the cloud cover. Turbulence on several scales
  // frays the outline and picks up the low pink light along the undersides.
  for(let y=0;y<444;y+=2)for(let x=0;x<width;x+=2){
    const u=x/width, v=y/height
    const swirl=noise(x/127,y/74)
    const roll=noise((x+y*.6)/59,y/35)+.51*noise(x/27,(y+x*.1)/16)
    const fleck=noise(x/11,y/7)+.57*noise(x/5,y/3)+.32*noise(x/2,y/2)
    const w=v+.053*swirl+.023*roll+.006*fleck
    const diagonal=w+.45*u-.474
    const gap=max(1-((u-.522)/.241)**2-(diagonal/.131)**2,
      1-((u-.805)/.171)**2-(diagonal/.058)**2,
      .51-((u-.145)/.112)**2-((w-.103)/.058)**2,
      .68-((u-.024)/.067)**2-((w-.238)/.09)**2)
    const cloud=clamp(.85-1.31*gap+.48*swirl+.42*roll+.14*fleck)
    const dusk=clamp(v*2.2+.26*u), west=clamp(1.25-1.6*u)
    const detail=14*swirl+8*roll+2*fleck
    dab(x,y,0x637ca7,1,detail+16*dusk-9*u)
    dab(x,y,0xdfdbe5,cloud,detail-40*dusk-22*u)
    const light=clamp(.24+1.23*roll+.85*swirl+.4*fleck)
    dab(x,y,0xfcdbd4,.38*light*cloud,detail)
    const bank=clamp((v-.26-.29*u+.02*roll+.036*swirl+.004*fleck)*21)
    dab(x,y,0x677ca5,bank*west,detail)
    const band=abs(v-.268-.29*u+.022*swirl+.013*roll+.004*fleck)
    dab(x,y,0xffb0b8,clamp(1-band*31)*west*.89,detail)
    dab(x,y,0xffc6c6,clamp(1-abs(w-.29)*26)*clamp((u-.61)*5)*.43,detail)
    const rim=v-.475+.028*roll+.01*fleck
    dab(x,y,0xffacb8,west*clamp(1-abs(rim)*14)*.88,detail)
    const hills=.504-.211*u+.023*noise(x/100,7)+.007*noise(x/30,7)
    dab(x,y,0x5d617a,clamp(17*(v-hills)+.19*roll)*.83,detail*.55)
  }
  // The sky is soft enough to interpolate between alternate samples.
  for(let y=0;y<444;y+=2){
    const start=y*width*4, end=start+width*4
    for(let i=start+4;i<end-4;i+=8)
      for(let k=i;k<i+3;k++)paint[k]=(paint[k-4]+paint[k+4])*.5
    paint.copyWithin(end-4,end-8,end-4)
    if(y)for(let i=start;i<end;i++)paint[i-width*4]=(paint[i]+paint[i-width*8])*.5
  }

  // Fine flecks of foliage over a continuous bank, with a little light
  // catching the tops of individual crowns above and between the roofs.
  function oval(x,y,rx,ry,c,a=1,light=0) {
    for(let j=max(0,round(y-ry));j<=round(y+ry);j++){
      const d=rx*sqrt(max(0,1-((j-y)/ry)**2))
      for(let i=max(0,round(x-d));i<=min(width-1,round(x+d));i++) dab(i,j,c,a,light)
    }
  }
  function rect(x,y,w,h,c,a=1) {
    for(let j=round(y);j<round(y+h);j++)
      for(let i=max(0,round(x));i<min(width,round(x+w));i++) dab(i,j,c,a)
  }
  function slope(x,y,w,h,rise,c) {
    for(let i=0;i<w;i++) rect(x+i,y+rise*i/w,1,h,c)
  }
  for(let x=100;x<width;x++){
    const top=390-101*clamp((x-100)/659)+19*noise(x/77,1)+7*noise(x/19,3)
    const shade=407-57*clamp((x-100)/650)+10*noise(x/57,8)
    for(let y=round(top);y<shore(x);y++){
      const light=10*noise(x/21,y/15)+7*noise(x/7,y/4)+5*noise(x/3,y/2)
      dab(x,y,0x574f65,1,light-16*clamp((y-shade)/22)+16*(1-x/width))
    }
    if(random()<.36){
      const h=5+9*random(), level=top+h*.28
      const tint=11*random()-5+14*(1-x/width)
      oval(x,level,h*1.25,h,0x554f65,.9,tint)
      for(let k=0;k<52;k++){
        const a=random()*Math.PI, r=h*(.47+.62*random())
        oval(x+1.25*r*Math.cos(a),level-r*Math.sin(a),1+random()*3,1+random()*3,
          0x76647a,.55,tint+21*random()-15)
      }
    }
  }

  // Masonry viaduct and its parapet. The end piers disappear into trees.
  rect(0,386,112,36,0x51475d)
  for(const [x,w] of [[-14,51],[37,41],[78,33]]) {
    for(let i=0;i<w;i++){
      const d=abs(2*i/w-1)
      rect(x+i,385,1,11+16*(1-sqrt(max(0,1-d*d))),0xb7a2ae)
    }
    rect(x+w-2,392,4,30,0xc6b3bd)
    rect(x+w-5,398,9,3,0xeccee0)
    rect(x+w-5,417,10,5,0x9b8a9e)
  }
  rect(0,382,116,4,0x73677f)
  rect(0,386,115,2,0xebcad3)
  for(let i=2;i<112;i+=6) rect(i,378,1,5,0x857387)
  rect(0,378,114,1,0xcbb5c0)

  // Staggered boathouses, with slate roofs, porch rails, timber framing
  // and reflected pinpoints of light in the recessed doors and windows.
  function gable(x,y,w,h,wall,trim) {
    for(let i=-w;i<=w;i++){
      const rise=h*(1-abs(i)/w)
      rect(x+i,y-rise,1,rise+1,wall)
      rect(x+i,y-rise-2,1,3,trim)
    }
    rect(x-2,y-h*.61,5,h*.43,0x665465)
  }
  function windows(x,y,n,spacing,w,h) {
    for(let j=0;j<n;j++){
      const u=x+j*spacing
      rect(u-1,y-1,w+2,h+2,0xe1d2ca)
      rect(u,y,w,h,random()>.74 ? 0xffca8e : 0x535168)
      rect(u,y+2,w,2,0x99a5af,.61)
      rect(u+w/2,y,1,h,0xcab8b4)
      rect(u-2,y+h,w+4,1,0xf2dec7)
    }
  }
  function house(x,w,h,wall,roof,n) {
    const base=round(shore(x+w/2)), y=base-h, over=round(h*.32)
    rect(x,y,w,h,wall)
    const side=round(w*.19)
    for(let i=0;i<side;i++)rect(x+w-side+i,y-.2*i,1,h,0x504b5c,.52)
    for(let j=2;j<h;j+=3)rect(x,y+j,w-side,1,0x6f5667,.14)
    for(let j=0;j<side;j+=3)rect(x+w-side+j,y,1,h-1,0x45354c,.22)
    rect(x,y,w,5,0x705e6c,.46)
    rect(x+w*.66,y-over-5,5,13,0x9b7b80)
    for(let i=0;i<over;i++){
      const cut=(over-i)*.43
      rect(x+cut-3,y-over+i,w+6-2*cut,1,roof)
      if(i%4===2)rect(x+cut-3,y-over+i,w+6-2*cut,1,0x4b465e,.28)
    }
    rect(x+over*.43-2,y-over,w-over*.86+3,1,0xd6c8ce)
    rect(x-4,y,w+8,2,0xf1dfd5)
    gable(round(x+w*.36),y,round(h*.28),round(over*1.27),wall,0xe8d6ce)
    windows(x+4,y+6,n,w*.74/n,max(3,round(w*.33/n)),round(h*.23))
    rect(x-3,y+h*.46,w+5,3,0x797181)
    rect(x-4,y+h*.46,w+6,1,0xf4dfcf)
    rect(x-1,base-3,w+3,3,0x504959)
    if(w<100){
      const count=round(w/17)
      for(let i=0;i<count;i++){
        const u=x+3+i*(w-side)/count
        rect(u,base-h*.4,round(w*.35/count),h*.37,0x5c4859,.73)
        rect(u,base-h*.4,1,h*.37,0xeac9b5)
      }
    }
    return base
  }
  house(116,34,22,0x948896,0x7c8299,3)
  house(238,36,26,0xc5a5a3,0x796b80,3)
  house(270,38,34,0xe3cfbe,0x8c94a5,3)
  rect(287,380,8,31,0xe9dfd5)
  gable(291,381,7,9,0xd1b6aa,0x817886)
  house(383,79,43,0x938693,0x83849a,6)
  house(350,62,34,0xe3c8b9,0x82869a,5)
  rect(349,399,65,5,0x4e495d)
  slope(347,397,68,2,-1,0xe6d4ce)
  for(let x=351;x<407;x+=9)rect(x,399,1,24,0xf0d6c5)
  house(489,82,38,0xe4bfaa,0xb2a1ac,5)
  house(460,45,26,0xcfad9b,0xad8590,3)
  const landing=house(575,164,48,0xe4b3a6,0x8d92a0,8)
  gable(629,landing-47,23,21,0xb45e66,0xf1dad0)
  for(let i=0;i<4;i++){
    const x=594+i*39
    oval(x,landing-9,9,9,0x453949)
    rect(x-9,landing-9,19,9,0x453949)
    rect(x-8,landing-7,16,6,0x81727b,.5)
    rect(x-14,landing-21,2,20,0xffdfb9)
    oval(x-14,landing-18,2,2,0xffdfae)
  }
  const pier=house(811,142,60,0xadb4bf,0x767e91,7)
  for(let x=838;x<942;x+=36) gable(x,pier-55,12,17,0xaca9b2,0xe2d7d3)
  rect(784,pier-21,141,20,0x565369)
  windows(793,pier-17,10,13,7,12)
  rect(777,pier-23,155,4,0xe6d1c7)
  for(let x=782;x<929;x+=16)rect(x,pier-21,2,19,0xead6c5)
  for(const [x,w] of [[105,50],[225,99],[341,134],[458,291],[768,222]]){
    const y=round(shore(x))
    slope(x,y-1,w,4,w*.022,0x42394d)
    slope(x,y-2,w,1,w*.022,0xefceba)
    for(let j=0;j<w;j+=7+floor(random()*24)){
      rect(x+j,y-5,2,6,0x5a4a58)
      if(random()<.52) oval(x+j,y-5,2,1,0xffdaad)
    }
  }

  // Stands of trees separate the landing stages and soften the eaves.
  for(const [x,h] of [[169,30],[197,25],[310,21],[325,38],[452,23],[555,30],[750,48],[766,36],[960,57],[989,42]]){
    const y=shore(x)
    rect(x-1,y-h,2,h,0x342e45)
    for(let i=0;i<120;i++){
      const level=random(), u=x+(random()-.5)*h*(.25+.5*level)
      const size=1+random()*h*.11
      oval(u,y-h*(1.14-.98*level),size,size*1.23,0x494456,.82,24*random()-level*19)
    }
  }

  // Calm upper river. Displace the inverted skyline in both axes, then
  // darken the stretched reflections where the water rolls over the lip.
  for(let x=0;x<width;x++){
    const edge=round(shore(x)), lip=513+.046*x
    const spray=18*clamp(1-abs(x-189)/54)-8*noise(x/55,8)
    for(let y=edge;y<height;y++){
      const d=y-edge, fall=y-lip
      const small=noise(x/6,y), ripples=noise(x/19,y*.55)+.5*small
      const swell=noise(x/45,y/6)
      if(fall<0){
        const u=min(width-1,max(0,round(x+(.6+d*.084)*ripples)))
        const v=round(edge-1-d*(.91+.21*small+.08*swell))
        const s=(v*width+u)*4, k=(y*width+x)*4
        const light=6*ripples+5*swell
        const blend=.81-.0036*d
        paint[k]=mix(134,paint[s],blend)+light
        paint[k+1]=mix(132,paint[s+1],blend)+light
        paint[k+2]=mix(157,paint[s+2],blend)+light
        dab(x,y,0xf7c2c5,.53*clamp(1-abs(x-223)/241)*clamp(d/84))
        dab(x,y,0xd1c9da,clamp(1+fall/5)*.56)
        continue
      }
      const chop=noise(x/13,y/7)+.56*noise(x/4,y/3)
      const plume=fall-103+spray-6*chop-3*swell
      const stream=noise(x/3,fall/52)+.6*noise(x/1.5,fall/17)
      const froth=clamp((plume+45)/50)*clamp(1-(plume-12)/104)
      const foam=clamp(froth+.105*chop+.078*swell+.067*ripples)
      const tint=clamp((plume+10)/86)
      dab(x,y,0x40546e,1,7*stream+8*clamp(fall/43)-7*clamp(fall/6))
      dab(x,y,0x667ba1,tint,14*ripples+21*swell+14*chop)
      dab(x,y,0xe8dfe4,foam,8*chop+6*swell)
      dab(x,y,0xe8e5ef,tint*clamp(1.4*ripples+.5*chop-1.16),14*swell)
    }
  }

  // A little pigment bleed on fine structures, then the grain of the print.
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
    const k=4*(y*width+x), grain=(random()+random()-1)*12
    for(let i=k;i<k+3;i++)
      paint[i]=.64*paint[i]+.09*(paint[i-4]+paint[i+4]+paint[i-4*width]+paint[i+4*width])+grain
  }
  const map=new T.DataTexture(new Uint8Array(paint.buffer),width,height)
  map.name='Boathouses and a weir at dusk'
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=8
  map.needsUpdate=true
  return map
}

// Section in millimetres: inset from the perimeter, depth off the wall,
// optional linear stain multiplier. Grain follows each rail round its beads.
const walnut=[
  [1,1.5],[0,2.5],[0,20],[.6,21],[1.1,21.3],[1.1,23.7],[.4,24.6],
  [.4,26],[1.4,27.8],[3.1,29],[5,29.5],[7,29],[8.6,27.7],[9.3,26.2],
  [9.4,25,.65],[10.5,24.3,.62],[12,24.4],[17,25.8,1.14],
  [23,26.8,1.23],[25,26.7],[26.8,26.1],[28,24.5,.82],[28.4,23.1,.6],
  [29.8,23.1,.78],[30.5,24.3,1.25],[31.7,24.9,1.5],[33,24.4,1.28],
  [33.8,23.4],[34,22.1],[34,19],[28,19],[28,1.5],[1,1.5]
]
const board=[
  [28,17],[98,17],[100.3,14.7,.88],[104,14.7,1.06],[106,12.7,1.15]
]

function rails(section,wood) {
  const positions=[], tex=[], tint=[], indices=[]
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]) {
    let arc=0
    for(let i=0;i<section.length;i++) {
      const [inset,z,shade=1]=section[i]
      const end=(dx?520:415)-inset, edge=(dx?415:520)-inset
      if(i) arc+=Math.hypot(inset-section[i-1][0],z-section[i-1][1])
      for(const u of [-end,-end+.8,end-.8,end]) {
        const joint=wood && abs(u)===end && z>20
        const n=positions.length/3, level=shade*(joint ? .48 : 1)
        positions.push((dx*u+dy*edge)*.001,(dy*u-dx*edge)*.001,((joint ? .23 : 0)-z)*.001)
        tex.push(arc*.001+dx*.23+dy*.41,u*.001)
        tint.push(level,level,level)
        if(i && u!==-end)indices.push(n-5,n-1,n-4,n-4,n-1,n)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

let print
export function landscape(p) {
  const g=group(p,'Framed river landscape above bed',3.66,1.815,2.66)
  const frame=mesh(g,mat('walnut',{color:0x573331,roughness:.33,vertexColors:true}),rails(walnut,true))
  frame.name='Mitred walnut with double bead'
  frame.userData.planarBake=true
  box(g,mat('cardboard',{color:0x715747}),0,0,-.00625,.984,.774,.0125).name='Backing board'
  mesh(g,mat('paper',{color:0xeee7d6,roughness:.36,vertexColors:true}),rails(board,false)).name='Bevel cut ivory mat'
  print??=mat(0xffffff,{name:'River at dusk',map:river(),roughness:.26,userData:{bakeColor:0xa39ead}})
  // With the room's reflected Z, +X runs to the right and the first row of
  // the DataTexture is at the top of the print when the plane faces -Z.
  const art=mesh(g,print,new T.PlaneGeometry(.828,.618),0,0,-.0127)
  art.rotation.x=Math.PI
  art.name='Boathouses over the falls'
  const pane=mesh(g,mat('glass',{opacity:.095,roughness:.09}),new T.PlaneGeometry(.972,.762),0,0,-.019)
  pane.rotation.x=Math.PI
  pane.name='Clear picture glass'
  return g
}
