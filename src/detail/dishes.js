import * as T from 'three'
import {group, mat} from '../kit.js'
import {sheet, signed, tau, turn} from '../common/forms.js'

const {sin, cos} = Math
const silver = mat('steel',{color:0xd5d5d2,roughness:.235,metalness:.91})
const polished = mat('chrome',{color:0xd8d8d6,roughness:.168,metalness:.93})

// Give the caps planar UVs instead of collapsing them onto one line of
// the sweep. Copy the perimeter normals for a continuous highlight.
function closeEnds(obj,n,vertical=true,includeBase=true) {
  const geo=obj.geometry, indices=Array.from(geo.index.array)
  const {position,normal,uv}=geo.attributes
  const points=Array.from(position.array), normals=Array.from(normal.array), tex=Array.from(uv.array)
  for(const sign of includeBase?[-1,1]:[1]){
    const row=sign<0?0:position.count-n-1, start=points.length/3
    for(let i=row;i<row+n;i++){
      const x=position.getX(i), y=position.getY(i), z=position.getZ(i)
      points.push(x,y,z)
      normals.push(normal.getX(i),normal.getY(i),normal.getZ(i))
      tex.push(sign*x,vertical?-z:y)
    }
    for(let i=1;i<n-1;i++){
      const k=start+i
      if(sign<0) indices.push(start,k+1,k)
      else indices.push(start,k,k+1)
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setIndex(indices)
}

// Each mug foot and each bead rests on a single flat facet between the
// last two stations of the pressed basin in sinkCounter.
function onSlope(g,name,x,z,yaw) {
  const side = Math.abs(x/.272)>Math.abs(z/.209)
  const dx = side?Math.sign(x)/.272:0, dz = side?0:Math.sign(z)/.209
  const y = -.233 + .015*(x*dx+z*dz-.138)/.767
  const base = group(g,name,x,y,z,yaw)
  const normal = new T.Vector3(-.015*dx/.767,1,-.015*dz/.767).normalize()
  base.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),normal))
  return base
}

function mug(g,color,r,h,reach) {
  const glaze = mat('porcelain',{color,roughness:.165})
  // Recessed underside, raised foot, eased heel, rounded lip and inner well.
  const profile = [
    [.016,.0022],[r-.016,.0022],[r-.014,.0016],[r-.013,.0003],
    [r-.012,0],[r-.009,0],[r-.008,.00055],[r-.007,.0026],
    [r-.0043,.0044],[r-.003,.008],[r-.002,.018],[r-.0003,h-.019],
    [r,h-.0022],[r-.00045,h-.0008],[r-.0013,h-.0001],[r-.0024,h],
    [r-.00345,h-.00065],[r-.004,h-.002],[r-.0044,h-.019],
    [r-.006,.019],[r-.0069,.014],[r-.009,.011],[r-.013,.0094],
    [r-.018,.009],[.015,.009]
  ]
  const n=36, body=turn(g,glaze,0,0,0,profile,n)
  // Bisect the profile tangents so long straight walls don't flatten the
  // highlight on either side of the narrow rolled lip.
  const normal = body.geometry.attributes.normal
  const segments = profile.slice(1).map(([x,y],i)=>
    new T.Vector2(y-profile[i][1],profile[i][0]-x).normalize())
  for(let j=0;j<profile.length;j++){
    const v = (segments[j-1]??segments[0]).clone().add(segments[j]??segments.at(-1)).normalize()
    for(let i=0;i<=n;i++) normal.setXYZ(j*(n+1)+i,v.x*sin(tau*i/n),v.y,v.x*cos(tau*i/n))
  }
  closeEnds(body,n)

  // A flattened grip widens into both joints. Sweep from heel to thumb rest.
  const path = new T.CatmullRomCurve3([
    [-.0044,.201],[.005,.208],[reach*.68,.281],[reach*.953,.415],
    [reach,.616],[reach*.87,.759],[reach*.53,.818],[.005,.818],[-.0027,.815]
  ].map(([x,y])=>new T.Vector3(r+x,h*y,0)))
  const length=path.getLength()
  sheet(g,glaze,12,22,(u,v)=>{
    const a=tau*u, p=path.getPointAt(v), t=path.getTangentAt(v)
    const flare=(2*v-1)**10, width=.0079+.0025*flare
    const d=(.0053+.0039*flare+.0008*v)*cos(a)
    return [p.x+t.y*d,p.y-t.x*d,-width*sin(a)]
  },.044,length,true)
}

// Cross sections run from the working end towards the butt. Columns give
// z, half width, centre height, half thickness, camber, lateral offset and
// taper. Both faces follow the camber, including the underside of the bowl.
function stamp(g,finish,rows,n=16) {
  const span = 2*Math.max(...rows.map(row=>row[1]))
  const obj = sheet(g,finish,n,rows.length-1,(u,v,i,j)=>{
    const [z,w,h,t,bend=0,offset=0,taper=0]=rows[j]
    const a=tau*(i%n)/n, x=cos(a), y=signed(sin(a),.48)
    return [offset+w*x,h+bend*x*x+t*y*(1+taper*x),z,u*span*2,z]
  },1,1,true)
  // Roll the shading normal around the cut ends of the metal.
  const normal=obj.geometry.attributes.normal, v=new T.Vector3()
  for(const end of [-1,1]) for(let i=0;i<=n;i++){
    const k=(end<0?0:normal.count-n-1)+i
    v.fromBufferAttribute(normal,k)
    v.z+=end
    v.normalize()
    normal.setXYZ(k,v.x,v.y,v.z)
  }
  closeEnds(obj,n,false)
}

// Slightly dished, flared handles with an oval end.
const handle = [
  [-.009,.0044,.009,.00105,-.00025],[.012,.005,.0085,.00115,-.00042],
  [.044,.0066,.0061,.0013,-.00065],[.071,.0081,.0029,.00135,-.00079],
  [.079,.00825,.0022,.00135,-.00076],[.084,.0079,.00195,.00126,-.00055],
  [.087,.0066,.00185,.00118,-.00038],[.089,.0042,.00189,.0011,-.00017],
  [.09,.0016,.00205,.00085],[.0902,.00055,.00208,.00045]
]

function spoon(g) {
  stamp(g,polished,[
    [-.097,.0018,.0109,.00032],[-.0965,.0058,.0103,.00052,.00068],
    [-.094,.011,.0081,.00062,.0028],[-.089,.016,.00495,.00066,.0058],
    [-.082,.0194,.00215,.00072,.0085],[-.074,.0206,.00085,.0008,.0097],
    [-.066,.0201,.00145,.0008,.009],[-.058,.018,.0032,.00078,.0074],
    [-.05,.0141,.0061,.00073,.0044],[-.044,.0096,.0086,.00076,.00183],
    [-.04,.0065,.00967,.00082,.00056],[-.036,.0048,.0101,.00091],
    [-.028,.00395,.00989,.001,-.0002],...handle
  ],24)
}

function fork(g) {
  stamp(g,silver,[
    [-.058,.0114,.0033,.00067],[-.0565,.01185,.0026,.0009,.00023],
    [-.051,.0117,.00138,.00096,.00055],[-.046,.01085,.00105,.001,.00071],
    [-.041,.0091,.002,.001,.00057],[-.035,.00575,.005,.001,.00025],
    [-.03,.00426,.00736,.001],[-.024,.0038,.0087,.001,-.00012],
    ...handle
  ])
  for(const tine of [-1.5,-.5,.5,1.5]){
    const x=tine*.006
    stamp(g,silver,[
      [-.095,.00038,.0104,.0003,0,x*1.05],[-.0942,.00073,.01035,.00044,0,x*1.05],
      [-.089,.0011,.01,.00052,0,x*1.04],[-.078,.00139,.0089,.00063,0,x*1.025],
      [-.067,.00165,.0064,.00072,0,x],[-.059,.00197,.00398,.00081,0,x],
      [-.056,.00243,.00251,.00053,0,x*.98]
    ],10)
  }
}

function tableKnife(g) {
  stamp(g,silver,[
    [-.109,.0009,.0017,.00031,0,-.0023],[-.1083,.0032,.00164,.00046,0,-.0023,.29],
    [-.105,.0062,.00154,.00055,0,-.002,.45],[-.098,.0085,.00135,.00063,0,-.0008,.56],
    [-.087,.00965,.00129,.00072,0,.0001,.58],[-.073,.00992,.00138,.00077,0,.00024,.57],
    [-.039,.0086,.00171,.00094,0,.00148,.56],[-.027,.00796,.0021,.00118,0,.00183,.45],
    [-.024,.00769,.00223,.00129,0,.00185,.41],[-.022,.0062,.00235,.00154,0,.00096,.25],
    [-.018,.00468,.00271,.00188],[-.014,.0044,.0031,.0021],
    [-.012,.00498,.00345,.00273],[.004,.0058,.0041,.00316],
    [.047,.00743,.00436,.00389],[.084,.00826,.00427,.00416],
    [.096,.00816,.00422,.00414],[.101,.0074,.00425,.00396],
    [.105,.0053,.00433,.00323],[.107,.0029,.0044,.00214],[.1075,.0011,.00452,.0011]
  ])
}

function beads(g) {
  const wet = mat('glass',{color:0xdce6e8,roughness:.068,opacity:.39})
  for(const [x,z,r] of [
    [-.06,-.077,.0028],[-.067,-.082,.0012],[-.041,-.113,.00165],
    [.009,-.06,.0021],[.013,-.065,.0011],[.088,.015,.00255]
  ]){
    const base = onSlope(g,'Water bead',x,z,.63)
    const bead = turn(base,wet,0,0,0,[
      [r,0],[r*.94,r*.19],[r*.75,r*.32],[r*.43,r*.402],[r*.18,r*.43]
    ],10)
    bead.scale.x=.84
    closeEnds(bead,10,true,false)
  }
}

export function dishes(g) {
  mug(onSlope(g,'Scarlet mug',-.18,.04,-.815),0xc41410,.043,.126,.03)
  mug(onSlope(g,'Midnight glaze',.06,.121,.48),0x111526,.045,.095,.032)
  // Each utensil bridges two facets. Fit pitch and roll to three contacts
  // under the head and handle with the mass centre inside their triangle.
  const knife=group(g,'Table knife',-.066,-.2264725,.034)
  knife.rotation.set(-.02344,.4,-.06956,'YXZ')
  tableKnife(knife)
  const serving=group(g,'Tablespoon',.128,-.2260552,-.022)
  serving.rotation.set(-.041482,.85,.047352,'YXZ')
  spoon(serving)
  const dinner=group(g,'Dinner fork',-.137,-.2242858,.094)
  dinner.rotation.set(-.054519,-.29,-.022692,'YXZ')
  fork(dinner)
  beads(g)
}
