import { DoubleSide, Float32BufferAttribute } from 'three'
import { box, group, mat, pipe, rod } from '../kit.js'
import { sheet, tau, turn } from '../common/forms.js'

const { cos, sin } = Math
const sides = 36

// The paper pack is slightly out of round. Its inner lip still meets the
// pressed board tube all the way around, even at the low spot on the rim.
function radius(a,r) {
  return r + (r-.0206)*(.019*sin(3*a+.8) + .009*cos(5*a) + .006*sin(9*a))
}

function paper(p) {
  // Radius, height and relative brightness along the cut edge. Small steps
  // between wraps break up the highlight without modeling individual plies.
  const profile = [
    [.0206,.0004,.93], [.0407,0,.94], [.0417,.0005,.95], [.042,.0017,.97],
    [.042,.008,1], [.042,.033,1], [.042,.074,1], [.042,.101,1],
    [.0418,.1031,.99], [.0411,.1038,1], [.039,.104,.99], [.0378,.10368,.94],
    [.0369,.104,1], [.0308,.1039,.98], [.0297,.10363,.94], [.0289,.104,1],
    [.022,.10386,.98], [.0206,.1034,.92]
  ]
  const distance = [0]
  for (let i=1; i<profile.length; i++) {
    const [r,y] = profile[i], [r0,y0] = profile[i-1]
    distance.push(distance[i-1] + Math.hypot(r-r0,y-y0))
  }
  const colors = []
  const stock = mat('paper',{color:0xf5f3ed,roughness:.95,vertexColors:true})
  const roll = sheet(p,stock,sides,profile.length-1,(u,v,i,j)=>{
    const a = tau*u, [r,y,value] = profile[j], outer = radius(a,r)
    const wave = (r-.0206)*(.009*sin(4*a) + .005*cos(11*a))
    const rub = (j===3 || j===4) && (i===28 || i===29 || i===32) ? .09 : 0
    colors.push(value-.78*rub,value-rub,value-1.18*rub)
    return [outer*sin(a),y+(y>.10 ? wave : 0),outer*cos(a),u*tau*.042,distance[j]]
  },1,1,true)
  roll.name = 'Rolled tissue · compressed edges'
  roll.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  turn(p,mat('cardboard',{color:0xad8968,roughness:.94}),0,0,0,[
    [.0206,.1034],[.0204,.1036],[.01925,.10355],[.019,.1032],
    [.019,.00055],[.0193,.0002],[.0206,.0004]
  ],sides).name = 'Open kraft tube'

  // The top of the last sheet still clings to the roll. Its lower corner
  // unwinds farther and kicks outward where it brushes the support.
  const leaf = mat('paper',{color:0xf7f5ef,roughness:.94,side:DoubleSide})
  sheet(p,leaf,15,10,(u,v)=>{
    const low = (1-v)**2, tip = u**3
    const a = -5*tau/sides + u*(1.53-.18*low) + .016*tip*sin(23*v)
    const lift = .0007*Math.min(1,5*u) + tip*(.0025+.021*low)
    const r = radius(a,.042) + lift + .0019*u*u*sin(10*v+3*u)
    const y = .0017 + .101*v + tip*(.001*sin(5*v)+.0008*cos(12*v))
    return [r*sin(a),y,r*cos(a),u*.065,v*.101]
  }).name = 'Loose paper corner'
}

function cable(p) {
  const g = group(p,'Coiled lead',3.833,0,.723)
  const jacket = mat('rubber',{color:0x242327,roughness:.56})
  const plug = mat('plastic',{color:0x29282b,roughness:.43})
  // The inside turn crosses over the outside one on the way back out.
  // The two ends settle onto the flats of their moulded sleeves.
  const points = [
    [-.099,.004,-.060],[-.071,.0027,-.060],[-.018,.0027,-.064],
    [.030,.0027,-.061],[.069,.0029,-.045],[.093,.0036,-.016],
    [.091,.0031,.018],[.062,.0027,.050],[.019,.0027,.065],
    [-.028,.0027,.066],[-.068,.0027,.051],[-.089,.0027,.027],
    [-.091,.0027,-.004],[-.077,.0027,-.034],[-.048,.0028,-.049],
    [-.011,.0027,-.055],[.029,.0027,-.050],[.059,.0027,-.033],
    [.080,.0027,-.007],[.076,.0033,.019],[.047,.0039,.045],
    [.014,.0028,.055],[-.023,.0027,.054],[-.058,.0054,.044],
    [-.085,.0085,.034],[-.104,.0063,.024],[-.116,.004,.018]
  ]
  const cord = pipe(g,jacket,points,.0028,92,8)
  cord.name = 'Soft black jacket'
  const pos = cord.geometry.attributes.position
  for (let i=0; i<pos.count; i++) pos.setY(i,Math.max(0,pos.getY(i)))
  for (const [point,yaw] of [[points[0],0],[points.at(-1),-Math.atan(.5)]]) {
    const end = group(g,'Strain relief',...point,yaw)
    rod(end,jacket,.001,0,0,-.008,0,0,.00295,.00365,8)
    box(end,plug,-.016,0,0,.016,.008,.012,.0018,1)
    box(end,'steel',-.027,0,0,.006,.0028,.0084,.001,1)
    box(end,'black',-.0301,0,0,.0002,.0018,.007)
  }
}

export function deskRoll(parent,id) {
  if (id !== 'D') return
  const p = group(parent,'Desk roll and lead · D')
  const shelf = parent.getObjectByName('Spare paper roll')
  if (shelf) {
    // The desk already locates the single visible roll on its low shelf.
    // Reuse its support transform so a second roll never appears below it.
    paper(shelf)
  } else {
    paper(group(p,'Paper roll',3.628,0,.711))
  }
  cable(p)
  return p
}
