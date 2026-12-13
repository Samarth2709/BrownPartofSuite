// H206 interior finish faces. Coordinates in metres, +X east, +Z south, Y up.
// Registers refer to the 1300 px wide plan crops in the local study directory.
export const levels = { entry:-2.8, ab:-1.4, common:0, cd:1.4, ef:2.8 }
export const rise = 0.20, going = 0.25, risers = 7, clear = 2.47
export const passage = {x0:5.24,x1:8.36,z0:1.46,z1:1.70,kitchenBack:1.576}
const rect = (x0,x1,z0,z1,y,h=clear) => ({x0,x1,z0,z1,y,h})
const bay = (x,z0,z1,y,side) => ({x,z0,z1,sill:y+.96,head:y+2.11,side})
export const living = { ...rect(0,6,0,5.42,0), recess:rect(2.25,6,-.23,0,0), window:bay(0,1.39,5.08,0,'west') }
export const rooms = {}
export const doors = {}
// axis is leaf span. Center is on the partition midplane. Hinge at lower or
// higher span coordinate, swing toward signed normal (+X for Z span, +Z for X).
function leaf(id,x,z,y,axis,w,hinge,swing,type,h=2.045,initial=0) {
  return doors[id]={id,x,z,y,axis,w,h,hinge,swing,type,initial}
}
for (const id of 'ABCDEF') {
  const east='ABCD'.includes(id), north='ACE'.includes(id)
  const y='AB'.includes(id)?levels.ab:east?levels.cd:levels.ef
  const room=rect(east?9.78:0,east?14.64:4.86,north?0:2.76,north?2.64:5.42,y)
  room.id=id
  room.pier=rect(east?14.04:0,east?14.64:.60,north?0:5.19,north?.23:5.42,y)
  room.window={...bay(east?14.64:0,north?.23:4.06,north?1.36:5.19,y,east?'east':'west'),sill:y+1.01}
  room.door=leaf(id,east?9.72:4.92,north?2.125:3.275,y,'z',.87,north?1:-1,east?1:-1,'bedroom')
  // The painted return behind D's bedside cabinet projects beyond the
  // timber frame at 2:48 and 2:51. The finish depth is estimated. Retain
  // the plan's structural line, clear opening and hinge axis.
  if(id==='D')room.lining=rect(room.x0,room.x0+.204,room.door.z+room.door.w/2+.045,room.z1,y)
  rooms[id]=room
}
export const baths = {
  shower:rect(6.12,6.96,-.30,1.46,0,2.29),
  vanity:rect(7.06,8.62,-.30,1.46,0,2.29),
  // The service lining steps forward behind the open WC leaf. The
  // finished depth is fitted to the grout grid at both ends of the stall.
  wc:rect(8.72,9.66,-.30,1.207,0,2.29),
  showerOpening:{x:7.01,z0:.61,z1:1.39,h:2.04},
}
leaf('PL',7.855,(passage.z0+passage.z1)/2,0,'x',.87,1,1,'bath')
// 610 mm clear leaf and 7 mm installation gap. The cap on the floor
// is just inside the sweep of the lever when the door stands open.
leaf('WC',8.67,baths.wc.z1-.085-.617/2,0,'z',.617,1,1,'wc').lever=.969
export const entry = rect(4.98,8.36,.12,1.60,levels.entry)
export const outside = rect(5.27,7.04,-1.74,0,levels.entry)
export const closets = {
  sprinkler:rect(8.48,9.66,.12,1.46,levels.entry),
  linen:rect(4.98,6,3.94,5.42,levels.ef),
  // The phone turns right through the doorway, then looks east down the
  // long side. Columns at ~450 mm centres run along the north wall.
  storage:{...rect(4.98,9.66,0,1.46,levels.ef),niche:rect(8.214,9.66,0,1.46,levels.ef,1.081)},
}
leaf('H206',5.99,.06,levels.entry,'x',.94,-1,1,'entrance',2.09)
leaf('sprinkler',8.42,.615,levels.entry,'z',.84,-1,-1,'utility')
leaf('linen',5.49,3.88,levels.ef,'x',.84,1,-1,'utility')
// The strike is on the east jamb at 3:15.5. The left edge of the shelf is
// uncovered as the door swings in towards the west end of the cabinets.
leaf('storage',5.49,1.53,levels.ef,'x',.84,-1,-1,'utility')
export const landings = {
  entry:rect(7.37,8.36,1.60,2.72,levels.entry),
  ab:rect(6.22,9.66,4.47,5.42,levels.ab),
  abHall:rect(8.50,9.66,1.60,4.47,levels.ab),
  common:rect(6,8.36,passage.z1,2.72,0),
  cd:rect(6.22,9.66,4.47,5.42,levels.cd),
  cdHall:rect(8.50,9.66,1.60,4.47,levels.cd),
  ef:rect(4.98,8.36,1.60,2.72,levels.ef),
  efHall:rect(4.98,6,2.72,3.82,levels.ef),
}
export const stairs = [
  ['entry','ab',7.37,8.36], ['ab','common',6.22,7.21],
  ['common','cd',7.37,8.36], ['cd','ef',6.22,7.21],
].map(([from,to,x0,x1],i) => ({
  from,to,x0,x1,z0:i%2?2.72:2.97,z1:i%2?4.22:4.47,y:levels[from],yEnd:levels[to],dir:i%2?-1:1,risers,rise,going
}))
export const plans = [
  {id:1,level:'common',ox:98,oz:99,scale:68.7,cropX:665,cropY:1160,enlargement:4},
  {id:2,level:'ab',ox:103,oz:145,scale:72.3,cropX:665,cropY:1120,enlargement:4},
  {id:3,level:'cd',ox:92,oz:122,scale:72.5,cropX:665,cropY:1100,enlargement:4},
  {id:4,level:'ef',ox:102,oz:109,scale:70.0,cropX:665,cropY:1100,enlargement:4},
]
export const L = { levels,rise,going,risers,clear,living,entry,outside,closets,baths,rooms,doors,stairs,landings,plans,passage }
