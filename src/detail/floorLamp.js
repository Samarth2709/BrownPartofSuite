import * as T from 'three'
import {box, group, light, mat, pipe, rod} from '../kit.js'
import {disc, seeded, sheet, tau, turn} from '../common/forms.js'

const {sin,cos,hypot,min}=Math
const bottom=1.395, height=.19, radius=.136, sourceY=1.508

// The plain linen normal and roughness maps describe the reflected light.
// Vary the transmitted light too, so the weave survives at the bright center.
// One horizontal repeat spans 88 threads, matching the shared .096 m textile.
let cloth
function linen(length,fold){
  if(cloth) return cloth
  const w=264,h=624, bytes=new Uint8ClampedArray(w*h*4), rand=seeded(5612)
  const warp=Array.from({length:88},()=>rand()-.5)
  for(let j=0;j<h;j++){
    const v=(j+.5)/h, s=v*length, y=s-fold
    const edge=min(s,length-s)-fold
    const falloff=(1+((y+bottom-sourceY)/.092)**2)**-1.5
    const binding=.62+.38*T.MathUtils.smoothstep(edge,.006,.0075)
    const transmission=(.17+.74*falloff)*binding
    const b=s*88/.096, weft=rand()-.5
    for(let i=0;i<w;i++){
      const a=(i+.5)/3, thread=Math.floor(a)
      const over=(thread+Math.floor(b))%2
      const yarn=cos(tau*(over?a:b))
      const value=255*transmission*(1+.058*yarn+.047*warp[thread]+.04*weft+.034*(rand()-.5))
      const k=4*(j*w+i)
      bytes[k]=value
      bytes[k+1]=value
      bytes[k+2]=value*(1+.10*(1-falloff))
      bytes[k+3]=255
    }
  }
  const weave=new T.DataTexture(new Uint8Array(bytes.buffer),w,h)
  weave.name='Transmitted light · linen and doubled binding'
  weave.wrapS=T.RepeatWrapping
  weave.repeat.set(1/.096,1/length)
  weave.minFilter=T.LinearMipmapLinearFilter
  weave.magFilter=T.LinearFilter
  weave.generateMipmaps=true
  weave.anisotropy=4
  weave.needsUpdate=true
  cloth=mat('linen',{name:'diffuser',side:T.DoubleSide,normalScale:new T.Vector2(.32,.32),
    color:0xe4e0de,emissive:0xfff4e7,emissiveIntensity:1.18,
    userData:{noBake:true,floorLampShade:true}})
  cloth.emissiveMap=weave
  return cloth
}

function drum(g){
  // Cross-section of the fabric turning around the two wire hoops, in mm.
  // Leave both ends open. One continuous surface includes the inner returns.
  const rim=[[-.8,7],[-1.2,4.7],[-2.6,3.3],[-2.6,1.3],[-1.5,.1],
    [-.3,0],[.57,.85],[.57,6.4],[0,7],[0,9]]
  const profile=rim.concat(rim.slice().reverse().map(([x,y])=>[x,height*1000-y]))
  let length=0
  const distance=profile.map(([x,y],j)=>{
    if(j)length+=.001*hypot(x-profile[j-1][0],y-profile[j-1][1])
    return length
  })
  const fabric=linen(length,distance[rim.length-1]-.009)
  // A narrow lapped joint faces the wall. Space the remaining columns evenly.
  const lap=[[0,0],[.0005,.42],[.0075,.32],[.008,0]]
  const sides=60
  const shade=sheet(g,fabric,sides+lap.length-1,profile.length-1,(u,v,i,j)=>{
    const [dr,dy]=profile[j]
    const a=i<lap.length ? lap[i][0]/radius : tau*(i-lap.length+1)/sides
    const r=radius+.001*(dr+(lap[i]?.[1]??0))
    return [r*sin(a),bottom+.001*dy,r*cos(a),a/tau*.096*9,distance[j]]
  },1,1,true)
  shade.name='Floor lamp · woven drum'
}

function fitting(g,metal){
  // The three wire stays run from the socket retaining ring to the lower hem.
  const enamel=mat(0xb9b5ae,{roughness:.36,metalness:.26})
  turn(g,'black',0,1.393,0,[[.007,0],[.011,.001],[.012,.006],[.017,.011],
    [.018,.014],[.018,.049],[.017,.052],[.012,.052]],16)
  turn(g,metal,0,1.418,0,[[.017,0],[.021,.0004],[.021,.006],
    [.019,.007],[.019,.012],[.017,.012]],18)
  disc(g,enamel,0,1.425,0,.023,.002,18)
  for(let i=0;i<3;i++){
    const a=.34+i*tau/3
    const point=(r,y)=>[sin(a)*r,y,cos(a)*r]
    pipe(g,enamel,[point(.021,1.426),point(.032,1.426),point(.045,1.422),
      point(.116,1.401),point(.127,1.398),point(radius-.001,1.398)],.00135,9,6)
  }
  disc(g,mat(0xbfb8a9,{metalness:.73,roughness:.4}),0,1.444,0,.013,.006,16)
  // The frost and the shade are visible covers, excluded from GI and shadows.
  // Both enclose the original source, preserving its isotropic emission axis.
  const frost=mat('diffuser',{emissive:0xffebd9,emissiveIntensity:3.8})
  const bulb=turn(g,frost,0,1.449,0,[[.012,0],[.015,.002],[.016,.012],
    [.019,.023],[.026,.037],[.029,.047],[.030,.058],[.029,.066],
    [.026,.074],[.021,.080],[.014,.085],[.007,.0875],[.00015,.088]],24)
  bulb.name='Floor lamp · opal bulb'
}

function stand(g,metal){
  // Weighted foot with a rolled skirt, inset nonslip pad and turned ferrule.
  disc(g,'black',0,0,0,.111,.0036,32)
  turn(g,metal,0,0,0,[[.109,.0025],[.116,.0025],[.1175,.004],
    [.1175,.012],[.1165,.015],[.113,.017],[.105,.0176],[.019,.0185],
    [.015,.019],[.013,.0205],[.012,.027],[.011,.028],[.007,.028]],40)
  disc(g,metal,0,.027,0,.0076,1.369,16)
  for(const y of [.482,.94]){
    disc(g,'black',0,y,0,.00785,.0013,16)
    disc(g,metal,0,y+.0013,0,.008,.003,16,.00765)
  }
}

function lead(g,x,z){
  const jacket=mat(0x242426,{roughness:.69})
  rod(g,'black',.115,.008,0,.125,.008,0,.005,.004,10)
  // The dark lead skirts the folded cloth by the TV. The round inline
  // foot switch is visible just beyond the cloth in the downward pass.
  const sx=.239,sz=-.504
  pipe(g,jacket,[[.121,.008,0],[.148,.007,0],[.202,.003,-.006],
    [.263,.003,-.053],[.28,.003,-.158],[.279,.003,-.288],
    [.265,.003,-.392],[sx,.004,sz+.056],[sx,.009,sz+.03]],.00265,24,6)
  turn(g,'black',sx,0,sz,[[.028,0],[.033,.002],[.034,.005],[.033,.012],
    [.031,.016],[.026,.018],[.015,.019],[.014,.017]],20)
  disc(g,jacket,sx,.016,sz,.0145,.006,16,.0135)

  // Upper receptacle on the TV wall. The console uses the lower one.
  const px=6-x, pz=4.57-z, py=.287
  const plug=group(g,'Floor lamp · molded plug',px,py,pz)
  box(plug,'black',-.024,0,0,.024,.019,.028,.004,2)
  box(plug,jacket,-.015,0,0,.005,.022,.03,.002,1)
  rod(plug,jacket,-.034,0,0,-.05,0,0,.006,.0035,10)
  for(const d of [.039,.043,.047])rod(plug,'black',-d,0,0,-d-.0014,0,0,.005,.005,8)
  // Ride over the power-strip cord and the loose coil, then settle on the floor.
  pipe(g,jacket,[[sx,.009,sz-.03],[sx,.0178,-.551],[.23,.0205,-.582],
    [.204,.0205,-.631],[.181,.018,-.656],[.173,.008,-.684],
    [.178,.0039,-.714],[.213,.0035,-.709],[.28,.0055,-.618],
    [px-.071,.018,pz+.078],[px-.064,.056,pz+.072],
    [px-.073,.163,pz+.046],[px-.083,.251,pz+.014],
    [px-.071,.283,pz+.002],[px-.048,py,pz]],.00265,46,6)
}

export function floorLamp(p,x,z){
  const g=group(p,'Floor lamp · drum shade',x,0,z)
  const metal=mat('blackMetal',{color:0x373639,metalness:.34,roughness:.38})
  stand(g,metal)
  fitting(g,metal)
  drum(g)
  const bulb=light(g,0,sourceY,0,0xffe9d4,.508,.059,3.2)
  Object.assign(bulb.userData.source,{direction:[0,1,0],distribution:'drum'})
  lead(g,x,z)
  return g
}
