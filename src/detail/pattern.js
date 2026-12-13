import {DataTexture, LinearFilter, LinearMipmapLinearFilter, MathUtils} from 'three'

// The two views at 3:23.5 and 3:24 show the same little blue squares.
// Centres and sizes in mm as seen from the stairs, right and down positive.
// The middle is mostly clear. The strongest colours step around the lower lip.
const frost=[.18,.72,.92], ice=[.069,.59,.78], pale=[.012,.41,.58]
const aqua=[0,.31,.43], blue=[0,.146,.301], cyan=[0,.235,.26]
const panes=[
  [-24,-141,17,51,.08,frost], [40,-134,35,58,.045,ice],
  [92,-96,27,33,.10,frost], [-144,-52,30,37,-.06,ice],
  [-88,-67,27,29,-.065,ice], [-52,-66,32,46,.075,pale],
  [-41,-42,12,17,.08,frost], [-149,6,24,30,-.04,ice],
  [-132,31,32,31,.03,frost], [-133,61,40,32,-.025,frost],
  [-111,48,12,27,.07,pale], [-116,76,26,26,.095,ice],
  [-86,103,43,33,-.08,ice], [-64,84,23,21,.035,ice],
  [-73,125,39,34,-.11,ice], [-15,63,42,39,.055,aqua],
  [10,36,15,16,.06,frost], [29,61,16,15,-.055,frost],
  [15,92,23,23,.075,ice], [-40,104,49,38,.035,cyan],
  [-51,139,36,37,.08,pale], [-19,134,37,34,.035,blue],
  [-27,156,30,23,-.025,aqua], [4,124,25,35,.10,ice],
  [14,149,29,23,.015,ice], [33,125,29,40,.08,cyan],
  [43,148,30,30,-.08,blue], [62,135,28,22,.045,ice],
  [53,99,26,19,-.035,frost], [79,94,28,23,-.055,ice],
  [108,101,32,37,.035,pale], [109,53,24,21,-.085,frost],
  [138,56,31,26,.09,pale]
]

// Use the opal's own grain and falloff, including the rounded glass return.
// Its flat 140 mm radius occupies .78 of the UV radius. After mounting,
// local +X points left in the view and local +Z points down.
function transmission(opal) {
  const {width,height}=opal.image, data=opal.image.data.slice()
  const mm=280/(width*.78)
  for(const [x,y,w,h,angle,dye] of panes){
    const c=Math.cos(angle), s=Math.sin(angle)
    const reach=.5*Math.hypot(w,h)+3
    for(let j=0;j<height;j++){
      const v=(j+.5-height*.5)*mm-y
      if(Math.abs(v)>reach)continue
      for(let i=0;i<width;i++){
        const u=(width*.5-i-.5)*mm-x
        if(Math.abs(u)>reach)continue
        // Soft corners and a narrow transition where light diffuses through
        // the film. Carry the tint around the bend without a separate decal.
        const a=c*u+s*v, b=c*v-s*u
        const dx=Math.max(0,Math.abs(a)-w*.5+3.4)
        const dy=Math.max(0,Math.abs(b)-h*.5+3.4)
        const d=Math.hypot(dx,dy)-3.4
        const coverage=1-MathUtils.smoothstep(d,-2.6,2.6)
        if(!coverage)continue
        const k=4*(j*width+i)
        // One printed layer, even where two shapes touch.
        for(let ch=0;ch<3;ch++){
          const value=opal.image.data[k+ch]*MathUtils.lerp(1,dye[ch],coverage)
          data[k+ch]=Math.min(data[k+ch],Math.round(value))
        }
      }
    }
  }
  const map=new DataTexture(data,width,height)
  map.name='Ice-blue film on opal glass'
  map.generateMipmaps=true
  map.minFilter=LinearMipmapLinearFilter
  map.magFilter=LinearFilter
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

let film
export function patternedLens(parent) {
  // flush gives each lens a private material but shares the opal texture.
  const {material}=parent.getObjectByName('Milk glass diffuser')
  film??=transmission(material.emissiveMap)
  material.map=material.emissiveMap=film
}
