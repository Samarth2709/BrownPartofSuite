import * as T from 'three'
import {group, mat, mesh, uv, box, rod, pipe} from '../kit.js'
import {sheet, turn, seeded, tau} from '../common/forms.js'

const {abs, sin, cos, exp, min, max, floor, ceil} = Math
const bell = t => exp(-t*t)

// Draw on the flat stock in millimetres. The artwork bends with the actual
// seams. Keeping the material UVs in metres also preserves the foil relief.
const prints = new Map()
function print(tub=false) {
  if (prints.has(tub)) return prints.get(tub)
  const w=tub?260:290, h=tub?130:450, stride=2*w
  const red=0xa13223, wine=0x802026, gold=0xffcc31, ink=0x28273a, ivory=0xfff3da
  const page=new Uint32Array(stride*2*h).fill(tub?0xf8f5ea:0xf7d12d)
  const rand=seeded(4417)
  function rect(x,y,width,height,color) {
    for(let j=2*y;j<2*(y+height);j++)page.fill(color,j*stride+2*x,j*stride+2*(x+width))
  }
  function oval(x,y,a,b,color,angle=0) {
    const r=max(a,b), c=cos(angle), s=sin(angle)
    for(let j=max(0,floor(2*(y-r)));j<min(2*h,ceil(2*(y+r)));j++)
      for(let i=max(0,floor(2*(x-r)));i<min(stride,ceil(2*(x+r)));i++) {
        const dx=i*.5-x,dy=j*.5-y
        if(((dx*c+dy*s)/a)**2+((dy*c-dx*s)/b)**2<=1)page[j*stride+i]=color
      }
  }
  function sprig(x,y,s,color) {
    oval(x,y,2*s,8*s,color)
    for(const sign of [-1,1]) {
      oval(x+sign*6*s,y-s,2.5*s,8*s,color,sign*.6)
      oval(x+sign*11*s,y-5*s,1.7*s,5*s,color,sign*1.1)
    }
  }
  if(tub) {
    rect(165,0,65,h,0xbc3241)
    rect(169,0,1,h,ivory)
    rect(0,118,w,3,wine)
    rect(0,5,w,2,0xd7b49e)
    sprig(129,91,1.42,ink)
    oval(129,77,11,2,0xc32b37)
    rect(103,64,52,4,ink)
    for(let i=0;i<5;i++){
      rect(104,25+i*6,35+i%3*6,1,0x9994a2)
      oval(200,30+i*16,6,6,ivory)
      oval(200,30+i*16,3,3,wine)
    }
    sprig(61,60,2.4,red)
  } else {
    // Layered ochre and claret arcs, a paw in a sunburst and a botanical
    // vignette on the pale lower panel. No lettering or copied labels.
    oval(161,-6,175,243,0xe59720)
    oval(161,-6,171,239,0xe4bd58)
    oval(161,-6,166,234,wine)
    oval(161,-6,161,228,red)
    for(let i=0;i<36;i++) {
      const a=i*tau/36
      oval(157+79*sin(a),244+79*cos(a),1.4,4+i%2*4,0xe78f25,-a)
    }
    oval(157,243,72,72,0xd97c21)
    oval(157,245,69,69,wine)
    oval(157,245,65,65,red)
    oval(157,245,60,60,0xbe4324)
    oval(157,232,29,21,ivory)
    for(const s of [-1,1]) {
      oval(157+28*s,254,9,14,ivory,-s*.48)
      oval(157+11*s,268,9,14,ivory,-s*.23)
      oval(157+s*22,240,7,10,ivory,s*.41)
    }
    oval(157,196,13,13,gold)
    oval(157,196,9,9,wine)
    sprig(159,371,3.9,ink)
    oval(159,338,36,4,ink)
    oval(159,400,30,5,ivory)
    rect(28,356,38,28,ivory)
    sprig(47,371,1,0x745357)
    oval(100,454,34,28,wine)
    oval(100,454,26,22,0xe36b26)
    rect(85,149,142,17,ink)
    for(let i=0;i<7;i++)oval(121+i*12,157,4,1.5,ivory,i*.19)
    rect(84,27,145,105,ivory)
    rect(91,34,131,91,0xf0deba)
    sprig(133,76,2.45,0x88583c)
    oval(133,52,19,2,0xd3995b)
    for(let i=0;i<4;i++){
      oval(186,59+i*13,6+i%2*2,2,0xa18163)
      oval(41,49+i*16,2,5,0xecad38,.7)
    }
    oval(38,-4,31,23,gold)
    for(let i=0;i<3;i++)oval(161+21*i,12,6,6,0xe6b15a)
    // Rolled cut edge and the parallel teeth pressed into the seal.
    rect(0,429,w,2,0xd29e26)
    for(let i=0;i<w;i+=3)rect(i,434,1,15,0xe5b334)
    rect(0,444,w,1,0xffe17a)
  }
  const pixels=new Uint8ClampedArray(page.length*4)
  for(let i=0;i<page.length;i++) {
    const c=page[i],noise=(rand()+rand()-1)*7
    pixels[4*i]=(c>>16)+noise
    pixels[4*i+1]=((c>>8)&255)+noise
    pixels[4*i+2]=(c&255)+noise
    pixels[4*i+3]=255
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),stride,2*h)
  map.name=tub?'Plum and ivory · wrap':'Marigold · paw and sprigs'
  map.colorSpace=T.SRGBColorSpace
  map.repeat.set(1000/w,1000/h)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  const film=mat(tub?'paper':'vinyl',{color:0xffffff,map,roughness:tub?.54:.37,
    metalness:0,userData:{bakeColor:tub?0xe4d1c8:0xd8ac5b}})
  prints.set(tub,film)
  return film
}

// Cross sections from the flattened foot to the doubled film of the top
// seal. Dimensions in mm are height, half-width, half-depth and sideways set.
const profile=[
  [0,100,45,0],[3,107,50,0],[11,109,53,1],[24,107,54,2],
  [46,104,58,3],[73,102,60,5],[97,99,62,5],[118,96,59,6],
  [133,99,55,5],[148,104,54,3],[158,101,52,3],[172,109,53,2],
  [190,113,57,1],[205,114,60,1],[219,118,57,0],[243,119,60,-1],
  [269,122,56,-3],[295,123,51,-4],[324,124,47,-5],[352,126,43,-7],
  [376,129,37,-8],[397,131,31,-10],[414,135,21,-12],[423,138,10,-13],
  [429,140,2,-13],[431,140,.65,-13],[433,141,1,-13],
  [436,142,.6,-13],[445,142,.55,-13],[448,142,.48,-13]
]

// s runs left to right and r across the side gusset, rear to front. All
// six panels use the same cut lines, including the corners of the V folds.
function point(s,r,j) {
  const [h,w,d,drift]=profile[j], t=h/448, edge=s**4
  const free=min(1,h/40,d/30)
  const roll=sin(9*s+11*t)+.5*cos(17*s-19*t)+.25*sin(29*s+9*t)
  const gather=cos(6*s+12*t)+.65*sin(15*s-11*t)
  const seal=bell((h-443)/24)
  const crease=(y,width)=>bell((h-y)/width)
  // The dents fan out from the compressed left shoulder. The adjacent
  // raised edges keep separate highlights when the light hits at a rake.
  const pull=crease(151+49*(s+1),12)-.68*crease(166+49*(s+1),14)
  const tuck=crease(188-56*(1-s),14)-.54*crease(201-56*(1-s),12)
  const pleat=bell((s-.51+.18*sin(9*t))/.081)*crease(360,72)
  const relief=2.5*roll+1.8*sin(h*.08+3*s+2*r)
    -11*pull*bell((s+.62)/.66)-9*tuck*bell((s-.76)/.5)-9*pleat
  const x=s*(w+free*edge*2.2*gather)-s*edge*(1-abs(r))*free*(15+3*gather)
    +drift+.9*seal*roll
  const y=h-18*s*t**3+min(1,h/32)*(2.8*gather+1.3*roll)
    +max(0,edge-.35)*max(0,1-h/15)*3.6+seal*.54*cos(12*Math.PI*s)
  const z=drift+free*2.4*gather+seal*(3.1*roll+1.2*sin(23*s))
    +r*(d*(1-.56*edge)+free*relief*(1-.69*edge))
  return [x*.001,y*.001,z*.001]
}

function pouch(p) {
  const g=group(p,'Gusseted sack · marigold and claret',.447,0,-.002,.775)
  const film=print(), across=24, depth=4, top=profile.length-1
  for(const side of [-1,1]) {
    sheet(g,film,across,top,(u,v,i,j)=>{
      const s=side*(2*u-1)
      return [...point(s,side,j),.29*u,profile[j][0]*.001]
    }).name=side>0?'Printed face':'Reverse'
    sheet(g,film,depth,top,(u,v,i,j)=>{
      const r=side*(1-2*u)
      return [...point(side,r,j),.009+.018*(1-abs(r)),profile[j][0]*.001]
    }).name='Tucked side'
    const end=side>0?top:0
    sheet(g,film,across,depth,(u,v)=>{
      const r=side*(1-2*v)
      return [...point(2*u-1,r,end),.29*u,side>0?.448+.001*v:.003*v]
    }).name=side>0?'Crimped edge':'Folded foot'
  }
}

function tub(p) {
  const g=group(p,'Ivory tub with snap lid',.593,0,.048,.846)
  const white=mat('plastic',{color:0xf6f1e4,roughness:.33})
  const red=mat('plastic',{color:0xc92745,roughness:.29})
  const n=28
  function disk(finish,r,y,up) {
    const face=new T.CircleGeometry(r,n,Math.PI/2)
    face.rotateX(up?-Math.PI/2:Math.PI/2)
    mesh(g,finish,uv(face),0,y,0)
  }
  disk(white,.031,.002,false)
  turn(g,white,0,0,0,[[.031,.002],[.036,0],[.039,0],[.041,.002],
    [.042,.005],[.042,.009],[.0416,.011]],n)
  sheet(g,print(true),n,1,(u,v)=>{
    const a=tau*(u-.5)
    return [.0416*sin(a),.011+.13*v,.0416*cos(a)]
  },.26,.13,true).name='Printed sleeve'
  turn(g,white,0,0,0,[[.0416,.141],[.042,.142],[.042,.148],[.041,.151],
    [.04,.152],[.04,.154]],n)
  turn(g,red,0,0,0,[[.04,.154],[.043,.154],[.044,.155],[.044,.158],
    [.043,.159],[.043,.168],[.042,.17],[.039,.171],[.037,.171],
    [.036,.1695],[.034,.169]],n)
  disk(red,.034,.169,true)
  box(g,red,0,.159,.043,.019,.006,.005,.0016,1)
}

function stack(p) {
  const g=group(p,'Silver case and stacked cartons',.167,0,-.016,-.043)
  const shell=mat('aluminum',{color:0xbfc2c1,metalness:.48,roughness:.5})
  const trim=mat('plastic',{color:0xd8d9d6})
  box(g,shell,0,.020,0,.266,.04,.136,.004,2)
  box(g,'steel',0,.041,0,.264,.002,.135)
  box(g,trim,0,.054,0,.268,.024,.138,.0035,2)
  for(const s of [-1,1]){
    const x=.098*s
    box(g,'steel',x,.036,.069,.022,.032,.004,.0015,1)
    box(g,'chrome',x,.034,.073,.016,.023,.004,.0013,1)
    box(g,'aluminum',x,.028,.076,.018,.005,.002)
    box(g,'steel',s*.043,.027,.07,.017,.013,.005,.0015,1)
    rod(g,'chrome',s*.035,.027,.073,s*.052,.027,.073,.003,.003,8)
  }
  pipe(g,trim,[[-.043,.027,.074],[-.042,.01,.09],[-.034,.007,.093],
    [.034,.007,.093],[.042,.01,.09],[.043,.027,.074]],.0048,16,7)
  // A dark upright packet behind the two short, offset cartons.
  const board=mat('paper',{color:0x643238})
  box(g,board,.001,.127,-.05,.247,.122,.03,.0016,1)
  box(g,0x512530,.001,.18,-.0345,.244,.003,.001)
  const blue=mat('paper',{color:0x485f7c})
  const card=mat('paper',{color:0xf4f1e5})
  for(const i of [0,1]) {
    const pack=group(g,'Folded carton',-.095-i*.002,.066+.021*i,.018+i*.002,i?.044:-.025)
    box(pack,i?card:blue,0,.01,0,.059,.02,.092,.0012,1)
    box(pack,card,0,.0205,0,.059,.001,.092,.0004,1)
    box(pack,i?blue:card,-.012,.01,.0462,.01,.019,.0005)
    box(pack,i?blue:card,.0297,.009,0,.0005,.003,.089)
  }
}

export function snack(g) {
  const p=group(g,'West sill · stacked cartons and pet supplies')
  stack(p)
  pouch(p)
  tub(p)
  return p
}
