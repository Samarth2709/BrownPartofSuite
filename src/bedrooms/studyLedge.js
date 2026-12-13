import {box, group, mat} from '../kit.js'
import {sheet, slab} from '../common/forms.js'
import {L} from '../layout.js'

const paper = (color, roughness=.82) => mat('paper', {color, roughness})

// Wrap the three cut faces around the page block. The fore edge recedes
// slightly between the boards, with a fine step at each gathering.
function leaves(p, w, h, d, t, joint) {
  const a = w/2-.002, b = d/2-.002
  const count = Math.ceil((h-2*t)/.0035)
  const rows = count*2
  sheet(p, paper(0xece4d2), 7, rows, (u,v,i,j) => {
    const f = (Math.ceil(j/2) - (j%2)*.10)/count
    const trim = (j%2)*.00013
    const x = a-trim, z = b-trim-.00065*Math.sin(Math.PI*f)
    const y = t+(h-2*t)*f
    const k = Math.min(i,7-i)
    const sx = i<4 ? 1 : -1
    const px = x-[0,0,.00009,.0005][k]
    const pz = [joint,-z+.0005,-z+.00009,-z][k]
    return [sx*px,y,pz, joint+b+a-sx*(px+pz+b),y]
  })
}

// Local +Z is the room-facing edge. Alternate which way the spines face.
function book(p, x, y, z, yaw, w, h, d, color, cloth=false) {
  const g = group(p, cloth ? 'Clothbound volume' : 'Paperback', x,y,z,yaw)
  const cover = cloth ? mat('linen',{color}) : paper(color,.51)
  const t = cloth ? .0022 : .00085
  const joint = d/2-.006
  const bend = Math.min(.0021,t*1.25)
  const inset = .006-bend*.55
  for (const cy of [t/2,h-t/2]) {
    box(g,cover,0,cy,-inset/2,w,t,d-inset,t*.35,1)
  }
  // The boards tuck into the rounded shoulders, leaving a shallow hinge.
  slab(g,cover,0,h/2,joint+.003,h-.00028,w-.0003,.006,bend,.00021,3).rotation.z = Math.PI/2
  leaves(g,w,h,d,t,joint+.00035)
  return g
}

function volumes(p) {
  book(p,.386,0,-.051,Math.PI+.027,.222,.029,.145,0x727d90,true)
  book(p,.392,.029,-.056,-.046,.196,.027,.132,0xa15949)
  book(p,.382,.056,-.050,Math.PI+.066,.187,.023,.121,0x596274)

  book(p,.649,0,-.053,-.025,.249,.031,.161,0x524654,true)
  book(p,.637,.031,-.058,Math.PI-.073,.214,.021,.141,0x796565)

  book(p,.931,0,-.060,Math.PI+.046,.238,.021,.146,0x657c94)
  const top = book(p,.905,.021,-.055,.089,.199,.023,.131,0x363f4a,true)
  // Flat elastic attached inside the back board of the dark notebook.
  const band = mat('cotton',{color:0x262932})
  box(top,band,0,.02335,-.045,.2004,.0007,.007,.00032,1)
  for (const s of [-1,1]) {
    box(top,band,s*.09985,.0126,-.045,.0007,.021,.007,.0003,1)
  }
}

function carton(p) {
  const g = group(p,'Persimmon paper box',1.158,0,-.061,-.077)
  const stock = paper(0xc56a42,.64)
  box(g,stock,0,.079,0,.129,.158,.093,.0015,1)
  box(g,paper(0x88442f),0,.1584,0,.127,.0008,.091)
  box(g,paper(0xd17b4e,.59),0,.168,0,.133,.0184,.097,.0015,2)
  // Folded end of the lid, with the overlap visible from the doorway.
  for (const s of [-1,1]) {
    box(g,stock,s*.06667,.167,.040,.00034,.014,.013)
  }
}

function papers(p) {
  // The last row of vents ends at room X=4.7388. Keep even the turned
  // corners of the envelopes on the solid rear margin of the enamel.
  const pile = group(p,'Folded papers on convector',4.789,.794,.539,-Math.PI/2)
  const stock = paper(0xe3e5e3)
  let y = 0
  for (const [x,yaw,w,d,h,color] of [
    [0,.009,.285,.092,.008,0xabbac8],
    [.006,-.024,.263,.088,.006,0xf2efea],
    [-.009,.018,.254,.086,.011,0x93aeca],
    [-.003,-.032,.232,.083,.003,0xe3e5e3]
  ]) {
    const g = group(pile,'Paper bundle',x,y,0,yaw)
    box(g,paper(color),0,h/2,0,w,h,d,.0007,1)
    y += h
  }
  // The free corner of the top leaf lifts a few millimetres.
  const leaf = group(pile,'Loose fold',-.006,y,0,-.043)
  const profile = (u,v) => {
    const lift = .0042*u**5*(1-v)**4
    return [(u-.5)*.223-lift*.17,lift,(.5-v)*.081]
  }
  for (const side of [0,1]) {
    sheet(leaf,stock,10,6,(u,v) => {
      const [x,h,z] = profile(side ? u : 1-u,v)
      return [x,h+side*.00034,z,x,-z]
    })
  }
  for (const s of [-1,1]) {
    sheet(leaf,stock,10,1,(u,v) => {
      const [x,h,z] = profile(s>0 ? u : 1-u,s>0 ? 0 : 1)
      return [x,h+v*.00034,z]
    },.223,.00034)
    sheet(leaf,stock,6,1,(u,v) => {
      const [x,h,z] = profile(s>0 ? 1 : 0,s>0 ? u : 1-u)
      return [x,h+v*.00034,z]
    },.081,.00034)
  }
}

export function studyLedge(parent,id) {
  if (id !== 'C') return
  const room = L.rooms.C
  const p = group(parent,'Study ledge · C')
  const sill = group(p,'Books on maple sill',room.window.x-room.x0,
    room.window.sill-room.y,0,-Math.PI/2)
  volumes(sill)
  carton(sill)
  papers(p)
  return p
}
