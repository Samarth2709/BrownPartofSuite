import * as T from 'three'
import {group, mat, mesh, rod, uv} from '../kit.js'
import {sheet, signed, slab, tau} from '../common/forms.js'

const {sin,cos}=Math
const clear=mat('glass',{color:0xb4bec3,opacity:.215,roughness:.095,metalness:.105})
const white=mat('plastic',{color:0xf1f0eb,roughness:.285})
const grip=mat('rubber',{color:0xb8b6ad,roughness:.53})
const rake=.065

// Separate the end faces from the wrapped UV seam and project in their
// own planes. Both the horizontal sections and handle sections span X.
function capEnds(geo,n) {
  const {position,normal,uv}=geo.attributes
  const pos=Array.from(position.array),norm=Array.from(normal.array)
  const tex=Array.from(uv.array),index=Array.from(geo.index.array)
  for(const start of [0,position.count-n-1]){
    const at=i=>new T.Vector3().fromBufferAttribute(position,start+i)
    const o=at(0),k=pos.length/3
    const axis=at(n/4).sub(o).cross(at(n/2).sub(o)).normalize()
    if(!start)axis.negate()
    for(let i=0;i<n;i++){
      const q=at(i)
      pos.push(q.x,q.y,q.z)
      norm.push(axis.x,axis.y,axis.z)
      tex.push(q.x,q.y*axis.z-q.z*axis.y)
      if(i>1){
        if(start)index.push(k,k+i-1,k+i)
        else index.push(k,k+i,k+i-1)
      }
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setIndex(index)
}

// Each row gives height, half width, half length, slope, nose and Z offset.
// Densify the oval near the pour lip. Keep the two faces of the clear wall
// in the same mesh, with the inner return wound toward the cavity.
function mould(p,name,m,rows,n) {
  const nose=rows.some(r=>r[4])
  const rings=rows.map(([y,w,d=w,tilt=0,lip=0,offset=0])=>{
    const ring=[]
    for(let i=0;i<n;i++){
      const phase=tau*i/n,a=phase+(nose ? .38*sin(phase) : 0)
      const z=offset+d*cos(a)-lip*Math.max(0,-cos(a))**44
      ring.push(new T.Vector3(w*sin(a),y-tilt*z,z))
    }
    return ring
  })
  const along=Array(n+1).fill(0),last=rows.length-1
  let around=0
  const body=sheet(p,m,n,last,(u,v,i,j)=>{
    const k=i%n,q=rings[j][k]
    if(j)along[i]+=q.distanceTo(rings[j-1][k])
    around=i?around+q.distanceTo(rings[j][i-1]):0
    return [q.x,q.y,q.z,around,along[i]]
  },1,1,true)
  body.name=name
  const geo=body.geometry,normal=geo.attributes.normal
  // Equal tangent weights keep the small bevels visible next to long walls.
  const du=new T.Vector3(),dv=new T.Vector3(),t=new T.Vector3()
  for(let j=1;j<last;j++)for(let i=0;i<=n;i++){
    const k=i%n,q=rings[j][k]
    du.subVectors(rings[j][(k+1)%n],rings[j][(k+n-1)%n])
    dv.subVectors(q,rings[j-1][k]).normalize()
    dv.add(t.subVectors(rings[j+1][k],q).normalize())
    du.cross(dv).normalize()
    normal.setXYZ(j*(n+1)+i,du.x,du.y,du.z)
  }
  capEnds(geo,n)
  return body
}

function vessel(g) {
  mould(g,'Clear jug with recessed foot and flared pour lip',clear,[
    [.0024,.050,.061],[.0024,.060,.070],[.0003,.064,.074],
    [0,.066,.076],[0,.068,.078],[.0014,.070,.080],[.005,.071,.081],
    [.013,.0712,.0812],[.091,.0718,.082],[.165,.074,.084],
    [.207,.076,.086,.032],[.225,.0775,.0875,rake,.005],
    [.237,.079,.089,rake,.0155],[.239,.079,.089,rake,.017],
    [.240,.078,.088,rake,.017],[.240,.0768,.0868,rake,.0166],
    [.239,.076,.086,rake,.016],[.236,.0759,.0859,rake,.014],
    [.225,.0745,.0845,rake,.004],[.207,.073,.083,.032],
    [.165,.071,.081],[.091,.0688,.079],[.014,.0682,.0782],
    [.010,.067,.077],[.008,.064,.074],[.008,.059,.069]
  ],40)

  // A curved meniscus and a thick clear heel give separate moving highlights.
  const water=mat('glass',{color:0xb7cccf,opacity:.205,roughness:.065,metalness:.04})
  mould(g,'Water and raised meniscus',water,[
    [.0082,.059,.069],[.0082,.0635,.0735],[.0103,.0667,.0767],
    [.014,.0678,.0778],[.084,.0682,.0784],
    [.0824,.067,.0772],[.082,.064,.074],[.082,.058,.068]
  ],32)
}

function filter(g) {
  const frost=mat('glass',{color:0xe2e3e1,opacity:.345,roughness:.235,metalness:.025})
  mould(g,'Translucent upper reservoir',frost,[
    [.133,.028],[.133,.035,.037],[.138,.051,.056],[.144,.061,.068],
    [.150,.064,.071],[.217,.070,.078,.04],[.234,.073,.081,rake],
    [.241,.073,.081,rake],[.241,.070,.078,rake],[.233,.070,.078,rake],
    [.152,.061,.068],[.146,.058,.065],[.139,.046,.050],
    [.136,.034,.036],[.136,.028]
  ],28)
  const resin=mat('plastic',{color:0xe1e2dd,roughness:.39})
  mould(g,'Filter cartridge and stepped socket',resin,[
    [.063,.018],[.063,.021],[.064,.023],[.067,.0245],[.076,.025],
    [.077,.024],[.079,.024],[.080,.025],[.119,.0265],
    [.120,.030],[.122,.031],[.127,.031],[.129,.0325],
    [.133,.0325],[.134,.031],[.134,.024]
  ],24)
  // A single set of outlet slits, centred on alternate cartridge facets.
  const pos=[],index=[],slots=new T.BufferGeometry()
  for(let i=0;i<12;i++){
    const a=tau*(i+.25)/12,k=i*4
    for(const [y,r] of [[.0685,.02456],[.0745,.02489]])for(const dx of [-.001,.001]){
      pos.push(r*sin(a)+dx*cos(a),y,r*cos(a)-dx*sin(a))
    }
    index.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  slots.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  slots.setIndex(index)
  mesh(g,mat('plastic',{color:0x777d7b,roughness:.56}),uv(slots)).name='Filter outlets'
}

function handle(g) {
  // Sweep from the low heel around both elbows to the underside of the lid.
  // Y, Z, tangent angle in the ZY plane, half width and half thickness.
  const rows=[
    [.086,.078,.08,.020,.011],[.087,.089,.10,.019,.010],
    [.090,.111,.21,.016,.0085],[.092,.117,.47,.016,.0085],
    [.096,.122,.88,.016,.0085],[.102,.125,1.23,.016,.009],
    [.110,.127,1.43,.0165,.009],[.143,.130,1.54,.017,.0095],
    [.181,.130,1.60,.0175,.010],[.201,.129,1.69,.018,.010],
    [.210,.127,1.95,.018,.010],[.217,.123,2.34,.0185,.010],
    [.222,.116,2.69,.019,.010],[.225,.107,2.95,.019,.0095],
    [.226,.096,3.09,.020,.009],[.226,.083,3.14,.022,.009]
  ]
  function section([y,z,a,w,r],s,c) {
    return [w*s,y-r*c*cos(a),z+r*c*sin(a)]
  }
  const shell=sheet(g,clear,16,rows.length-1,(u,v,i,j)=>
    section(rows[j],signed(sin(tau*u),.51),signed(cos(tau*u),.51)),
    .091,.217,true)
  shell.name='Clear moulded handle'
  capEnds(shell.geometry,16)

  // The soft insert follows only the outside of the grip, leaving clear rails.
  const pad=rows.slice(3,14)
  const insert=mat('rubber',{color:0xb8b6ad,roughness:.53,side:T.DoubleSide})
  sheet(g,insert,10,pad.length-1,(u,v,i,j)=>{
    const a=(u-.5)*2.06,scale=j===0||j===pad.length-1 ? .78 : 1
    const s=scale*signed(sin(a),.56)
    const c=(1-Math.abs(s)**(2/.51))**(.51/2)
    return section(pad[j],s,c-.016+.16*sin(Math.PI*u)*Math.min(1,j,pad.length-1-j))
  },.034,.166).name='Stone grey grip'
}

function lid(g) {
  mould(g,'Sloping white lid with inset refill seat',white,[
    [.2397,.047,.051,rake],[.2397,.077,.087,rake],
    [.2407,.0795,.0895,rake,.001],[.242,.080,.090,rake,.002],
    [.245,.080,.090,rake,.002],[.2465,.079,.089,rake,.001],
    [.247,.076,.086,rake],[.247,.069,.077,rake],
    [.244,.055,.056,rake,0,.013],[.2435,.049,.049,rake,0,.016],
    [.242,.048,.048,rake,0,.016],[.242,.041,.041,rake,0,.016]
  ],40)
  mould(g,'Recessed circular refill flap',white,[
    [.2418,.041,.041,rake,0,.016],[.2418,.045,.045,rake,0,.016],
    [.2426,.046,.046,rake,0,.016],[.244,.046,.046,rake,0,.016],
    [.2447,.045,.045,rake,0,.016],[.2449,.042,.042,rake,0,.016],
    [.2449,.033,.033,rake,0,.016]
  ],32)
  const latch=group(g,'Hinged thumb catch',0,.238,.090)
  latch.rotation.x=.152
  slab(latch,white,0,-.003,.005,.041,.008,.052,.008,.0015,3)
  slab(latch,grip,0,.001,.005,.028,.002,.045,.005,.0006,2)
  slab(latch,white,0,.003,.005,.024,.004,.043,.004,.0012,3)
  rod(latch,white,-.019,.001,-.011,.019,.001,-.011,.003,.003,10)
}

export function pitcher(p,x,z) {
  const g=group(p,'Clear filter pitcher',x,0,z,-1.10)
  vessel(g)
  filter(g)
  handle(g)
  lid(g)
  return g
}
