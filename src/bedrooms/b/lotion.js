import { BufferGeometry, CanvasTexture, Float32BufferAttribute, SRGBColorSpace, Vector3 } from 'three'
import { group, mat, mesh } from '../../kit.js'
import { disc, sheet, tau } from '../../common/forms.js'

// Artwork in millimetres. One sheet for the printed surfaces, with
// gutters for mipmaps. There is no reference imagery in these materials.
let atlas
function printSheet() {
  if (atlas || typeof document === 'undefined') return atlas
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')
  c.scale(4,4)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  function type(word,x,y,size,width,ink,weight=700) {
    c.font = weight+' '+size+'px Arial, sans-serif'
    c.fillStyle = ink
    c.fillText(word,x,y,width)
  }
  function blend(x,y,w,h,...colors) {
    const g = c.createLinearGradient(x,y,x+w,y+h)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function rect(x,y,w,h,color,r=0) {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x,y,w,h,r)
    c.fill()
  }
  function oval(x,y,rx,ry,ink,angle=0) {
    c.fillStyle = ink
    c.beginPath()
    c.ellipse(x,y,rx,ry,angle,0,tau)
    c.fill()
  }
  function arc(x,y,r,a,b,color,width) {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.arc(x,y,r,a,b)
    c.stroke()
  }

  const pearl = '#f7f8ff', cream = '#e8deb9'
  rect(0,0,102,256,blend(0,0,0,230,'#113686','#163b91','#0a2368'))
  rect(38,7,24,22,pearl,1)
  rect(38,7,24,8,'#b72133')
  type('NEW',50,11.5,6,20,pearl)
  type('72h',50,22,9.6,21,'#142c62')
  const ice = blend(29,63,42,30,'#648fde','#e7f6ff','#5485d6')
  arc(50,82,21.8,3.34,6.8,ice,.54)
  arc(50,82,21.8,.68,3.15,ice,.54)
  type('NIVEA',50,82.7,13.6,39,pearl,900)
  type('Essentially',50,112,10.1,48,pearl)
  type('Enriched',50,122,10.1,44,pearl)
  // A curl of cream, with two smaller amber droplets.
  c.fillStyle = blend(41,134,12,23,'#eff7ff','#fffefa','#97b9ee')
  c.beginPath()
  c.moveTo(48,133)
  c.bezierCurveTo(50,143,59,143,58,151)
  c.bezierCurveTo(57,162,37,161,39,149)
  c.bezierCurveTo(40,144,46,143,48,133)
  c.fill()
  oval(58,154,3.5,6,blend(54,148,8,6,'#ffefbc','#d39137','#945621'),.86)
  oval(59,145,1.5,2.2,'#ffd99a',.5)
  type('Body Lotion',50,173,6.4,42,pearl)

  // Warm metallic ink on the satin pomade lid and paper side band.
  rect(103,0,79,81,'#1b1a1c')
  const gold = blend(110,25,65,20,'#947754','#f2e8c2','#c7ab7e')
  arc(143,40,30.6,0,tau,'#534a3e',.35)
  arc(143,40,29.3,.74,2.46,gold,.43)
  arc(143,40,29.3,3.88,5.60,gold,.43)
  type('POMADE',143,40,14.2,61,cream)
  rect(125,47,36,.56,gold)
  for (const [x,y,w] of [[121,21,3],[143,66,2],[159,17,1.2],[146,66,2.7]])
    oval(x,y,w,.18,'#fff7d32b',-.28)
  rect(103,129,153,45,blend(0,137,0,31,'#231f1e','#36302a','#28241f'))
  rect(116,141,124,.42,'#b19d7780')
  rect(116,165,124,.42,'#b19d7780')
  type('POMADE',178,154,21.5,99,cream,900)
  for (const x of [119,237]) {
    arc(x,153,6.6,0,tau,'#b7a783',.58)
    for (let i=-1;i<=1;i++) oval(x+i*2.5,153,.52,3.6,cream,.37)
  }

  rect(103,175,153,81,blend(0,179,0,72,'#1a1920','#101017','#14151a'))
  rect(111,187,134,.65,'#635448')
  rect(111,241,134,.65,'#635448')
  type('OMEGA-3',178,207,10.4,46,'#f6f2e6')
  type('OIL',178,218,10.8,27,'#eee6d9')
  for (let i=0;i<3;i++) {
    c.beginPath()
    c.moveTo(144,229+i*2)
    c.bezierCurveTo(165,241+i*2,188,215+i*2,212,228+i*2)
    c.lineWidth = .65
    c.strokeStyle = ['#ba9365','#7b6762','#596274'][i]
    c.stroke()
  }

  // Dark panel and diagonal silver foil on the white stick.
  rect(183,0,73,128,'#f1f0ed')
  rect(197,20,44,71,'#242428',3)
  rect(198,21,42,69,blend(200,24,36,61,'#121216','#282829','#19191d'),2.5)
  type('Degree',219,30,10.6,37,pearl)
  type('Deodorant',219,39,5.6,32,pearl)
  const foil = blend(203,52,32,23,'#77716e','#fff9f0','#999795','#fafafd')
  for (const [x,y,w,h] of [[201,72,37,26],[210,79,26,22],[201,62,21,15]]) {
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo(x+w*.72,y-h*.45,x+w,y-h)
    c.quadraticCurveTo(x+w*.5,y-h*.16,x+2,y+5)
    c.fillStyle = foil
    c.fill()
  }
  // A small silver seal bridging the cap edge.
  rect(103,83,79,44,'#19191c')
  rect(126,104,34,18,blend(126,107,34,8,'#8c8b89','#dddcd6','#afaead'),1)
  rect(128,106,30,.7,'#edeee9')
  rect(128,118,30,.42,'#6d6a69')
  atlas = new CanvasTexture(canvas)
  atlas.name = 'Dresser toiletries · printed stock'
  atlas.colorSpace = SRGBColorSpace
  atlas.anisotropy = 8
  return atlas
}

function ink(name,bakeColor,roughness) {
  const m = mat(0xffffff,{name,roughness,userData:{bakeColor}})
  if (!m.map) m.map = printSheet() ?? null
  return m
}

// Cross sections run from foot to shoulder, in mm, with a planar fan at
// either end. The cut runs along the back. B mirrors Z, so +X reads right
// on the front (-Z) and +Z reads up on the lid.
function shell(p,name,m,rows,n,power=2,print) {
  const pos = [], uv = [], idx = []
  function vertex(x,y,z,a) {
    pos.push(x*.001,y*.001,z*.001)
    if (print) {
      const [u,v] = print(x,y,z,a)
      uv.push(u/256,1-v/256)
    } else uv.push(a*rows[0][1]*.001,y*.001)
  }
  for (const [j,[y,rx,rz=rx,offset=0]] of rows.entries()) {
    for (let i=0;i<=n;i++) {
      const a = (.5-i/n)*tau, s = Math.sin(a), c = Math.cos(a)
      const k = (Math.abs(s)**power+Math.abs(c)**power)**(-1/power)
      vertex(rx*s*k,y,offset-rz*c*k,a)
      if (i===n || j===0) continue
      const b = j*(n+1)+i, l = b-n-1
      idx.push(l,l+1,b,b,l+1,b+1)
    }
  }
  for (const j of [0,rows.length-1]) {
    const k = pos.length/3, edge = j*(n+1)
    vertex(0,rows[j][0],rows[j][3]??0,0)
    for (let i=edge;i<edge+n;i++) {
      if (j) idx.push(k,i,i+1)
      else idx.push(k,i+1,i)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const normal = g.attributes.normal, left = new Vector3(), right = new Vector3()
  for (let j=0;j<rows.length;j++) {
    const i = j*(n+1)
    left.fromBufferAttribute(normal,i).add(right.fromBufferAttribute(normal,i+n)).normalize()
    for (const k of [i,i+n]) normal.setXYZ(k,left.x,left.y,left.z)
  }
  const part = mesh(p,m,g)
  part.name = name
  return part
}

// Flat artwork on bowed panels, cylindrical artwork on the smaller jars.
const panel = (cx,bottom,edge)=>(x,y,z,a)=>[
  cx+(Math.abs(a)>Math.PI/2 ? Math.sign(a)*edge : x),bottom-y
]
const band = (bottom,r)=>(x,y,z,a)=>[178+Math.max(-68,Math.min(68,r*a)),bottom-y]

function pump(p) {
  const g = group(p,'NIVEA Essentially Enriched lotion pump',1.582,.655,2.578,-.126)
  const blue = ink('Cobalt lotion bottle',0x143982,.335)
  shell(g,'Oval bottle with printed shoulder',blue,[
    [1.7,26,11],[0,31,15],[0,34,16.8],[.9,36,18],[3,37.6,19.5],
    [9,38.5,20],[48,39.8,21],[122,42.4,22.4],[159,42.7,22.5],
    [175,41.5,22.2],[186,39.1,21.7],[196,34.7,20.8],[206,27.5,19.4],
    [213,21.7,18.4],[218,19.4,18],[224,18.6,18],[225,17.8,17.5],[225,14]
  ],32,2.36,panel(50,230,46))
  const collar = mat(0x0e2868,{roughness:.26})
  const head = mat(0x18419d,{roughness:.29})
  shell(g,'Screw collar and stepped pump bearing',collar,[
    [224.7,15],[225.2,18.4],[226,18.8],[234,18.8],[235,18.4],
    [235.7,17.8],[236,13.6],[236.6,12.5],[239,12.2],[240,11],[240,8.2]
  ],24)
  shell(g,'Sliding pump stem',head,[
    [239.7,8],[240.4,9.6],[245,9.7],[246.4,10.4],[256,12.1],[259,11.4]
  ],20)
  // Flattened thumb pad turns into a thin, downturned nozzle.
  const arm = group(g,'Pump spout',0,.263,0,-.35)
  const lever = shell(arm,'Sculpted thumb pad',head,[
    [-13,3,2],[-11,8,4],[-6,12.8,5.7],[0,13.3,6],[7,11.8,5.3],
    [12,8.4,3.8,.6],[16,5.2,2.9,1],[25,4.3,2.6,.6],
    [29,3.8,2.6,-.3],[30.2,2.8,1.8,-.8]
  ],16,2.7)
  lever.rotation.x = -Math.PI/2
  disc(arm,head,0,-.0055,-.027,.0032,.0038,12,.0035)
  disc(arm,0x09142f,0,-.0056,-.027,.00165,.0003,10)
}

function pomade(p) {
  const g = group(p,'Black pomade jar',1.556,.655,2.514,-.216)
  shell(g,'Warm black pomade pot',ink('Pomade side band',0x342e28,.38),[
    [1.2,22],[0,28],[0,31.5],[.6,32.8],[1.8,33.8],[3,34.1],[5,34.1],
    [6,33.8],[30,33.8],[31,34.3],[32.5,34.3],[33.4,33.6],[33.7,32]
  ],32,2,band(170,34))
  disc(g,mat(0x100f0f,{roughness:.25}),0,.0335,0,.0325,.0018,32)
  shell(g,'Satin lid with cream lettering',ink('Pomade lid',0x272422,.465),[
    [34.5,33.1],[34.5,34.2],[35,35.1],[36.2,35.5],[50.5,35.5],
    [51.4,35.2],[52,34.4],[52,33.6],[51.7,33],[51.7,31]
  ],32,2,(x,y,z)=>[143+x,40-z])
}

function oil(p) {
  const g = group(p,'Black Omega-3 oil bottle',1.632,.655,2.507,1.04)
  const black = mat(0x100f15,{roughness:.205})
  shell(g,'Glossy bottle and rolled shoulder',black,[
    [1.6,16],[0,21],[0,24],[.8,25.7],[2.3,26.9],[5.1,27.3],
    [73,27.3],[76,27],[78.5,26],[81,23.6],[82.7,21.6],[85.5,21],[86,18]
  ],28)
  const unwrap = band(253,27.5)
  sheet(g,ink('Omega-3 oil wrap',0x1d1b1f,.43),28,1,(u,v)=>{
    const a = (.5-u)*tau
    const y = 7+65*v
    const [s,t] = unwrap(0,y,0,a)
    return [.02755*Math.sin(a),y*.001,-.02755*Math.cos(a),s/256,1-t/256]
  },1,1,true).name = 'Oil bottle label'
  const cap = mat(0x1c1b20,{roughness:.46})
  disc(g,black,0,.0824,0,.0234,.0037,28)
  shell(g,'Flat screw cap with recessed crown',cap,[
    [85.4,22.7],[85.4,24.8],[86.3,25.5],[111,25.5],[112.5,25.1],
    [113.2,24.2],[113.2,22.9],[112.7,22.3],[112.7,21.5]
  ],28)
  // Fine flutes leave a smooth band at each rim.
  sheet(g,cap,120,3,(u,v,i,j)=>{
    const a = tau*u, r = (j===0 || j===3 ? .02524 : i%2 ? .02562 : .026)
    return [Math.sin(a)*r,[.088,.0887,.109,.1097][j],Math.cos(a)*r]
  },.16,.022,true).name = 'Cap grip flutes'
}

function stick(p) {
  const g = group(p,'White Degree deodorant stick',1.613,.655,2.455,.57)
  const white = mat(0xeeeae6,{roughness:.31})
  shell(g,'Rounded base with recessed underside',white,[
    [1.9,17,8],[.1,27,12.7],[0,30,13.8],[.7,32.2,15.4],[2,33.8,16.3],
    [4,34.2,16.6],[11.8,34.2,16.5],[12.6,33.6,16.2],[12.6,31,14]
  ],28,2.35)
  disc(g,mat(0xbab7b3,{roughness:.47}),0,.00065,0,.0095,.0015,20)
  shell(g,'Twist seam',mat(0xc7c6c5,{roughness:.46}),[
    [12.35,32,15.5],[12.35,33.1,16],[13.4,33.1,16],[13.4,32,15.5]
  ],28,2.35)
  shell(g,'Pearl white case with dark printed panel',ink('Degree stick',0xdad8d6,.32),[
    [13,31,14],[13,33.5,16.1],[13.9,34.1,16.4],[19,34,16.4],[54,32.7,15.8],
    [91,33.8,16.5],[104,34.8,17.1],[106,34.7,17.1],[107,34,16.7],[107,32,15]
  ],32,2.35,panel(219,115,34.6))
  shell(g,'Black snap cap and silver seal',ink('Degree cap',0x242428,.34),[
    [106.7,31,15],[107.2,34.1,16.8],[108.4,35,17.3],[112,35.1,17.35],
    [133.5,34.9,17.1],[137,34.3,16.8],[139.5,32.7,15.9],[141.7,29,14.2],
    [143,24,11.6],[144,15,7],[144.3,9,4]
  ],32,2.46,panel(143,229,36))
}

export function lotion(p) {
  const items = group(p,'Dresser toiletries · B')
  pump(items)
  pomade(items)
  oil(items)
  stick(items)
  return items
}
