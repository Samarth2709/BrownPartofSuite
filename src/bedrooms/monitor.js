import * as T from 'three'
import { box, group, mat, mesh, pipe, rod } from '../kit.js'
import { disc, extrude, roundPlan, seeded, slab } from '../common/forms.js'

// Paint the desktop once in screen space. The texture has its origin at the
// bottom left, so the curves describe the elevation of successive ridges.
let desktop
function wallpaper() {
  if (desktop) return desktop
  const w=768,h=432,pixels=new Uint8Array(w*h*4),rand=seeded(2064)
  const {sin,exp}=Math
  const fade=x=>Math.max(0,Math.min(x,1))
  for(let i=0;i<w;i++){
    const u=(i+.5)/w
    const crags=.007*sin(68*u)+.004*sin(119*u)+.0017*sin(245*u+.3)
    const far=.55+.036*sin(8*u+.5)+.063*exp(-680*(u-.344)**2)+crags
    const crest=.512+.56*(u-.38)**2+.008*sin(11*u+.65)
    const wave=.469+.139*Math.cos(5.88*u-.48)+.018*sin(13*u)-.093*exp(-88*u*u)
    const near=.41-.736*u+.121*sin(8*u+.41)+.019*sin(27*u)+crags*.45
    const slope=.688-1.04*(1-u)-.97*(1-u)**2+.033*sin(13*u-.3)
    const light=exp(-13*(u-.24)**2), haze=sin(5*u+.45)
    for(let j=0;j<h;j++){
      const v=(j+.5)/h,k=4*(j*w+i)
      const dusk=fade((.99-v)*2.37)
      let r=22+53*dusk+6*haze,g=30+16*dusk,b=119+62*dusk+8*haze
      if(v<far){
        const mist=fade((far-v)*16)
        r=37+28*mist;g=31+26*mist;b=125+46*mist
      }
      if(v<crest){
        const d=crest-v
        const rim=light*exp(-d*18),shade=fade(d*4.8+.17*sin(13*u+8*d))
        r=27+82*rim-14*shade;g=39+104*rim-13*shade;b=144+93*rim-28*shade
      }
      if(v<wave){
        const d=wave-v,glint=exp(-d*23)*(.31+.69*light)
        const blue=fade(1-d*2.42+.15*sin(15*d-8*u))
        r=9+13*blue+45*glint;g=13+30*blue+95*glint;b=58+96*blue+87*glint
      }
      if(v<near){
        const d=near-v,fold=sin(23*u+6*d+sin(11*d))
        const sheen=fade(1-d*2.7)*(.5+.27*fold+.18*sin(44*u+12*d))
        r=17+49*sheen;g=23+66*sheen;b=86+97*sheen
      }
      if(v<slope){
        const d=slope-v,edge=exp(-d*21)
        const glow=fade(.92*v+.79*u-.47+.115*sin(16*d-3*u)*exp(-d*2))
        r=27+82*glow+27*edge;g=40+103*glow+29*edge;b=121+96*glow+26*edge
      }
      const grain=(rand()-.5)*2.4
      pixels[k]=r+grain;pixels[k+1]=g+grain;pixels[k+2]=b+grain;pixels[k+3]=255
    }
  }
  // Only thumbnail silhouettes, no type or copied UI.
  function mark(x,y,width,height,r,g,b){
    for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++){
      const k=4*(j*w+i)
      pixels[k]=r;pixels[k+1]=g;pixels[k+2]=b
    }
  }
  for(const [y,folder] of [[400,true],[365,false],[330,true],[23,false]]){
    const x=w-30
    if(folder){
      mark(x-7,y-5,14,10,95,179,250)
      mark(x-7,y+4,6,3,128,211,250)
      mark(x-7,y+3,14,2,164,234,255)
    }else{
      mark(x-5,y-6,10,13,220,226,245)
      mark(x-3,y-3,6,5,119,151,218)
      mark(x+2,y+4,3,3,171,184,219)
    }
    mark(x-8,y-11,16,1,177,186,216)
  }
  desktop=new T.DataTexture(pixels,w,h)
  desktop.name='Blue hour · rolling ridges'
  desktop.colorSpace=T.SRGBColorSpace
  desktop.minFilter=T.LinearMipmapLinearFilter
  desktop.magFilter=T.LinearFilter
  desktop.generateMipmaps=true
  desktop.anisotropy=4
  desktop.needsUpdate=true
  return desktop
}

// Stand the shared plan extruder upright, making the openings run along Z.
function molding(p,m,shape,y,z,depth,b,n){
  const part=extrude(p,m,shape,0,y,z,depth,b,n)
  part.rotation.x=Math.PI/2
  return part
}

function face(p,on){
  const gloss=mat('black',{color:0x0c0d11,roughness:.175})
  const n=on?4:2
  molding(p,'black',roundPlan(.579,.337,.005),0,-.0105,.019,.0025,n)
  // A single rolled lip around the recessed glass, wider on the chin.
  const rim=roundPlan(.5828,.3408,.0066)
  const aperture=new T.Path()
  aperture.moveTo(-.2866,-.1586);aperture.lineTo(-.2866,.1676)
  aperture.lineTo(.2866,.1676);aperture.lineTo(.2866,-.1586)
  aperture.closePath()
  rim.holes.push(aperture)
  molding(p,gloss,rim,0,.0004,.0032,.0006,n)
  const glass=new T.PlaneGeometry(.568,.3195)
  if(on){
    // D reflects local Z at placement, reversing the viewer's left and right.
    const uv=glass.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))
  }
  const screen=on?mat('screen',{emissive:0xffffff,emissiveIntensity:.32,
    emissiveMap:wallpaper(),roughness:.206,metalness:.04}):mat('screen',{roughness:.18})
  const panel=mesh(p,screen,glass,0,.0045,0)
  panel.name=on?'Blue hour · display':'Standby glass'
  if(on)panel.userData.noBake=true
  const side=on?-1:1
  box(p,mat(0x50535a,{metalness:.54,roughness:.32}),0,-.1646,.00216,.019,.0017,.0005,.0002,1)
  box(p,on?0x8abada:0x27292e,side*.269,-.165,.00217,.0031,.0013,.00055,.0002,1)
  if(on)for(let j=0;j<4;j++)
    box(p,'black',side*(.268-j*.012),-.17145,-.008,.008,.0018,.006,.0007,1)
}

function back(p,detail){
  const recess=mat(0x08090b,{roughness:.74})
  const shell=mat('black',{color:0x232428,roughness:.47})
  // Chamfered electronics enclosure, with an open ribbed exhaust at the top.
  molding(p,shell,roundPlan(.396,.186,.018),-.008,-.034,.029,.007,detail?4:2)
  box(p,recess,0,.092,-.034,.342,.0006,.014)
  for(const z of [-.0406,-.0274])box(p,shell,0,.093,z,.342,.0023,.0018)
  const count=detail?38:24
  for(let i=0;i<=count;i++)box(p,shell,.338*(i/count-.5),.093,-.034,.0038,.002,.012)
  // Down-facing video and power sockets leave the rear clear for the hinge.
  box(p,recess,.106,-.1083,-.034,.092,.001,.014)
  for(const x of [.083,.107]){
    box(p,'steel',x,-.109,-.034,.017,.001,.007)
    box(p,recess,x,-.1096,-.034,.015,.0006,.0056)
    if(detail)box(p,0xa59164,x,-.11002,-.034,.011,.00035,.0014)
  }
  disc(p,'steel',.136,-.1097,-.034,.0038,.0012,10)
  disc(p,recess,.136,-.110,-.034,.0023,.0005,10)
  box(p,recess,-.081,-.1088,-.034,.026,.002,.013,.0007,1)
  if(detail){
    box(p,'rubber',-.081,-.117,-.034,.018,.016,.011,.002)
    rod(p,'rubber',-.081,-.124,-.034,-.081,-.137,-.034,.0049,.0036)
    for(let i=0;i<3;i++)disc(p,'black',-.081,-.127-i*.003,-.034,.0048-i*.0003,.0011,10)
  }
  box(p,'blackMetal',0,0,-.051,.11,.108,.006,.002,1)
  if(detail)for(const x of [-.046,.046])for(const y of [-.045,.045])
    rod(p,'black',x,y,-.053,x,y,-.0555,.0035,.003,10)
}

function stand(g,detail){
  const n=detail?4:2
  const graphite=mat('blackMetal',{color:0x313237,roughness:.36})
  for(const x of [-.105,.105])for(const z of [-.082,.069])
    box(g,'rubber',x,.0014,z,.027,.0028,.017,.0008,1)
  slab(g,'black',0,.005,-.006,.258,.005,.194,.016,.001,n)
  slab(g,graphite,0,.0118,-.006,.264,.009,.198,.018,.0027,n)
  slab(g,'black',0,.019,-.074,.087,.0065,.055,.011,.0016,n)
  // The power lead passes through the rounded opening in the lift column.
  const column=roundPlan(.062,.194,.006)
  column.holes.push(roundPlan(.039,.061,.017))
  molding(g,graphite,column,.120,-.080,.036,.002,n)
  box(g,'black',0,.219,-.080,.066,.004,.036,.0014,1)
  box(g,'blackMetal',0,.277,-.080,.045,.116,.028,.004,n)
  if(detail)for(const x of [-.016,.016])
    box(g,graphite,x,.271,-.094,.003,.102,.0015,.0006,1)
  rod(g,'black',-.034,.335,-.062,.034,.335,-.062,.015,.015,detail?24:12)
  for(const s of [-1,1])
    rod(g,graphite,s*.033,.335,-.062,s*.035,.335,-.062,.0115,.0105,detail?20:10)
}

function lead(g,hinge){
  // The molded plug tilts with the panel. The loose section drops behind
  // the foot, then follows the desktop to (2.742, .754, .075) under the strip.
  const plug=y=>new T.Vector3(-.081,y,.062-.034).applyQuaternion(hinge.quaternion).add(hinge.position)
  const cord=pipe(g,'rubber',[
    plug(-.134),plug(-.148),[-.069,.153,-.039],[-.034,.131,-.031],
    [-.006,.123,-.045],[0,.120,-.067],[0,.115,-.099],[-.012,.099,-.116],
    [-.044,.056,-.120],[-.086,.019,-.118],[-.128,.005,-.114],
    [-.178,.0031,-.099],[-.247,.0031,-.101],[-.332,.0031,-.124],
    [-.403,.0031,-.111],[-.450,.006,-.079]
  ],.0028,92,8)
  cord.name='Monitor power lead'
}

export function monitor(parent,id){
  if(id!=='D'&&id!=='C')return
  const on=id==='D'
  const g=group(parent,'Desktop monitor · '+id,on ? 3.192 : 3.503,.748,on ? .154 : .180,on ? 0 : -.136)
  stand(g,on)
  const hinge=group(g,'Tilt bearing',0,.335,-.062)
  hinge.rotation.x=on ? .045 : -.027
  const panel=group(hinge,'Display housing',0,0,.062)
  face(panel,on)
  back(panel,on)
  if(on)lead(g,hinge)
  return g
}
