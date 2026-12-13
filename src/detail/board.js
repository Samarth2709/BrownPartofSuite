import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {group, mat, mesh, box, pipe} from '../kit.js'
import {disc, extrude, pi, seeded, sheet, tau, turn} from '../common/forms.js'

const {sin,cos,abs,exp,min,max,floor} = Math
const W=640, H=384, pitch=.00055

// Short overlapping scores in the working area. Deposit a tapered groove
// at subpixel intervals so oblique cuts survive the first few mip levels.
function scores(random) {
  const cuts=new Float32Array(W*H)
  for(let k=0;k<205;k++){
    const a=(k%3===0?-.71:1.18)+.91*(random()-.5)
    const x=W*(.18+.64*random()), y=H*(.18+.64*random())
    const length=14+random()**2*169, depth=.11+.83*random()**3
    for(let i=0;i<=length;i++){
      const px=x+(i-length/2)*cos(a), py=y+(i-length/2)*sin(a)
      const z=depth*sin(pi*i/length)
      for(let r=floor(py);r<=py+1;r++) for(let c=floor(px);c<=px+1;c++){
        if(c<0 || r<0 || c>=W || r>=H) continue
        const j=r*W+c
        cuts[j]=max(cuts[j],z*(1-abs(px-c))*(1-abs(py-r)))
      }
    }
  }
  return cuts
}

// Non-repeating face grain. The fork in the heartwood runs from a narrow
// eye on the left into the broad darker streak on the right-hand end.
let wood
function olive() {
  if(wood) return wood
  const random=seeded(2714), cuts=scores(random)
  const field=Float32Array.from({length:65536},()=>2*random()-1)
  function noise(x,y) {
    const i=floor(x), j=floor(y)
    let a=x-i,b=y-j
    a*=a*(3-2*a)
    b*=b*(3-2*b)
    const l=i&255, r=(i+1)&255, d=(j&255)*256, t=((j+1)&255)*256
    return (1-b)*((1-a)*field[d+l]+a*field[d+r])+b*((1-a)*field[t+l]+a*field[t+r])
  }
  const albedo=new Uint8ClampedArray(W*H*4).fill(255), relief=new Float32Array(W*H)
  const normal=new Uint8ClampedArray(W*H*4).fill(255), rough=new Uint8Array(W*H*2)
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const i=y*W+x, u=(x-W/2)*pitch/.30+.5, v=(y-H/2)*pitch/.166+.5
    const drift=.052*noise(3*u,4*v)+.012*noise(7*u,12*v)+.003*noise(26*u,23*v)
    const axis=v-.586+.21*u+drift
    const ring=Math.sqrt(axis*axis+.41*max(0,.315-u)**2+.00034)/(.66+.55*u)
    const wave=ring+.023*noise(u*5,ring*9)+.003*noise(u*20,ring*38)
    const core=exp(-ring*ring*87), streak=noise(2*u,29*wave)
    const vein=max(0,noise(5*u,65*wave))**3, pore=noise(48*u,332*wave)
    const fiber=noise(14*u,148*wave), speck=random()-.5
    const tone=19*streak-44*core-35*vein+10*fiber+7*pore+8*noise(u*6,v*7)+12*speck
    const wear=cuts[i]
    albedo[4*i]=205+tone+32*wear
    albedo[4*i+1]=153+tone*.96+43*wear
    albedo[4*i+2]=86+tone*.66+48*wear
    relief[i]=.028*pore+.047*fiber+.018*speck-.21*wear
    rough[2*i+1]=126+16*pore+11*speck+60*wear-14*core
  }
  for(let i=0;i<W*H;i++){
    const dx=(relief[i-1]??0)-(relief[i+1]??0)
    const dy=(relief[i-W]??0)-(relief[i+W]??0)
    const scale=127/Math.sqrt(1+dx*dx+dy*dy)
    normal[4*i]=128+dx*scale
    normal[4*i+1]=128+dy*scale
    normal[4*i+2]=128+scale
  }
  function texture(name,data,format=T.RGBAFormat) {
    const map=new T.DataTexture(new Uint8Array(data.buffer),W,H,format)
    map.name='Olive wood · '+name
    map.repeat.set(1/(W*pitch),1/(H*pitch))
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true
    map.anisotropy=4
    map.needsUpdate=true
    return map
  }
  const map=texture('heartwood',albedo)
  map.colorSpace=T.SRGBColorSpace
  // Area-weighted mean of the mapped faces and rounded edge for diffuse GI.
  wood=mat(0xffffff,{map,normalMap:texture('scores',normal),roughness:1,
    roughnessMap:texture('worn oil',rough,T.RGFormat),userData:{bakeColor:0xc79352}})
  return wood
}

function standingBoard(g) {
  const edge=new T.Shape()
  edge.moveTo(-.102,-.075)
  edge.bezierCurveTo(-.140,-.071,-.152,-.032,-.145,.013)
  edge.bezierCurveTo(-.139,.060,-.124,.085,-.079,.080)
  edge.bezierCurveTo(-.030,.075,-.004,.066,.036,.078)
  edge.bezierCurveTo(.085,.092,.096,.089,.122,.068)
  edge.bezierCurveTo(.146,.048,.145,.011,.146,-.030)
  edge.bezierCurveTo(.147,-.072,.132,-.078,.092,-.079)
  edge.bezierCurveTo(.023,-.079,-.044,-.081,-.102,-.075)
  const geo=new T.ExtrudeGeometry(edge,{depth:.012,bevelSize:.0035,
    bevelThickness:.0035,bevelSegments:3,curveSegments:9})
  geo.translate(0,0,-.006)
  const {position,uv}=geo.attributes
  // Continue the same rings around the eased perimeter and onto the back.
  for(let i=0;i<position.count;i++){
    const z=.0095-position.getZ(i)
    uv.setXY(i,W*pitch/2+position.getX(i)*(1+4*z),H*pitch/2+position.getY(i)*(1+7*z))
  }
  const board=mesh(g,olive(),toCreasedNormals(geo.scale(1000,1000,1000),1.03).scale(.001,.001,.001))
  board.name='Standing olive-wood cutting board'
  board.geometry.rotateX(-.155)
  board.geometry.computeBoundingBox()
  const bottom=board.geometry.boundingBox.min
  board.position.set(.234,-bottom.y,-.354-bottom.z)
  // The small block sits in the gap below the leaning back face.
  box(g,mat('maple',{color:0xa47746}),.229,.013,-.3435,.096,.026,.019,.0016,2)
}

function scrubber(g) {
  const edge=new T.Shape()
  edge.moveTo(-.068,-.038)
  edge.bezierCurveTo(-.022,-.040,.019,-.036,.068,-.038)
  edge.quadraticCurveTo(.072,-.038,.072,-.034)
  edge.bezierCurveTo(.072,-.009,.070,.015,.071,.034)
  edge.quadraticCurveTo(.071,.038,.066,.038)
  edge.bezierCurveTo(.017,.037,-.017,.040,-.067,.038)
  edge.quadraticCurveTo(-.073,.038,-.072,.032)
  edge.bezierCurveTo(-.071,.008,-.073,-.007,-.072,-.033)
  edge.quadraticCurveTo(-.072,-.038,-.068,-.038)
  const felt=mat('terry',{color:0x184039,roughness:.98,vertexColors:true})
  const pad=extrude(g,felt,edge,.207,.005,-.254,.010,.0015,5)
  pad.name='Green scouring pad'
  pad.rotation.y=-.034
  const {position,uv}=pad.geometry.attributes, colors=[]
  for(let i=0;i<position.count;i++){
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i)
    const t=(y+.005)*100
    // The wet compressed underside is darker. Let the nap rise at the ends.
    const fuzz=.5+.3*sin(120*x+253*z)+.2*sin(731*x-50*z)
    position.setY(i,y+t*(.0011*fuzz+.0014*(x/.073)**4))
    const c=.57+.33*t+.22*fuzz
    colors.push(c,c,c)
    uv.setXY(i,uv.getX(i)*2.6,uv.getY(i)*2.6)
  }
  pad.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  pad.geometry.computeVertexNormals()
}

function bottle(g) {
  const pet=mat('glass',{color:0xb9d9e0,opacity:.17,metalness:.04,roughness:.105,side:T.DoubleSide})
  const shell=turn(g,pet,0,0,0,[
    [.0002,.004],[.015,.003],[.021,0],[.025,0],[.028,.0014],[.030,.005],
    [.0307,.011],[.0302,.020],[.027,.049],[.0264,.065],[.027,.087],
    [.028,.107],[.0277,.118],[.026,.128],[.022,.138],[.016,.1445],
    [.012,.147],[.011,.149],[.011,.155]
  ],28)
  shell.scale.z=.82
  shell.renderOrder=1

  // The fluid rises slightly up the PET wall. A denser blue at the foot
  // fades to a cyan rim beside the pale intake tube.
  const gel=mat('glass',{color:0xffffff,opacity:.89,roughness:.14,metalness:0,vertexColors:true})
  const fill=turn(g,gel,0,0,0,[
    [.0002,.0055],[.015,.0046],[.022,.0017],[.025,.0017],[.0284,.0054],
    [.0294,.011],[.0289,.020],[.0261,.045],[.0259,.047],[.0252,.0462],
    [.024,.0456],[.021,.0454],[.0002,.0454]
  ],28)
  fill.scale.z=.82
  const {position}=fill.geometry.attributes, colors=[]
  const dark=new T.Color(0x06419f), light=new T.Color(0x0089d7), tint=new T.Color()
  for(let i=0;i<position.count;i++){
    const f=position.getY(i)/.047
    tint.copy(dark).lerp(light,f*f)
    colors.push(tint.r,tint.g,tint.b)
  }
  fill.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  pipe(g,mat('plastic',{color:0xb8cfce}),[
    [-.016,.008,.003],[-.009,.028,.002],[-.002,.065,0],[0,.108,0]
  ],.0015,12,7)
  turn(g,mat('plastic',{color:0xd4dfdb}),0,0,0,[
    [.0002,.106],[.0037,.106],[.0044,.108],[.0048,.133],[.007,.136],[.007,.154]
  ],14)
}

function pump(g) {
  const white=mat('plastic',{color:0xedefe8,roughness:.31})
  const aqua=mat('plastic',{color:0x80c7da,roughness:.37})
  // Ribbed closure, fixed retaining rim and sliding plunger.
  disc(g,white,0,.15,0,.0134,.002,24)
  sheet(g,aqua,72,3,(u,v,i,j)=>{
    const r=j===0||j===3?.0134:(i%2?.01375:.0142)
    return [r*sin(u*tau),[.152,.153,.164,.165][j],r*cos(u*tau)]
  },.088,.013,true)
  disc(g,aqua,0,.165,0,.0134,.0012,24,.0128)
  disc(g,white,0,.1662,0,.0084,.0024,20,.0078)
  disc(g,aqua,0,.1686,0,.0056,.0125,18)
  // Broad thumb rest narrowing into a short curved, downturned nozzle.
  const profile=new T.Shape()
  profile.moveTo(-.009,-.003)
  profile.bezierCurveTo(.003,-.005,.023,.003,.031,-.004)
  profile.lineTo(.036,-.002)
  profile.bezierCurveTo(.031,.009,.019,.008,.001,.007)
  profile.quadraticCurveTo(-.013,.007,-.009,-.003)
  const head=extrude(g,white,profile,0,.182,0,.018,.0013,6)
  head.geometry.rotateX(pi/2)
  const pos=head.geometry.attributes.position
  for(let i=0;i<pos.count;i++)
    pos.setZ(i,pos.getZ(i)*(1-.50*max(0,pos.getX(i))/.037))
  head.geometry.computeVertexNormals()
  disc(g,white,.033,.175,0,.0039,.005,14)
  disc(g,0x71888a,.033,.17485,0,.0024,.0004,12)
}

export function board(g) {
  standingBoard(g)
  scrubber(g)
  const soap=group(g,'Blue dish soap',.342,0,-.077,-.28)
  bottle(soap)
  pump(soap)
}
