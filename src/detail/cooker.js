import * as T from 'three'
import {group, mat, box, pipe, rod, ball} from '../kit.js'
import {turn, sheet, disc, slab, pi, tau} from '../common/forms.js'

const {sin,cos,atan2} = Math
const enamel = mat('blackMetal',{color:0x18191c,roughness:.255,metalness:.13})
const resin = mat('plastic',{color:0x1b1c20,roughness:.315})
const satin = mat('aluminum',{color:0xd8d7d0,roughness:.32,metalness:.77})
const polished = mat('chrome',{roughness:.185})

// A row ending at a point only needs one triangle per sector.
function fans(geo,n,start,end) {
  if(!start && !end) return
  const index=geo.index.array, keep=[]
  for(let i=0;i<index.length;i+=3){
    if(start && i<n*6 && i%6===0) continue
    if(end && i>=index.length-n*6 && i%6===3) continue
    keep.push(index[i],index[i+1],index[i+2])
  }
  geo.setIndex(keep)
}

// Give long straight sections and small edge radii equal weight at each
// tangent so the brushed highlights flow around the rim.
function spun(p,m,profile,n) {
  const item=turn(p,m,0,0,0,profile,n)
  const geo=item.geometry, {position,normal}=geo.attributes
  const slope=profile.slice(1).map(([r,y],i)=>atan2(y-profile[i][1],r-profile[i][0]))
  for(let j=0;j<profile.length;j++){
    const [r,y]=profile[j], a=slope[j-1]??slope[0], b=slope[j]??a
    const angle=a+.5*atan2(sin(b-a),cos(b-a))
    for(let i=0;i<=n;i++){
      const k=j*(n+1)+i, t=tau*i/n
      if(!r){
        position.setXYZ(k,0,y,0)
        normal.setXYZ(k,0,j?1:-1,0)
      } else normal.setXYZ(k,sin(t)*sin(angle),-cos(angle),cos(t)*sin(angle))
    }
  }
  fans(geo,n,!profile[0][0],!profile.at(-1)[0])
  return item
}

// Longitudinal sections of the side grips, spoon stem and rice paddle.
function sweep(p,m,rows,n,width,point) {
  const geo=sheet(p,m,n,rows.length-1,(u,v,i,j)=>point(rows[j],tau*u),
    width,rows.at(-1)[0]-rows[0][0],true).geometry
  const normal=geo.attributes.normal
  for(let j=0;j<rows.length;j++){
    const k=j*(n+1)
    if(!rows[j][1]){
      for(let i=0;i<=n;i++) normal.setXYZ(k+i,0,0,j?1:-1)
    } else if(n%4===0){
      // Thin edges have larger neighbouring faces on the two flat sides.
      // Set the normals here directly from the silhouette.
      const a=rows[j-1]??rows[j], b=rows[j+1]??rows[j]
      const angle=atan2(a[1]-b[1],b[0]-a[0])
      normal.setXYZ(k+n/4,cos(angle),0,sin(angle))
      normal.setXYZ(k+3*n/4,-cos(angle),0,sin(angle))
    }
  }
  fans(geo,n,!rows[0][1],!rows.at(-1)[1])
}

function housing(p) {
  for(const x of [-.049,.049]) for(const z of [-.049,.049])
    disc(p,'rubber',x,0,z,.008,.0065,10,.0095)
  spun(p,resin,[
    [0,.006],[.077,.006],[.083,.007],[.087,.009],[.089,.013],
    [.089,.0185],[.088,.0195],[.087,.0195],[.087,.021]
  ],32)
  spun(p,enamel,[
    [.086,.0205],[.089,.0205],[.091,.022],[.092,.026],[.0925,.033],
    [.095,.116],[.096,.119],[.0978,.121],[.098,.124],[.097,.125],[.093,.125]
  ],48)

  // Rounded moulded ears with a thicker lip for the fingertips underneath.
  for(const side of [-1,1]){
    const ear=group(p,'Side grip',0,.095,0,side*pi/2)
    const rows=[ // distance from centre, half width, underside, crown
      [.088,.031,-.013,.011],[.096,.032,-.012,.011],[.104,.031,-.006,.012],
      [.11,.029,-.005,.013],[.116,.026,-.005,.014],[.12,.021,-.003,.014],
      [.122,.015,.001,.013],[.123,.008,.005,.011],[.1233,0,.0075,.0075]
    ]
    const rounded=x=>Math.sign(x)*Math.abs(x)**.58
    sweep(ear,resin,rows,16,.15,([z,w,lo,hi],a)=>{
      return [w*rounded(sin(a)),(lo+hi-(hi-lo)*rounded(cos(a)))/2,z]
    })
  }
}

function control(p) {
  const g=group(p,'Mechanical switch and indicator lenses',0,.066,.095)
  const panel=(m,y,z,w,h,d,r,b)=>slab(g,m,0,y,z,w,d,h,r,b,4).rotateX(pi/2)
  panel(resin,0,0,.057,.078,.016,.012,.002)
  panel(mat('steel',{color:0x716e67,metalness:.52}),.001,.008,.047,.067,.002,.008,.0006)
  panel('black',-.012,.009,.019,.034,.002,.004,.0005)
  box(g,resin,0,-.009,.011,.013,.021,.006,.002,1).rotation.x=.32
  box(g,resin,0,-.001,.017,.027,.007,.013,.0028,2).rotation.x=.1
  for(const side of [-1,1]){
    const x=.0105*side
    rod(g,'black',x,.018,.0088,x,.018,.0108,.0048,.0042,14)
    ball(g,mat(side<0?0x7f291d:0xad702d,{roughness:.23}),x,.018,.0105,.0034,.0034,.0016,10)
    box(g,0xe3dcd1,x,.025,.0092,.01,.0014,.0005)
  }
}

function lid(p) {
  // The broad satin return belongs to the liner. The separate glass lid
  // sits just inside it, with a very narrow bright crimp around the edge.
  spun(p,satin,[
    [.093,.1245],[.097,.125],[.102,.1275],[.104,.1295],[.104,.131],
    [.103,.132],[.101,.1324],[.092,.131],[.089,.129],[.087,.125],
    [.085,.115],[.078,.108],[.066,.106],[0,.106]
  ],48)
  spun(p,polished,[
    [.086,.126],[.091,.1305],[.092,.132],[.092,.134],
    [.091,.1354],[.089,.1356],[.087,.135]
  ],48)
  const glass=mat('glass',{color:0xc5c9c1,opacity:.42,roughness:.19})
  spun(p,glass,[
    [.089,.134],[.086,.137],[.077,.1415],[.06,.147],
    [.041,.151],[.021,.153],[0,.1535]
  ],48)
  const vent=group(p,'Steam vent',.008,.147,.058)
  vent.rotation.x=.24
  spun(vent,polished,[
    [.004,-.002],[.0056,0],[.0052,.0014],[.0034,.002],[.0026,.001],[.0026,-.002]
  ],16)
  disc(vent,'black',0,-.002,0,.0031,.002,12)
  disc(p,'rubber',0,.1505,0,.029,.002,28)
  spun(p,resin,[
    [.029,.1523],[.030,.1534],[.029,.155],[.024,.157],[.015,.1582],
    [.012,.16],[.011,.165],[.012,.169],[.018,.172],[.019,.174],
    [.019,.178],[.017,.181],[.012,.182],[0,.1825]
  ],28)
}

function cord(p){
  const cable=mat('rubber',{color:0x191a1c,roughness:.54})
  const socket=group(p,'Strain relief',.078,.023,-.041,2.06)
  box(socket,resin,0,0,0,.023,.016,.013,.003,1)
  rod(socket,cable,0,0,.006,0,-.002,.014,.006,.004,10)
  pipe(p,cable,[
    [.089,.021,-.047],[.098,.018,-.05],[.105,.01,-.04],[.105,.0043,-.022],
    [.104,.0033,-.004],[.102,.0031,.024],[.096,.0031,.065],[.076,.0031,.095],
    [.036,.0031,.112],[.018,.0031,.132],[.027,.0031,.146],[.054,.0031,.142],
    [.084,.0031,.123],[.097,.0034,.104],[.103,.0047,.088],[.099,.01,.067],
    [.088,.011,.059],[.077,.007,.068],[.068,.01,.093],[.062,.0099,.121],
    [.063,.01,.138],[.076,.007,.169]
  ],.0031,50,8)
  const plug=group(p,'Loose plug',.076,.007,.169,.49)
  rod(plug,cable,0,0,-.002,0,0,.011,.0045,.006,10)
  box(plug,cable,0,.0005,.021,.023,.015,.025,.0038,2)
  for(const x of [-.00635,.00635])
    box(plug,'brass',x,.0005,.041,.0016,.0064,.016,.0006,1)
}

function utensil(p,m,rows,n){
  sweep(p,m,rows,n,.07,([z,w,y,t,dish=0],a)=>{
    return [w*sin(a),y-t*cos(a)+dish*sin(a)**2,z]
  })
}

function cutlery(g) {
  const spoon=group(g,'Teaspoon',0,0,0,-2.66)
  const head=spun(spoon,polished,[
    [0,.009],[.006,.00925],[.012,.011],[.016,.015],[.017,.018],
    [.0165,.0186],[.0157,.0182],[.014,.015],[.011,.0126],[.006,.0105],[0,.0105]
  ],20)
  head.scale.z=1.49
  utensil(spoon,polished,[
    [.021,0,.015,0],[.022,.003,.0158,.001],[.025,.0045,.018,.0015],[.031,.0038,.022,.0015],
    [.048,.0034,.03705,.0014],[.062,.0037,.04905,.00135],[.082,.0041,.064,.0012],
    [.109,.0065,.081,.0012],[.121,.007,.086,.0012],[.126,.005,.087,.001],
    [.128,0,.087,0]
  ],10)
  // The pale rice paddle bridges the two near-side points of the rim.
  const paddle=group(g,'Rice paddle',0,.047,.014,1.41)
  utensil(paddle,'plastic',[
    [-.064,0,.0015,0],[-.062,.009,.0014,.0014,.001],
    [-.056,.017,.0016,.0016,.002],[-.046,.023,.0015,.0015,.003],
    [-.028,.024,.0015,.0015,.003],[-.013,.021,.0015,.0015,.002],
    [.002,.014,.0015,.0015,.001],[.012,.009,.002,.002],
    [.024,.007,.0026,.0026],[.067,.009,.0026,.0026],[.08,.0095,.003,.0026],
    [.086,.007,.0035,.002],[.088,0,.004,0]
  ],16)
}

// Tiny red and olive marks on the outside only. The texture uses the
// profile's arc length, so the glaze above the lip stays unprinted.
let glaze
function bowlGlaze(){
  if(glaze) return glaze
  const data=new Uint8Array(128*64*4).fill(255)
  for(let j=0;j<64;j++) for(let i=0;i<128;i++){
    const x=(i-64)*.78, y=(j-32)*.8, offset=4*(128*j+i)
    const ellipse=(cx,cy,w,h,a)=>{
      const dx=x-cx, dy=y-cy
      return ((dx*cos(a)+dy*sin(a))/w)**2+((dx*sin(a)-dy*cos(a))/h)**2<1
    }
    if(ellipse(-4,-1,8,.55,.58)||ellipse(-8,1,5,1.8,.04)||ellipse(-5,-4,4.5,1.7,.8))
      data.set([113,128,90],offset)
    if(ellipse(1,3,4.8,2.7,-.6)||ellipse(5,4,4,2.4,1)||ellipse(4,0,3.9,2.1,.1))
      data.set([187,78,73],offset)
    if(ellipse(2,2,1.5,1.4,0)) data.set([230,181,97],offset)
  }
  const map=new T.DataTexture(data,128,64)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  map.repeat.set(4/(tau*.0635),1/.0512)
  map.offset.set(.73,.5-.071/.0512)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  glaze=mat('porcelain',{color:0xf5f0e3,map})
  return glaze
}

function bowl(g) {
  const dish=group(g,'Porcelain bowl and utensils',.455,0,-.1095)
  spun(dish,bowlGlaze(),[
    [0,.0035],[.025,.0035],[.026,.0008],[.027,0],[.029,0],[.03,.001],
    [.031,.005],[.042,.011],[.051,.019],[.058,.029],[.062,.039],
    [.0635,.045],[.063,.0465],[.0615,.047],[.0602,.046],[.059,.04],
    [.056,.031],[.049,.0215],[.04,.014],[.03,.01],[.021,.009],[0,.009]
  ],36)
  cutlery(dish)
}

export function cooker(g){
  // Nest the cooker against the backsplash, with the bowl diagonally
  // forward of the switch and the cord in the strip beside the wall.
  const base=group(g,'Rice cooker and lid',.563,0,-.245)
  const pot=group(base,'Black enamel cooker',0,0,0,-.825)
  housing(pot)
  control(pot)
  lid(pot)
  cord(base)
  bowl(g)
}
