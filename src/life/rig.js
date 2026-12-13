import * as T from 'three'
import {group} from '../kit.js'
import {seeded} from '../common/forms.js'

const loader=new T.TextureLoader()
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const ease=(a,b,t)=>T.MathUtils.smoothstep((t-a)/(b-a),0,1)
export const mix=(a,b,t)=>a+(b-a)*t
function texture(file,srgb=false){
  const map=loader.load('/life/'+file+'.jpg')
  map.name=file;map.flipY=false
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  if(srgb)map.colorSpace=T.SRGBColorSpace
  return map
}
export async function loadBody(file,roughness=.85){
  const skin=file==='wrists'
  const request=await fetch('/life/'+file+'.mesh')
  if(!request.ok)throw new Error('Missing figure '+file)
  const data=await request.arrayBuffer()
  const [n,k]=new Uint32Array(data,0,2)
  if(data.byteLength!==8+32*n+2*k)throw Error('Invalid life model')
  const inter=new T.InterleavedBuffer(new Float32Array(data,8,8*n),8)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.InterleavedBufferAttribute(inter,3,0))
  geo.setAttribute('uv',new T.InterleavedBufferAttribute(inter,2,3))
  geo.setAttribute('color',new T.InterleavedBufferAttribute(inter,3,5))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(data,8+32*n,k),1))
  geo.computeVertexNormals()
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness:0})
  if(!skin){
    m.map=texture(file,true);m.normalMap=texture(file+'-n')
    m.normalScale.set(.61,-.61)
  }
  if(file==='sweater'||skin)m.side=T.DoubleSide
  if(file==='poppy'){
    // Grey tuxedo markings. Retain the white bib and give the dark hair
    // a small diffuse floor so that it reads under the high-contrast lights.
    m.emissive.set(0x484b50);m.emissiveIntensity=.046
  }
  m.name=file
  return {geo,m}
}

// Anchors are expressed in the original bind space, with parent links. Rigging
// is deterministic. Up to four joints blend at every vertex, entirely on GPU.
export function rig(asset,anchors,binder,leader=null){
  const {geo,m}=asset
  const a=geo.attributes.position,indices=new Uint16Array(a.count*4),weights=new Float32Array(a.count*4)
  const bones={},ids={},rig=[],points={}
  for(const [key,[x,y,z,parent]] of Object.entries(anchors)){
    if(leader){
      ids[key]=leader.mesh.skeleton.bones.indexOf(leader.bones[key])
      if(ids[key]<0)throw Error('No shared joint for '+key)
      continue
    }
    const bone=new T.Bone()
    bone.name=key
    ids[key]=rig.length;rig.push(bone);bones[key]=bone
    points[key]=V(x,y,z)
    bone.position.copy(points[key])
    if(parent){
      bone.position.sub(points[parent])
      bones[parent].add(bone)
    }
    bone.userData.bind=bone.position.clone()
  }
  for(let i=0;i<a.count;i++){
    const w=binder(a.getX(i),a.getY(i),a.getZ(i))
    let j=0,total=0
    for(const name in w){
      if(!(w[name]>.00001))continue
      if(j>=4||ids[name]===undefined)throw Error('Bone weight '+name)
      indices[4*i+j]=ids[name];weights[4*i+j]=w[name]
      total+=w[name];j++
    }
    if(!j)throw Error('Unbound vertex')
    for(let h=0;h<j;h++)weights[4*i+h]/=total
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  const mesh=new T.SkinnedMesh(geo,m)
  for(const bone of rig)if(!bone.parent)mesh.add(bone)
  mesh.name=m.name;mesh.userData.noBake=true
  // Garments cut in the exact same rest space follow one skeleton. The
  // rigid transforms on the two skinned meshes have to be identical.
  if(leader)mesh.bind(leader.mesh.skeleton,leader.mesh.bindMatrix)
  else mesh.bind(new T.Skeleton(rig))
  geo.computeBoundingSphere();mesh.boundingSphere=geo.boundingSphere.clone()
  mesh.boundingSphere.radius*=1.35
  return {mesh,bones:leader?.bones??bones}
}

let shadeMap=null
export function contact(parent,x,y,z,w,d,opacity=.38,yaw=0){
  if(!shadeMap){
    const size=96,data=new Uint8Array(size*size*4)
    for(let s=0;s<size*size;s++){
      const a=(s%size+.5)/size*2-1,b=(Math.floor(s/size)+.5)/size*2-1
      const r=a*a+b*b
      data.set([255,255,255,Math.round(255*(1-ease(.06,1,r))*Math.exp(-r*2.2))],s*4)
    }
    shadeMap=new T.DataTexture(data,size,size,T.RGBAFormat)
    shadeMap.minFilter=shadeMap.magFilter=T.LinearFilter;shadeMap.needsUpdate=true
  }
  const material=new T.MeshBasicMaterial({map:shadeMap,color:0x130f13,transparent:true,opacity,depthWrite:false,toneMapped:false})
  const o=new T.Mesh(new T.PlaneGeometry(w,d),material)
  o.position.set(x,y,z);o.rotation.set(-Math.PI*.5,yaw,0,'YXZ')
  o.userData.noBake=true;o.renderOrder=1
  parent.add(o);return o
}

// Short tapered hair cards cut up the silhouette without a transparent shell.
// Their roots follow the same joints as the underlying skin.
export function fuzz(asset,count,scale=1){
  const {geo,m}=asset
  const random=seeded(count)
  const {position:p,normal:n,uv,color}=geo.attributes
  const ix=geo.index.array, area=[],q=V(),e=V(),b=V()
  let sum=0
  for(let k=0;k<ix.length;k+=3){
    q.fromBufferAttribute(p,ix[k])
    e.fromBufferAttribute(p,ix[k+1]).sub(q)
    b.fromBufferAttribute(p,ix[k+2]).sub(q)
    sum+=e.cross(b).length();area.push(sum)
  }
  const position=[],normal=[],tc=[],c=[]
  const mix3=(attr,j,r,s,t,a,b,d)=>attr.getComponent(a,j)*r+attr.getComponent(b,j)*s+attr.getComponent(d,j)*t
  for(let k=0;k<count;k++){
    const l=random()*sum
    let lo=0,hi=area.length-1
    while(hi>lo){let mid=(lo+hi)>>1;if(area[mid]<l)lo=mid+1;else hi=mid}
    const a=ix[lo*3],b=ix[lo*3+1],d=ix[lo*3+2]
    const R=Math.sqrt(random()),S=random()*R
    const f=(att,j)=>mix3(att,j,1-R,S,R-S,a,b,d)
    const x=f(p,0),y=f(p,1),z=f(p,2)
    if(m.name==='poppy'&&z>.79&&y>.3)continue
    const up=V(f(n,0),f(n,1),f(n,2)).normalize()
    const dir=V(.4*(random()-.5),-.26+.43*(random()-.5),-.4+.5*(random()-.5))
    dir.addScaledVector(up,-dir.dot(up)).addScaledVector(up,.37).normalize()
    const X=V(x,y,z).addScaledVector(up,-.003)
    const Y=X.clone().addScaledVector(dir,(.008+random()*.025)*scale)
    const width=V().crossVectors(up,dir).normalize().multiplyScalar(.0028*scale)
    position.push(...X.clone().add(width).toArray(),...X.sub(width).toArray(),...Y.toArray())
    const adj=.8+random()*.38
    for(let j=0;j<3;j++){
      normal.push(...up.toArray());tc.push(f(uv,0),f(uv,1))
      c.push(f(color,0)*adj,f(color,1)*adj,f(color,2)*adj)
    }
  }
  const g=new T.BufferGeometry()
  for(const [name,v,k]of [['position',position,3],['normal',normal,3],['uv',tc,2],['color',c,3]])
    g.setAttribute(name,new T.Float32BufferAttribute(v,k))
  const fur=m.clone()
  fur.name='Fur';fur.side=T.FrontSide;fur.normalMap=null
  return {geo:g,m:fur}
}
