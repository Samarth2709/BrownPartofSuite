import * as T from 'three'
import {seeded} from '../common/forms.js'
import {ease,V} from './rig.js'

// The source tint rises from 1 on the white markings to 3.78 on black
// hair. Retain that transition. Work in bind space so the tint also
// matches across atlas seams and on the short hairs sampled by fuzz().
function undercoat({position,color}){
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const r=color.getX(i),face=ease(.72,.785,z)*ease(.23,.29,y)
    const dark=ease(2.4,3.74,r)*(1-face)
    if(!dark)continue
    const side=ease(.07,.24,Math.abs(x))*ease(-.34,-.04,y)*ease(.56,.28,z)
    const back=ease(.02,.32,y)*ease(.64,.34,z)
    // Soft, broken locks running back and down from the shoulders.
    const wave=Math.sin(14*z+9*x)*Math.sin(19*y-6*z)
    const tuft=Math.sin(63*y-31*z+2*wave)*Math.sin(32*z+42*x)
    const fleck=Math.sin(137*y-58*z+7*tuft)*Math.sin(103*x+79*z)
    const lift=.04+.15*side+.16*back+.11*wave+.13*tuft+.16*fleck
    color.setXYZ(i,r*(1+dark*(lift-.04)),
      color.getY(i)*(1+dark*(lift+.04)),color.getZ(i)*(1+dark*(lift+.085)))
  }
  color.needsUpdate=true
}

// About 0.56 mm per texel on this atlas. Group some of the fine strands
// into wider tufts that still read after mip filtering at walking distance.
function fibres(geo){
  const size=1024,field=new Float32Array(size*size),random=seeded(20691)
  const {position,uv}=geo.attributes,ix=geo.index.array
  const root=V(),ab=V(),ac=V(),comb=V(),dir=V()
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2]
    root.fromBufferAttribute(position,a)
    ab.fromBufferAttribute(position,b).sub(root)
    ac.fromBufferAttribute(position,c).sub(root)
    const {x,y,z}=root.addScaledVector(ab,1/3).addScaledVector(ac,1/3)
    const leg=ease(-.03,-.38,y)*ease(-.57,-.48,z)
    const head=ease(.38,.65,z)*ease(.08,.4,y)
    comb.set(.55*x,-.17-.53*ease(.28,-.08,y),-1)
      .lerp(dir.set(.2*x,-1,z>0?.12:-.36),leg)
      .lerp(dir.set(2*x,y-.46,-.6),head)
      .lerp(dir.set(.1*x,-ease(-.89,-.66,z),-.66),ease(-.48,-.58,z))

    // Resolve the comb along the triangle edges, then apply the same
    // coefficients in UV space. The common determinant cancels in atan2.
    const dot=ab.dot(ac),p=ab.dot(comb),q=ac.dot(comb)
    const s=p*ac.lengthSq()-q*dot,t=q*ab.lengthSq()-p*dot
    const u=uv.getX(a)*size,v=uv.getY(a)*size
    const bu=uv.getX(b)*size-u,bv=uv.getY(b)*size-v
    const cu=uv.getX(c)*size-u,cv=uv.getY(c)*size-v
    const angle=Math.atan2(s*bv+t*cv,s*bu+t*cu)
    const count=Math.floor(Math.abs(bu*cv-bv*cu)*.11+random())
    for(let j=0;j<count;j++){
      const r=Math.sqrt(random()),f=r*random()
      let X=u+f*bu+(r-f)*cu,Y=v+f*bv+(r-f)*cv
      const tilt=angle+.48*(random()-.5),dx=Math.cos(tilt),dy=Math.sin(tilt)
      const wide=random()<.19,across=Math.abs(dx)>Math.abs(dy)?size:1
      const length=(5+7*random()+(wide?6:0))*(1-.36*head-.22*leg)
      const value=200*(random()-.5)
      for(let k=0;k<length;k++){
        if(X<1||Y<1||X>=size-1||Y>=size-1)break
        const pixel=Math.floor(X)+size*Math.floor(Y),w=value*(1-.8*k/length)
        field[pixel]+=w
        if(wide){field[pixel-across]+=.62*w;field[pixel+across]+=.62*w}
        X+=dx;Y+=dy
      }
    }
  }
  const pixels=new Uint8ClampedArray(2*field.length)
  for(let i=0;i<field.length;i++){
    pixels[2*i]=128+field[i]
    // Keep .91 * green above the lighting system's .82 rough-room cutoff.
    pixels[2*i+1]=Math.max(232,246-.17*field[i])
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),size,size,T.RGFormat)
  map.name='Poppy · short hair and roughness'
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4;map.needsUpdate=true
  return map
}

// Both fuzz and the room lighting clone the material. A prototype hook
// survives both copies and shares the standard roughness texture lookup.
class Shorthair extends T.MeshStandardMaterial{
  onBeforeCompile(shader){
    const varying='varying float vCoat;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCoat=1.-smoothstep(.72,.785,position.z)*smoothstep(.23,.29,position.y);`)
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      #if defined(USE_ROUGHNESSMAP) && defined(USE_MAP)
        // Check the original paint per pixel to keep the bib and socks
        // crisp. Grazing tips scatter incident light, even on the hair cards.
        float jacket=vCoat*(1.-smoothstep(.012,.055,max3(sampledDiffuseColor.rgb)));
        float grazing=1.-saturate(abs(dot(nonPerturbedNormal,normalize(vViewPosition))));
        float strand=texelRoughness.r-128./255.;
        diffuseColor.rgb*=1.+jacket*(.48+1.35*strand+.66*grazing*grazing);
        roughnessFactor=mix(roughness,roughnessFactor,jacket);
      #endif`)
  }
}

export function tuxedoCoat(asset){
  if(asset.m instanceof Shorthair)return asset
  undercoat(asset.geo.attributes)
  asset.m=new Shorthair().copy(asset.m)
  asset.m.roughnessMap=fibres(asset.geo)
  return asset
}
