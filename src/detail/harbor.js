import * as T from 'three'
import { box, group } from '../kit.js'
import { pi, seeded } from '../common/forms.js'

const width=.809, height=.606, W=1024, H=768
const {abs,cos,floor,max,min,sin}=Math

function texture(name,bytes,w,h,wrap) {
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),w,h)
  map.name=name
  map.wrapS=map.wrapT=wrap
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=8
  map.needsUpdate=true
  return map
}

// Work from the top left, with the rows stored bottom first for Three.
function paint() {
  const rand=seeded(306), jitter=span=>(rand()*2-1)*span
  const data=new Uint8ClampedArray(W*H*4).fill(255)
  const grain=Float32Array.from({length:4096},()=>rand())
  const pixel=(x,y)=>4*((H-1-y)*W+x)
  function mix(k,c,a,light=0) {
    data[k]+=a*((c>>16)+light-data[k])
    data[k+1]+=a*(((c>>8)&255)+light-data[k+1])
    data[k+2]+=a*((c&255)+light-data[k+2])
  }

  // A slightly bowed flat brush. Keep the relative loading and length of
  // each bristle through a stroke, even when the handle changes direction.
  function pull(x,y,dx,dy,size,color,alpha) {
    const steep=abs(dy)>abs(dx)
    if(steep) [x,y,dx,dy]=[y,x,dy,dx]
    const sign=dx<0?-1:1, length=max(1,abs(dx))
    const bend=jitter(min(size*.37,length*.09)), seed=floor(rand()*4096)
    const taper=jitter(.29), lean=jitter(.10)
    for(let i=0;i<length;i++) {
      const u=floor(x)+i*sign
      if(u<0||u>=(steep?H:W))continue
      const t=(i+.5)/length, end=2*t-1
      const center=y+t*dy+bend*(1-end*end)
      const radius=.5*size*(1+end*taper-.26*end*end)+.42
      for(let v=max(0,Math.ceil(center-radius));v<min(steep?W:H,center+radius);v++) {
        const d=(v-center)/radius, hair=grain[(seed+floor(d*size*.55))&4095]
        const tip=max(0,min(1,(1-abs(end+lean*d)-hair*.16)*6))
        const k=steep?pixel(v,u):pixel(u,v)
        mix(k,color,alpha*tip*(.61+hair*.39)*(1-d*d*.7),hair*15-7)
      }
    }
  }
  function wash(x,y,rx,ry,color,alpha) {
    for(let j=max(0,floor(y-ry));j<min(H,y+ry);j++){
      const s=1-((j-y)/ry)**2
      for(let i=max(0,floor(x-rx));i<min(W,x+rx);i++){
        const d=s-((i-x)/rx)**2
        if(d>0)mix(pixel(i,j),color,d*d*alpha)
      }
    }
  }

  // Warm cloud breaks over slate and lilac mist. The left cluster of
  // masts and smoke merges into a much deeper patch of reflected blue.
  for(let y=0;y<H;y++) {
    const sea=min(1,max(0,(y-215)/255))
    for(let x=0;x<W;x++){
      const k=pixel(x,y)
      mix(k,0xb7a799,1)
      mix(k,0x8396a4,sea)
    }
  }
  wash(780,92,394,215,0xf5d8b4,.79)
  wash(977,244,309,322,0xc2bdc3,.78)
  wash(566,227,289,101,0x8c8a9d,.87)
  wash(247,284,315,204,0x42576b,.98)
  wash(205,442,319,319,0x465d70,.76)
  wash(8,299,238,124,0x516775,.83)
  wash(262,578,483,252,0x798987,.75)
  wash(842,497,397,181,0xc7c2b7,.93)
  wash(637,496,73,177,0xdfa67a,.56)
  wash(770,363,392,83,0x70697e,.91)
  wash(620,697,568,218,0xaca299,.49)
  wash(498,615,203,160,0x495a70,.77)

  // Pick up some of the wet ground in each new stroke. Large passes first,
  // then short scumbled marks with a different direction across the water.
  function scumble(count,length,size) {
    for(let i=0;i<count;i++){
      const x=floor(W*rand()), y=floor(H*rand()), k=pixel(x,y)
      const warm=jitter(11), value=jitter(22)
      const r=min(255,max(0,data[k]+warm+value)),g=min(255,max(0,data[k+1]+value))
      const pigment=(r<<16)|(g<<8)|min(255,max(0,data[k+2]-warm+value))
      const smoke=x<451&&y>80&&y<400
      const dx=length*(.25+rand()), dy=dx*(smoke?jitter(.82)-.3:y>388?jitter(.16):jitter(.21)-.12)
      pull(x-dx*.5,y-dy*.5,dx,dy,size*(.35+rand()),pigment,.45)
    }
  }
  scumble(3400,68,29)

  // Quays on either side of a narrow opening, ships' sides, derricks
  // and spars breaking through the pale strips of fog between hulls.
  for(let i=0;i<790;i++){
    const x=rand()*W, edge=x<460?347-26*x/460:307+114*(x-460)/564
    const y=edge+jitter(15)-rand()*(x<420?77:36)
    const color=x<440?(i%3?0x405970:0x657a86):(i%3?0x726d80:0x988889)
    pull(x-40,y,33+rand()*90,jitter(9)+(x>460?6:0),6+rand()*24,color,.37)
  }
  for(let i=0;i<460;i++){
    const t=rand(), x=295+224*t+jitter(32+80*t), y=124-123*t+jitter(33+42*t)
    pull(x-30,y,30+rand()*100,-jitter(12)-16,8+24*rand(),i%4?0x787985:0xb2a293,.26)
  }
  for(let i=0;i<230;i++){
    const x=rand()*384,y=260+jitter(80)
    pull(x,y,jitter(12),jitter(51),3+rand()*9,i%4?0x3a5266:0xa59987,.48)
  }
  for(let i=0;i<196;i++){
    const x=585+jitter(455),y=125+jitter(74)-(x-520)*.105
    pull(x,y,25+rand()*164,-3+jitter(17),3+rand()*13,i%3?0xe8b888:0x827e8a,.28)
  }
  wash(729,270,411,127,0xc3afab,.54)
  wash(176,232,341,193,0x8c909a,.39)
  wash(102,60,366,134,0x8e8b87,.55)
  wash(620,225,244,86,0x838698,.58)
  scumble(9200,29,11)

  function spar(x,y,dx,dy,size,alpha=.5) {
    pull(x,y,dx,dy,size*2.5,0x53637a,alpha*.4)
    pull(x,y,dx,dy,size,0x32495e,alpha)
  }
  for(const [x,y,w] of [[12,171,6],[67,205,4],[100,134,6],[147,151,4],
    [204,181,8],[243,129,6],[289,146,13],[324,104,11],[355,184,5],
    [392,208,5],[448,243,3],[688,213,5],[758,251,4],[809,289,6],[882,257,3],[932,305,5]]) {
    const base=x<440?340:233+.18*x
    spar(x,base,jitter(6),y-base,w,x<440?.83:.42)
    if(w<=6) {
      spar(x-15,y+27,23+x%47,jitter(7),w*.73,x<440?.56:.27)
      spar(x,y+15,11+x%58,base-y-14,w*.49,x%3?.28:.12)
      spar(x,y+26,-18-x%47,base-y-30,w*.61,x%4?.38:.11)
    }
    pull(x-w*.54,y+17,1,(base-y)*.57,w*.4,0xe5bd92,.44)
  }
  for(const [x,y,dx,dy,s] of [[76,254,46,-81,4],[135,275,80,-62,6],
    [237,250,101,-92,6],[359,287,49,-84,4],[697,314,65,-51,4],[809,325,55,-34,4],
    [10,302,135,14,18],[103,316,152,7,22],[179,334,229,-21,25],[316,303,143,-6,16],
    [652,347,164,27,17],[779,379,180,15,19],[830,402,151,5,9]]) {
    spar(x,y,dx,dy,s,x<500?.88:.55)
  }
  for(let i=0;i<100;i++) {
    const x=rand()*420, y=303+jitter(29)
    pull(x,y,rand()*42+8,jitter(4),2+rand()*11,i%6?0x2d4258:0xe8b987,.5)
  }
  wash(152,167,268,127,0x7f8796,.49)
  wash(830,303,336,119,0xbcb1b3,.58)
  wash(434,280,113,87,0x8b8997,.57)
  for(let i=0;i<88;i++){
    const x=569+rand()*371, y=293+(x-533)*.21+jitter(17)
    pull(x-24,y,59+rand()*33,jitter(13),8+rand()*14,i%3?0x6d7187:0xa18988,.36)
  }

  // Broken vertical reflections of the docks behind the horizontal chop.
  for(let i=0;i<390;i++){
    const x=rand()*421, y=333+131*rand(), dy=18+rand()*60
    pull(x,y,jitter(10),dy,3+rand()*13,i%6?0x415871:0xb4aa9a,.27)
  }
  for(let i=0;i<2100;i++){
    const t=rand(), x=rand()*W, y=350+422*t, dx=(8+rand()*49)*(.43+t)
    if(x>565&&y<407)continue
    const c=i%3===0?0x394c67:i%3===1?0xc9c2ae:0x657886
    pull(x-dx/2,y,dx,jitter(5)+dx*.037,2+rand()*(4+7*t),c,.14+rand()*.23)
  }
  // A band of larger, linked dark accents in the foreground.
  for(let i=0;i<84;i++){
    const x=rand()*W,y=660+jitter(76)+37*sin(x*.013)
    const dx=23+rand()*52,dy=jitter(8)
    pull(x,y,dx,dy,5+rand()*10,i%5?0x374960:0xe8c89f,.58+rand()*.37)
    pull(x+dx*.71,y+dy,dx*.42,jitter(8),5,0x394f64,.67)
    pull(x+6,y-5,dx*.42,dy*.6,3,0xe7caa8,.5)
  }
  for(let i=0;i<39;i++)pull(jitter(62),717+jitter(16),182+jitter(87),jitter(18)-10,
    7+rand()*19,i%5?0x475768:0xc8ad8c,.42)

  // Small coral disk above its interrupted column of reflected light.
  wash(631,233,53,48,0xf4ab81,.42)
  for(let i=0;i<34;i++){
    const d=i-16.5, r=Math.sqrt(305-d*d)
    pull(629-r+jitter(1.3),234+d,r*2+4,jitter(3),5,i%4?0xf48960:0xefaa79,.79)
  }
  for(let i=0;i<79;i++){
    const t=rand(),x=638+jitter(11+t*28),y=405+t*211
    const w=(1-t)*18+10+rand()*38
    pull(x-w*.5,y,w,jitter(6)-2,3+rand()*10,i%3?0xe89b64:0xffce86,(1-t*.58)*.69)
  }
  for(const [x,y,w] of [[621,408,33],[626,437,30],[606,460,58],[619,477,46],
    [624,508,36],[600,537,34],[630,551,51],[644,578,20],[662,652,22]]) {
    pull(x,y,w,jitter(4),4+rand()*4,0xffc683,.83)
  }
  scumble(11500,16,5)

  // Three skiffs crossing the light. The nearest presents a foreshortened
  // stern, the two behind it turn increasingly broadside in the haze.
  function boat(x,y,w,h,opacity,broadside) {
    const scale=w/98
    for(let i=0;i<90;i++){
      const t=rand(),dx=w*(.1+rand()*.7)
      pull(x+jitter(w*(.28+t*.31))-dx*.5,y+h*(.55+3*t),dx,jitter(7),
        2+rand()*10*scale,i%6?0x283e57:0x9a9390,opacity*(1-t)*.76)
    }
    function mark(a,b,c,d,r,col=0x192f44,ink=1) {
      pull(x+a*scale,y+b*h,c*scale,d*h,r*scale,col,opacity*ink)
    }
    if(broadside){
      for(let i=0;i<9;i++)mark(-63+i*2.9,i*.1,124-i*4.8,.21+jitter(.23),8,0x293e53)
      mark(-56,-.12,26,.80,7)
      mark(49,.04,-12,.88,8)
      mark(17,-.78,-4,1,14)
      mark(14,-.86,-2,.26,10)
      mark(11,-.42,31,.38,5)
      mark(-45,-.09,60,.12,5,0x6e7475)
      mark(-12,1.4,42,-.1,5,0x2d4a62)
      return
    }
    for(let i=0;i<16;i++){
      const t=i/16, u=56-15*t
      mark(-u,t,u*2,jitter(.14),9,i%4?0x1e3446:0x303648,.9)
    }
    mark(-54,-.19,14,.88,7)
    mark(52,-.13,-12,1,7)
    mark(-47,.08,83,-.08,5,0x605963,.74)
    mark(-19,-.97,-2,.39,10)
    mark(-21,-.71,-1,.93,15)
    mark(-21,-.58,-20,.49,6)
    mark(-19,-.47,16,.29,5)
    mark(-31,-.29,-60,.97,3)
    mark(-85,.58,-21,.19,6)
    mark(6,-.49,-2,.22,9)
    mark(5,-.34,4,.55,13)
    mark(16,.06,26,-.08,3,0xe7b186,.61)
    mark(-22,.86,-1,.94,10,0x26394b,.69)
    mark(-31,1.21,75,-.03,5,0x567083)
    mark(45,1.06,31,-.06,4,0xddad7e,.69)
  }
  boat(167,428,53,16,.47,true)
  boat(299,470,77,20,.68,true)
  boat(500,543,98,33,1,false)
  for(let k=0;k<data.length;k+=4){
    const tooth=jitter(5)+jitter(3)
    data[k]+=tooth
    data[k+1]+=tooth
    data[k+2]+=tooth
  }
  const map=texture('Harbour · morning mist',data,W,H,T.MirroredRepeatWrapping)
  map.colorSpace=T.SRGBColorSpace
  return map
}

// The tooth of the primed cloth catches light much more finely than the
// printed strokes. Warp and weft pass alternately above one another.
function weave() {
  const n=128, normal=new Uint8ClampedArray(n*n*4).fill(255), rand=seeded(393)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=pi*i/8, v=pi*j/8, over=.5+.44*cos(u)*cos(v)
    const x=.26*over*sin(2*u)+.045*(rand()-.5)
    const y=.25*(1-over)*sin(2*v)+.045*(rand()-.5)
    const k=4*(j*n+i)
    normal[k]=127.5*(1+x)
    normal[k+1]=127.5*(1+y)
    normal[k+2]=127.5*(1+Math.sqrt(1-x*x-y*y))
  }
  const map=texture('Harbour · canvas tooth',normal,n,n,T.RepeatWrapping)
  map.repeat.set(width/.014,height/.014)
  return map
}

let canvas
export function harbor(p,x,y,z) {
  const g=group(p,'Blue-gray harbour print',x,y,z,pi)
  if(!canvas){
    canvas=new T.MeshStandardMaterial({name:'Harbour · printed linen',map:paint(),color:0xbabbc1,
      normalMap:weave(),roughness:.84})
    canvas.userData.bakeColor=0x6d6c71 // Linear-light mean of the print, encoded as sRGB
  }
  // Keep the old face and back planes. Fold the edge colours over the
  // stretcher with a mirrored bleed, without a second coplanar surface.
  const panel=box(g,canvas,0,0,.0004,width,height,.0218,.0016,2)
  panel.geometry=panel.geometry.clone()
  const {position,uv}=panel.geometry.attributes
  for(let i=0;i<position.count;i++){
    const fold=.0109-position.getZ(i)
    uv.setXY(i,.5+position.getX(i)/width*(1+2*fold/width),
      .5+position.getY(i)/height*(1+2*fold/height))
  }
  for(const dx of [-.24,.24])box(g,'rubber',dx,.187,-.012,.022,.03,.004)
  return g
}
