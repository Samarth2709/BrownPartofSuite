import {
  DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace
} from 'three'
import { block, group, mat } from '../../kit.js'
import { disc, pi, sheet, tau } from '../../common/forms.js'
import { cloth } from './finishes.js'

const { sin, cos, hypot, min, max, tanh } = Math

function repeat(name, n, size, sample) {
  const pixels = new Uint8Array(4*n*n)
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const [r,g,b] = sample(x,y)
    pixels.set([r,g,b,255],4*(n*y+x))
  }
  const t = new DataTexture(pixels,n,n)
  t.name = name
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(1/size,1/size)
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

// Crossed net filaments resolve into a thin veil at room distances.
const net = repeat('Diamond mesh',32,.0032,(x,y)=>{
  const strand = d => min(1,max(0,4.1-Math.abs((d+48)%32-16)))
  const a = max(strand(x+y),strand(x-y))
  return [255,255*a,255]
})
function gauze(opacity) {
  return mat('cotton',{name:'White polyester mesh',color:0xfaf9f5,
    side:DoubleSide,alphaMap:net,transparent:true,opacity,depthWrite:false})
}

// Warp and weft colours for the blue flannel. A diagonal two-over-two
// twill crosses the thin pinstripes within the wider navy and milk checks.
function yarn(i) {
  if(i<23) return [231,236,238]
  if(i<44) return [49,57,73]
  if(i<64) return [139,171,196]
  if(i<82) return [53,69,94]
  if(i<96) return [66,97,168]
  if(i<109) return [214,225,236]
  return i%5<2 ? [124,141,160] : [43,57,78]
}
const plaid = repeat('Blue and ivory flannel',128,.124,(x,y)=>{
  const a=yarn(x), b=yarn(y), t=(x+y)%4<2 ? .68 : .32
  return a.map((c,i)=>c*t+b[i]*(1-t))
})
plaid.colorSpace = SRGBColorSpace

// The two hoops tension the side net. The intervening cloth puckers
// between the spring windings and bows under the packed laundry.
function wall(a,y,dr=0) {
  const k = sin(pi*y/.49)
  const r = .219 + dr + .0014*sin(3*a+.4)
    + k*(.0022*cos(5*a-8*y)+.0018*sin(9*a+14*y)+.0012*cos(14*a-31*y))
  return [r*sin(a), y, r*cos(a)]
}

function basket(g, tape) {
  sheet(g,gauze(.65),48,14,(u,v)=>{
    const a=tau*u, y=.012+.458*v
    const slack=sin(pi*v)*sin(2*a+13*y)
    return [...wall(a,y,-.0009+.0015*slack),1.376*u+.004*slack,y]
  },1,1,true).name='Fine sprung mesh wall'

  const casing = (name,section) => {
    sheet(g,tape,48,section.length-1,(u,v,i,j)=>{
      const [dr,y]=section[j], a=tau*u
      const curl=y>.45 ? .0017*sin(4*a+.4)+.0008*sin(13*a)-.0025 : 0
      return [...wall(a,y+curl,dr),u*1.376,v*.08]
    },1,1,true).name=name
  }
  casing('Turned lip with a rolled outer welt',[
    [0,.462],[.004,.464],[.006,.477],[.005,.482],[.002,.484],
    [.004,.488],[.001,.490],[-.023,.489],[-.028,.486],
    [-.028,.482],[-.024,.481],[-.003,.478],[0,.462]
  ])
  casing('Lower spring pocket',[
    [-.011,0],[.001,0],[.005,.003],[.005,.015],
    [.002,.020],[-.003,.020],[-.011,0]
  ])
  disc(g,cloth(0xdad7d0,'canvas'),0,.0005,0,.213,.004,48).name='Reinforced fabric base'

  // The white tape is one continuous helix. Its two ends tuck inside the cuffs.
  const binding=[[-.003,-.009],[.002,-.010],[.005,-.008],[.005,.008],
    [.002,.010],[-.003,.009],[-.003,-.009]]
  sheet(g,tape,128,6,(u,v,i,j)=>{
    const [dr,dy]=binding[j],a=tau*2.57*u-.78
    const y=.013+.459*u+.0029*sin(3*a)+.001*sin(7*a)
    const end=min(1,.37+68*min(u,1-u))
    return [...wall(a,y+dy*end,dr*end),u*3.57,v*.05]
  }).name='Cloth sleeve around the spiral spring'

  const webbing=cloth(0xeee8dc,'canvas')
  for(const side of [0,pi]) {
    sheet(g,webbing,16,6,(u,v,i,j)=>{
      const [dr,dy]=binding[j], s=sin(pi*u)
      const a=side+.72*(u-.5), y=.474-.056*s-.006*sin(tau*u+side)*s
      return [...wall(a,y+dy,.002+dr*.46+.036*s**.68+.002*sin(13*u)*s),.207*u,.05*v]
    }).name='Drooping webbing handle'
  }
  const satin=mat('cotton',{color:0xfffefa,side:DoubleSide,roughness:.74})
  for(const side of [-1,1]) {
    sheet(g,satin,2,24,(u,v)=>{
      const y=.01+.462*v
      const a=side*pi/2+.037*(u-.5)+.017*sin(7*v)+.015*sin(31*v)+.011*sin(56*v)
      return [...wall(a,y,.0018+.001*sin(pi*u)),.008*u,y]
    }).name='Lapped net seam'
  }
  sheet(g,satin,7,5,(u,v)=>{
    const s=u-.5, bow=.005*sin(6*u+v)*v
    return [-.210+.015*v+.003*sin(5*v)+bow,.483-.045*v+.004*s*v,
      .058*s+.005*v,.058*u,.045*v]
  }).name='Curled care tab inside the rim'
}

// Close the small tucked ends of each loft. The first and last vertex
// of a row share a position but have different texture coordinates.
function tucked(mesh,n,k,name,vertical=false) {
  const geo=mesh.geometry, tris=Array.from(geo.index.array), end=k*(n+1)
  for(let i=1;i<n-1;i++) {
    tris.push(0,i+1,i,end,end+i,end+i+1)
  }
  // Flatten the ends where they tuck under the next layer.
  for(let i=0;i<=n;i++) {
    geo.attributes.normal.setXYZ(i,vertical?0:-1,vertical?-1:0,0)
    geo.attributes.normal.setXYZ(end+i,vertical?0:1,vertical?1:0,0)
  }
  geo.setIndex(tris)
  mesh.name=name
}

function packed(g,name,material,bottom,top,phase) {
  const shape=[[.01,0],[.16,0],[.195,.04],[.204,.17],[.199,.31],
    [.205,.47],[.206,.68],[.199,.84],[.179,.97],[.116,1],[.01,1]]
  tucked(sheet(g,material,28,10,(u,v,i,j)=>{
    const [r,s]=shape[j],a=u*tau
    const sweep=sin(a+phase+s)+.46*sin(3*a+phase-2*s)+.23*cos(8*a+6*s)
    const pleat=sin(6*a-7*v+phase)+.57*cos(10*a+5*v)+.5*sin(19*v-2*a)
    const radius=r<.02 ? r : min(.210,r*(1+.026*pleat+.018*sin(2*a+phase)))
    const y=bottom+(top-bottom)*s+(r<.02?0:bottom<.01?s:1)*r*(.075*sweep+.033*pleat)
    return [radius*sin(a),y,radius*cos(a),1.27*u,y+.26*v]
  },1,1,true),28,10,name,true)
}

// Cross sections run from the tucked end to the loose fold. Each station
// controls x, height, z, half width, half thickness and roll in radians.
function garment(g,name,m,knots,phase,n=20,steps=2) {
  const k=(knots.length-1)*steps
  const rows=[]
  let length=0
  for(let j=0;j<=k;j++) {
    const i=min(knots.length-2,Math.floor(j/steps)), t=j/steps-i
    const a=knots[max(i-1,0)], b=knots[i], c=knots[i+1], d=knots[i+2]||c
    const row=b.map((val,l)=>val+(c[l]-val)*t*t*(3-2*t)
      +.5*t*(1-t)*((1-t)*(c[l]-a[l])+t*(b[l]-d[l])))
    if(j) {
      const prev=rows[j-1]
      length+=hypot(row[0]-prev[0],row[1]-prev[1],row[2]-prev[2])
    }
    row.push(length)
    rows.push(row)
  }
  const span=pi*max(...knots.map(r=>r[3]+r[4]))
  const surface=sheet(g,m,n,k,(u,v,i,j)=>{
    const [x,y,z,w,h,roll,s]=rows[j], a=pi+u*tau
    const b=sin(a), c=cos(a), ease=sin(pi*v)**.45
    const gather=sin(4*a+phase+8*v)+.54*sin(7*a-9*v)+.45*cos(3*a+17*v+phase)
    const tuck=(b-.43*cos(9*v+phase)-.18*sin(4*v))/.21
    const pinch=max(0,c)*(1-1.7*tuck*tuck)*Math.exp(-tuck*tuck)
    const across=w*b*(1+ease*(.066*gather+.036*cos(5*a+13*v)))
    const lift=h*(c+ease*(.105*gather+.07*cos(17*v+2*a)-.46*pinch))
    const px=x+.0015*ease*sin(2*a+7*v+phase)
    const py=y+lift*cos(roll)-across*sin(roll)
    const pz=z+across*cos(roll)+lift*sin(roll)
    // The outside folds flatten against the net, leaving a little air
    // between the garments and the moving spring.
    const r=hypot(px,pz)
    const scale=r>.19 ? (.19+.020*tanh((r-.19)/.020))/r : 1
    return [px*scale,py,pz*scale,span*u+.014*sin(7*v+phase),s+.008*ease*sin(a+v*9)]
  },1,1,true)
  tucked(surface,n,k,name)
}

function laundry(g) {
  packed(g,'Compressed navy trousers',cloth(0x272c3a),.0042,.131,.2)
  packed(g,'Folded graphite jersey',cloth(0x3f4149,'knit'),.097,.238,2)
  const ivory=cloth(0xf1efe9,'fleece'), dark=cloth(0x19191f)
  garment(g,'Bunched ivory sweatshirt',ivory,[
    [-.208,.246,-.042,.019,.010, .1],[-.181,.279,-.060,.063,.064, .2],
    [-.121,.283,-.088,.091,.080,.21],[-.070,.294,-.082,.102,.078, .31],
    [ .003,.288,-.071,.124,.079, .2],[ .055,.290,-.082,.106,.074,-.1],
    [ .128,.299,-.077,.093,.078, .2],[ .182,.283,-.069,.056,.054, .3],
    [ .206,.260,-.046,.022,.012, .2]
  ],1.1,26)
  garment(g,'Turned fleece sleeve',ivory,[
    [-.148,.325,-.096,.012,.010,-.2],[-.116,.335,-.113,.046,.032,-.3],
    [-.051,.328,-.135,.056,.041,-.6],[ .004,.331,-.146,.048,.035,-.3],
    [ .048,.326,-.139,.054,.028, .1],[ .085,.301,-.135,.045,.025, .6],
    [ .117,.289,-.108,.014,.013, .8]
  ],4.6)
  garment(g,'Heather blue knit',cloth(0x8e9ba9,'knit'),[
    [-.205,.224,.058,.012,.011, .1],[-.174,.254,.064,.071,.046, .2],
    [-.115,.249,.092,.068,.050,-.1],[-.071,.245,.088,.051,.035,-.3],
    [-.042,.227,.061,.012,.009,-.4]
  ],2.2,18)
  garment(g,'Wine coloured fold',cloth(0x583840),[
    [-.147,.235,.078,.016,.012,0],[-.109,.259,.098,.037,.027,.24],
    [-.072,.256,.093,.054,.043,.32],[-.038,.271,.096,.046,.035,.12],
    [ .018,.242,.089,.052,.033,.04],[ .053,.229,.061,.012,.011,0]
  ],.4,18)
  garment(g,'Black jersey at the far side',dark,[
    [-.151,.220,.138,.015,.012,.2],[-.105,.231,.154,.040,.029,-.1],
    [-.011,.243,.169,.045,.041,.3],[ .047,.249,.152,.079,.057,.45],
    [ .103,.264,.122,.093,.062,.2],[ .159,.257,.072,.069,.057,.1],
    [ .19,.233,.059,.019,.012,.1]
  ],2.7)
  garment(g,'White sock',cloth(0xe9e7df),[
    [-.125,.245,.134,.009,.009,0],[-.083,.260,.151,.028,.021,.1],
    [-.028,.273,.153,.025,.024,.28],[.016,.259,.131,.021,.038,.41],
    [.044,.247,.124,.009,.009,.1]
  ],3.4,16)
  garment(g,'Rolled charcoal sock',cloth(0x313139,'knit'),[
    [-.045,.270,.113,.012,.008,0],[-.009,.286,.121,.032,.027,.1],
    [.022,.290,.122,.038,.035,.6],[.050,.295,.113,.046,.036,.41],
    [.097,.273,.088,.034,.029,.1],[.131,.249,.072,.009,.011,.1]
  ],5.2,18)

  const flannel=mat('cotton',{name:'Blue plaid cotton',map:plaid,color:0xffffff,
    roughness:.96,userData:{bakeColor:0x818fa5}})
  garment(g,'Twisted blue plaid shirt',flannel,[
    [-.181,.299,.004,.011,.010,-.2],[-.158,.327,.003,.031,.040,-.5],
    [-.135,.342,.002,.048,.046,-.3],[-.096,.346,.002,.056,.044,-.2],
    [-.054,.354,-.012,.056,.044,.06],[-.015,.362,-.013,.048,.043,.47],
    [ .010,.355,.003,.042,.031,.73],[ .035,.344,-.011,.057,.051,.35],
    [ .062,.351,-.008,.074,.065,-.4],[ .105,.346,-.003,.082,.059,-.6],
    [ .143,.340,.001,.073,.056,-.2],[ .171,.315,.014,.059,.050,.3],
    [ .193,.282,.013,.022,.012,.1]
  ],3.1,36,3)
  garment(g,'Folded flannel cuff',flannel,[
    [-.014,.373,-.042,.010,.008,-.3],[ .012,.389,-.038,.032,.030,-.1],
    [ .037,.393,-.042,.034,.040,.21],[ .066,.389,-.040,.037,.031,.5],
    [ .096,.374,-.052,.042,.033,.68],[ .123,.366,-.055,.045,.037,.35],
    [ .153,.367,-.049,.037,.038,-.2],[ .174,.344,-.049,.028,.033,-.4],
    [ .187,.331,-.045,.009,.008,-.1]
  ],.9,30,3)
}

function lid(g,tape) {
  const cover=group(g,'Open spring lid',.245,.278,0)
  // The hinge holds the upper edge against the rim. The free edge
  // kicks out and the net sags away from the binding down the middle.
  function point(y,z,h=0) {
    const bend=.011*(z/.21)**2-.081*y+.003*sin(23*z+9*y)
    const slack=max(0,1-(y*y+z*z)/.041)
    return [bend+h+slack*(.006+.002*sin(44*z+22*y)),y,z]
  }
  const roll=[[.211,-.003],[.212,0],[.210,.003],[.207,.004],
    [.194,.002],[.192,0],[.194,-.002],[.207,-.004],[.211,-.003]]
  sheet(cover,tape,48,8,(u,v,i,j)=>{
    const [r,h]=roll[j], a=tau*u
    return [...point(r*cos(a),r*sin(a),h),1.3*u,.046*v]
  },1,1,true).name='Bound edge of the lid'
  sheet(cover,gauze(.97),16,16,(u,v)=>{
    // Map a square grid onto the hoop without a fan of slivers at the centre.
    const a=2*u-1,b=2*v-1
    const y=.196*a*Math.sqrt(1-.5*b*b), z=.196*b*Math.sqrt(1-.5*a*a)
    return [...point(y,z),y,z]
  }).name='Bowed lid mesh'
  const tab=mat('cotton',{color:0xf6f4ef,roughness:.94,side:DoubleSide})
  sheet(cover,tab,4,6,(u,v)=>{
    const z=(u-.5)*.046
    return [-.034+.022*v,.206+.007*sin(pi*v)-.008*v,z]
  },.046,.028).name='Lid hinge tape'
  sheet(cover,tab,5,8,(u,v)=>{
    const z=(u-.5)*.035+.006*sin(pi*v)
    return [.015-.008*v+.008*sin(tau*v)*v,-.207-.053*v+.003*sin(5*u)*v,z]
  },.035,.056).name='Loose pull tab'
}

export function hamper(p) {
  // The basket shifts slightly between the first pass and the return.
  // Keep one physical position and split the difference in lid angle.
  const g=group(p,'White pop-up laundry hamper',1.415,0,1.28,-.26)
  const tape=cloth(0xf8f6f0,'canvas')
  basket(g,tape)
  lid(g,tape)
  const clothes=group(g,'Laundry inside the hamper')
  laundry(clothes)
  clothes.scale.y=1.084
  block(g,0,.242,0,.31,.484,.31)
  return g
}
