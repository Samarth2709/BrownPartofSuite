import * as T from 'three'
import { group, mat, mesh } from '../../kit.js'
import { seeded, sheet } from '../../common/forms.js'

// The die, ink and lettering share a drawing in mm, seen from the aisle.
const W=304.8, H=152.4, face=2.55
let enamel

function finish() {
  const w=768, h=w/2, scale=w/W, pixels=new Uint8ClampedArray(w*h*4)
  const random=seeded(32562), {sin,cos,hypot}=Math
  const clamp=v=>Math.min(1,Math.max(0,v))
  for(let i=0;i<w;i++) {
    const x=(i+.5)/scale-W/2
    const hill=sin(x*.044)*1.9+cos(.079*x)*.9
    for(let j=0;j<h;j++) {
      const y=(j+.5)/scale-H/2
      const k=4*(i+j*w)
      // Two low ridgelines disappear into the blue at the foot of the sign.
      const sky=clamp((-y-27)/39)**.83
      const land=clamp((hill-y-54)*.78)*.07+clamp((-hill-y-61)*.91)*.11
      const blue=clamp(sky*.9+land)
      const edge=Math.min(W/2-Math.abs(x),H/2-Math.abs(y))
      const hole=hypot(Math.max(0,Math.abs(Math.abs(x)-88.9)-3.4),Math.abs(Math.abs(y)-63.5))
      const wear=Math.max(clamp((10-edge)/5),clamp((7-hole)/3))
      const nick=random()<wear*.06
      const grain=(random()+random()-1)*(7+wear*19)-wear*11
      pixels[k]=(nick?158:218-177*blue)+grain
      pixels[k+1]=(nick?155:218-119*blue)+grain
      pixels[k+2]=(nick?146:214-44*blue)+grain
      pixels[k+3]=255
    }
  }

  // Original brush lettering for Illinois. Fine upstrokes and broad downstrokes
  // are drawn into the enamel in both the headless and the interactive scene.
  function pen(width,x,y,...curves) {
    const path=new T.Path()
    path.moveTo(x,y)
    for(const q of curves)path.quadraticCurveTo(...q)
    const r=width*scale/2
    for(const pt of path.getPoints(36)){
      const u=w/2+(pt.x-49)*scale, v=h/2+(pt.y+40)*scale
      for(let j=Math.floor(v-r);j<=v+r;j++)for(let i=Math.floor(u-r);i<=u+r;i++){
        if(hypot(i+.5-u,j+.5-v)>r)continue
        const k=4*(j*w+i)
        pixels[k]=48; pixels[k+1]=86; pixels[k+2]=133
      }
    }
  }
  pen(1.45,1,18,[-3,25,16,25],[25,25,28,27])
  pen(3.2,20,24,[15,13,8,1])
  pen(1.6,0,0,[7,3,17,1],[22,0,25,6])
  for(const a of [22,33]){
    pen(1.45,a+3,9,[a+17,20,a+13,24],[a+11,26,a+8,19])
    pen(2.9,a+8,19,[a-3,-1,a+2,1])
    pen(1.45,a+2,1,[a+6,0,a+12,8])
  }
  for(const a of [44,78]){
    pen(3,a+5,13,[a-3,-2,a+2,1])
    pen(1.5,a+2,1,[a+5,0,a+11,8])
    pen(3.4,a+8,19,[a+7.7,18.6,a+7.6,18.4])
  }
  pen(2.9,57,13,[55,8,52,1])
  pen(1.55,54,5,[68,21,64,10])
  pen(2.8,64,10,[58,-2,63,1])
  pen(1.55,63,1,[66,2,69,8])
  pen(2.7,75,13,[69,13,68,4],[68,-2,73,2],[77,5,77,11])
  pen(1.55,77,11,[76,16,74,12],[73,6,81,10])
  pen(1.5,87,6,[91,9,94,15])
  pen(2.8,94,15,[91,12,94,8],[98,1,89,1])
  pen(1.45,88,2,[86,5,91,3],[97,1,103,7])

  const map=new T.DataTexture(new Uint8Array(pixels.buffer),w,h)
  map.name='Illinois · blue ink and prairie horizon'
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  const m=mat(0xffffff,{name:'Weathered souvenir enamel',roughness:.38,metalness:.08,
    userData:{bakeColor:0xcacfd4}})
  m.map=map
  return m
}

// Points on the common corner arcs of the pressing and the curled rim.
function perimeter(i,r) {
  const corner=Math.floor(i/7), a=(corner+(i%7)/6)*Math.PI/2
  const x=(corner===0||corner===3?1:-1)*(W/2-11)
  const y=(corner<2?1:-1)*(H/2-11)
  return new T.Vector2(x+r*Math.cos(a),y+r*Math.sin(a))
}

function pressing(g) {
  const outline=new T.Shape(Array.from({length:28},(_,i)=>perimeter(i,5)))
  for(const x of [-88.9,88.9])for(const y of [-63.5,63.5]){
    const hole=new T.Path()
    hole.absarc(x+3.4,y,3.6,-Math.PI/2,Math.PI/2)
    hole.absarc(x-3.4,y,3.6,Math.PI/2,1.5*Math.PI)
    outline.holes.push(hole)
  }
  const panel=new T.ExtrudeGeometry(outline,{curveSegments:4,depth:1.2,bevelEnabled:false})
  const {position,normal,uv}=panel.attributes
  for(let i=0;i<position.count;i++){
    if(normal.getZ(i)>.9)uv.setXY(i,.5+position.getX(i)/W,.5+position.getY(i)/H)
    else uv.setXY(i,.5,.6)
  }
  panel.translate(0,0,face-1.2).scale(.001,.001,.001)
  enamel??=finish()
  mesh(g,enamel,panel).name='Illinois · punched enamel panel'

  // The rolled return rests on the plaster. The high point of the bead
  // catches the light a little above the tops of the stamped letters.
  const roll=[[5,face-1.2],[7.8,1.35],[9,0],[10.3,.28],[11,1.25],[11,3.12],
    [10.35,4.04],[9.1,4.46],[7.7,4.31],[6,2.79],[5,face]]
  const metal=mat('aluminum',{color:0xd6d6d0,roughness:.36,metalness:.46})
  sheet(g,metal,28,roll.length-1,(u,v,i,j)=>{
    const [r,z]=roll[j],{x,y}=perimeter(i%28,r)
    return [x*.001,y*.001,z*.001,x*.001,(y+z)*.001]
  },1,1,true).name='Rolled aluminum bead'
}

// Condensed travel-poster capitals with clipped corners and open counters.
// The foot of each stroke is uninked where the roller missed the bevel.
function lettering(g) {
  const bowl=[[5,57],[5,36],[13,36],[15,38],[15,55],[13,57]]
  const stem=[[0,0],[0,62],[15,62],[20,57],[20,36],[15,31]]
  const dies={
    P:[20,[...stem,[5,31],[5,0]],bowl],
    R:[21,[...stem,[21,0],[15.6,0],[9.7,31],[5,31],[5,0]],bowl],
    A:[22,[[0,0],[8,62],[14,62],[22,0],[16.7,0],[15,14],[7,14],[5.3,0]],
      [[7.6,19],[14.4,19],[11,47]]],
    I:[11,[[0,0],[0,4.8],[3,4.8],[3,57.2],[0,57.2],[0,62],[11,62],[11,57.2],
      [8,57.2],[8,4.8],[11,4.8],[11,0]]],
    E:[17,[[0,0],[0,62],[17,62],[17,57],[5,57],[5,34],[15,34],[15,29],[5,29],[5,5],[17,5],[17,0]]],
    S:[20,[[0,5],[0,16],[5,16],[5,7],[7,5],[13,5],[15,7],[15,24],[1,36],
      [0,39],[0,57],[5,62],[15,62],[20,57],[20,46],[15,46],[15,55],[13,57],
      [7,57],[5,55],[5,40],[19,28],[20,25],[20,5],[15,0],[5,0]]],
    T:[19,[[0,57],[0,62],[19,62],[19,57],[12,57],[12,0],[7,0],[7,57]]]
  }
  const text='PRAIRIE STATE', shapes=[]
  const advance=c=>c===' '?9:dies[c][0]+4.8
  let x=-(Array.from(text,advance).reduce((a,b)=>a+b)-4.8)/2
  for(const c of text){
    if(c!==' '){
      const [,outer,hole]=dies[c]
      const path=points=>points.map(([u,v])=>new T.Vector2(x+u,v-36))
      const shape=new T.Shape(path(outer))
      if(hole)shape.holes.push(new T.Path(path(hole)))
      shapes.push(shape)
    }
    x+=advance(c)
  }
  const die=new T.ExtrudeGeometry(shapes,{depth:.91,bevelSegments:1,bevelSize:.83,bevelThickness:.67})
  const {position}=die.attributes, colors=[]
  const edge=new T.Color(0xccc7bf), red=new T.Color(0x882039), lip=new T.Color(0x702234)
  for(let i=0;i<position.count;i++){
    const z=position.getZ(i)
    const color=z>1?red:z>.1?lip:edge
    colors.push(color.r,color.g,color.b)
  }
  die.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  die.translate(0,0,face-.04).scale(.001,.001,.001)
  mesh(g,mat(0xffffff,{vertexColors:true,roughness:.32,metalness:.06}),die).name='Raised lettering · '+text
}

export function illinois(p) {
  // Three views place the upper edge about 3 mm lower at the window.
  const g=group(p,'Illinois · pressed travel souvenir',4.86,1.4595,1.523,-Math.PI/2)
  g.rotateZ(.0106)
  g.scale.x=-1 // Counter the room reflection so the words read toward lower local Z.
  pressing(g)
  lettering(g)
  return g
}
