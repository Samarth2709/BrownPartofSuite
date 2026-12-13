import * as T from 'three'
import {box, group, mat, mesh, pipe} from '../kit.js'
import {sheet} from '../common/forms.js'

// Longitudinal cuts in mm, from the compressed heel to the handle.
// X, underside, crown, half width, sideways drift of the contents.
const cuts=[
  [-235,40,62, 18,  5],[-232,26,76, 48,  6],[-226,14,86, 78,  8],
  [-216, 6,95,101,  8],[-204, 2,99,115,  8],[-191, 0,102,122, 7],
  [-177, 0,109,125, 5],[-164, 0,112,124, 3],[-152, 0,111,123, 2],
  [-139, 0,116,125, 0],[-123, 0,125,128, 0],[-106, 0,131,130,-1],
  [ -91, 0,132,131,-1],[ -77, 0,131,129,-2],[ -63, 0,134,128,-4],
  [ -49, 0,141,129,-5],[ -32, 0,150,131,-6],[ -14, 0,158,131,-8],
  [   3, 0,164,130,-9],[  16, 0,165,129,-10],[ 29, 0,162,128,-12],
  [  42, 0,159,126,-14],[ 55, 0,161,125,-15],[ 71, 0,164,124,-17],
  [  87, 0,163,122,-20],[102, 0,159,121,-24],[117, 0,153,120,-29],
  [ 130, 0,148,117,-33],[143, 0,142,114,-36],[156, 0,136,111,-39],
  [ 169, 1,131,106,-41],[182, 2,126,101,-43],[195, 4,120, 94,-45],
  [ 206, 9,114, 84,-46],[216,16,107, 71,-47],[224,27, 98, 56,-48],
  [ 229,40, 88, 38,-48],[232,54, 76, 17,-48]
]

// Around the section from the zip, down the exposed cheek and under the
// reinforced base. Closely spaced rows turn the welts back into the cloth.
// Fraction of width, fraction of height, dye/wear.
const panel=[
  [0, .967,.42],[.065,.97,.55],[.091,.998,1.35],[.157,1,1.08],
  [.28,.991,1],[.42,.968,1],[.55,.932,1],[.66,.886,1],[.75,.839,1],
  [.808,.794,1.1],[.819,.771,.58],[.852,.758,1.44],[.892,.715,1.04],
  [.928,.654,1],[.966,.574,1],[.983,.49,1],[.986,.408,1],[1,.327,1],
  [.991,.268,1.12],[.975,.237,.55],[.986,.214,.87],[.984,.159,.81],
  [.958,.098,.8],[.901,.045,.78],[.816,.012,.76],[.697,0,.72],[.39,0,.72]
]
const bell=t=>Math.exp(-t*t)
const tuck=t=>.48*bell(t+1.48)-bell(t)
const {sin,cos,min}=Math

function shell(g){
  const pos=[],uv=[],colors=[],indices=[],zip=[],hem=[[],[]]
  const n=panel.length*2-1
  let length=0
  for(let j=0;j<cuts.length;j++){
    const [x,base,h,w,shift]=cuts[j],a=pos.length/3
    if(j)length+=Math.hypot(x-cuts[j-1][0],h-cuts[j-1][2])
    const taper=min(1,w/104),rise=h-base
    let arc=0
    for(let i=0;i<=n;i++){
      const s=i<=n/2?1:-1,k=s===1?i:n-i
      const [r,v,dye]=panel[k],q=r*s,dy=rise*v
      // The cinches pull obliquely across the cover and peter out at
      // the zip. The side fabric gathers just above the stiffer base.
      const pleats=12*tuck((x+129+37*q)/16)*bell((q-.61)/.45)
        +9*tuck((x-79+53*q)/13)*bell((q-.65)/.37)
        +14*tuck((x-165-59*q)/17)*bell((q+.47)/.5)
        +8*tuck((x+72-76*q)/18)*bell((q+.58)/.36)
      const sag=10*tuck((v-.37-.12*sin(.019*x+1.4*s))/.084)
        +7*tuck((x+96*s-77*v)/18)+8*tuck((x-154*s+64*v)/20)
      const side=sag*bell((v-.51)/.27)+2.7*cos(x*.067+7*v+s)*sin(11*v)
      const y=base+dy+taper*v*v*(pleats+q*(6*sin(x*.026)-8)
        +2*sin(13*q+.049*x)+1.6*cos(21*q-.028*x))
      const z=shift+q*w+taper*(q*side+v*(5*sin(x*.037)+4*cos(x*.019)))
      const point=new T.Vector3(x,y,z).multiplyScalar(.001)
      if(!i)zip.push(point)
      if(k===19)hem[s>0?0:1].push(point)
      if(i)arc+=Math.hypot(point.y-pos.at(-2),point.z-pos.at(-1))
      pos.push(...point.toArray())
      uv.push(length*.001,arc)
      const rub=taper*(.18*bell((x+180)/29)+.15*bell((x-151)/36))*(1-v)
      const l=dye*(1+.048*sin(.057*x+q*6)+.032*cos(22*v-.093*x))+rub
      colors.push(l+rub*.23,l+rub*.1,l)
      if(j&&i){
        const b=a+i,c=b-n-1
        indices.push(c-1,c,b-1,b-1,c,b)
      }
    }
  }
  // Close the two small end faces. The duplicate vertices across the top
  // split the UVs but share a normal so the zipper has no lighting crack.
  const end=(cuts.length-1)*(n+1)
  for(const a of [0,end]){
    const mid=pos.length/3
    const [x,base,h,,shift]=cuts[a/(n+1)]
    pos.push(.001*x,.0005*(base+h),.001*shift)
    uv.push(uv[2*a]+(a ? .018 : -.018),uv[2*(a+n)]*.5)
    colors.push(.89,.89,.89)
    for(let i=a;i<a+n;i++){
      if(a)indices.push(mid,i,i+1)
      else indices.push(mid,i+1,i)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const normals=geo.attributes.normal
  for(let i=0;i<=end;i+=n+1){
    const v=new T.Vector3().fromBufferAttribute(normals,i)
      .add(new T.Vector3().fromBufferAttribute(normals,i+n)).normalize()
    for(const a of [i,i+n])normals.setXYZ(a,v.x,v.y,v.z)
  }
  mesh(g,mat('denim',{color:0x101018,roughness:.86,vertexColors:true}),geo).name='Faded twill and rolled gussets'
  const edge=[...hem[0],...hem[1].reverse(),hem[0][0]]
  pipe(g,mat('cotton',{color:0x1e1c21}),edge,.00165,78,5)
  return zip
}

function zipper(g,points){
  const path=new T.CatmullRomCurve3(points.slice(4,-4))
  const len=path.getLength()
  // A ribbed coil set in the valley between the two turned edges.
  sheet(g,mat('rubber',{color:0x38373b,roughness:.58}),3,144,(u,v,i,j)=>{
    const p=path.getPointAt(v)
    const lift=i===0||i===3 ? -.0025 : j%2 ? .0021 : .00125
    const stop=.003*(bell(v/.009)+bell((1-v)/.009))
    return [p.x,p.y+lift-stop,p.z+.0055*(u-.5)]
  },.0055,len).name='Zipper coil'
  const a=path.getPointAt(.69),b=path.getTangentAt(.69)
  const slider=group(g,'Gunmetal pull',a.x,a.y+.002,a.z,-Math.atan2(b.z,b.x))
  slider.rotation.z=Math.asin(b.y)
  const alloy=mat('steel',{color:0x656366,roughness:.45,metalness:.63})
  box(slider,alloy,0,0,0,.013,.004,.008,.0015,1)
  pipe(slider,alloy,[[-.004,.001,0],[-.003,.005,0],[.002,.005,0],[.004,.001,0]],.00125,7,5)
  const pull=group(slider,'Slotted tab',-.001,.003,0,2.73)
  pipe(pull,alloy,[[0,0,0],[.002,0,.0028],[.02,.001,.004],[.024,.001,0],
    [.02,.001,-.004],[.002,0,-.0028],[0,0,0]],.00125,15,5)
}

function handle(g){
  // Both ends feed one soft loop. The webbing turns edge-on
  // as it falls, lies flat on the floor, then curls back up behind the bag.
  const rail=new T.CatmullRomCurve3([
    [171,108,3],[193,129,6],[228,135,7],[261,126,9],[282,105,9],
    [297,61,6],[302,23,2],[301,6,-6],[297,1.8,-23],[282,1.8,-66],
    [265,3,-95],[247,21,-115],[239,65,-117],[222,102,-108],[196,99,-93]
  ].map(p=>new T.Vector3(...p).multiplyScalar(.001)))
  const section=[[-14,0],[-13,1],[-11,1.25],[-9,.94],[9,.94],[11,1.25],[13,1],
    [14,0],[13,-1],[9,-1],[-9,-1],[-13,-1]]
  const len=rail.getLength(),arc=[0]
  for(let i=1;i<=section.length;i++){
    const [x,y]=section[i%section.length],[a,b]=section[i-1]
    arc.push(arc[i-1]+Math.hypot(x-a,y-b)*.001)
  }
  const strap=mat('wool',{color:0x222227,roughness:.79,vertexColors:true})
  const colors=[]
  const loop=sheet(g,strap,section.length,36,(u,v,i)=>{
    const t=rail.getUtoTmapping(v),p=rail.getPoint(t),dir=rail.getTangent(t)
    const roll=(T.MathUtils.smoothstep(t,.18,.46)+T.MathUtils.smoothstep(t,.73,.96))*Math.PI/2
    const across=new T.Vector3(sin(roll),0,cos(roll))
    const up=new T.Vector3().crossVectors(across,dir).normalize()
    across.crossVectors(dir,up)
    const [w,d]=section[i%section.length]
    const fade=1+.28*bell((v-.57)/.16)
    const shade=Math.abs(w)===11 ? 1.55 : Math.abs(w)>11 ? .68 : 1
    colors.push(shade*fade,shade*fade,shade*fade)
    p.addScaledVector(across,w*.001).addScaledVector(up,d*.001)
    return [p.x,Math.max(.0003,p.y),p.z,arc[i],v*len]
  },.06,len,true)
  loop.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  loop.name='Folded carry loop'
}

export function smallBag(p,x,z){
  // Turn the low end toward the hall and tuck the loop toward the chair,
  // leaving space for the cat to step aside in the dining aisle.
  const g=group(p,'Soft bag and webbing',x,0,z,-.8)
  zipper(g,shell(g))
  handle(g)
  return g
}
