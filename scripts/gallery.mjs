// Local proof sheets. Only the private evidence directory contains derivatives
// of the phone frames. Neither this script nor its template ships with Vite.
import {bedroomMasks} from './bedroomPrivacy.mjs'
import {execFileSync} from 'node:child_process'
import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const [run,room]=process.argv.slice(2).filter(v=>!v.startsWith('--'))
const pageOnly=process.argv.includes('--page-only')
if(room&&!/^[a-z0-9_-]+$/i.test(room))throw Error('Invalid bedroom capture folder')
if (!run || !/^[a-z0-9_-]+$/i.test(run))
  throw Error('Use node scripts/gallery.mjs SUITE_DIRECTORY [BEDROOM_DIRECTORY] [--page-only]')
const root=join('private',run), out='private/comparisons'
const data=file=>JSON.parse(readFileSync(join(root,file),'utf8'))
const points=data('poses.json'), info=data('stats.json')
assert(info.stats.baked && info.stats.maskedShadows)
assert(points.length>12 && points.every((p,i)=>i?points[i-1].t<p.t:p.t===0))
assert.equal(points.filter(p=>p.reserved).length,5)
const sourceDir='private/comparison/source'
const frameDir=join(out,'frames')
mkdirSync(frameDir,{recursive:true})

// Coordinates refer to the 960 px SDR copies, upright at 0:00. Strip metadata,
// reduce the interior of each private region to a few colour samples, then
// expand it again before writing a derivative. Never ship the original behind
// a CSS mask. Cover the cards, reflected people, framed photos and displays.
const privacy=new Map([
  [0,[[216,568,388,740],[390,538,540,764]]],
  [4,[[410,306,548,422],[546,286,672,442]]],
  [48,[[451,235,500,290]]], [49,[[448,218,494,274]]],
  [53,[[779,0,960,112]]],
  [66.5,[[271,403,355,504],[553,376,604,426]]],
  [77,[[48,161,144,278],[0,208,55,320]]],
  [97.75,[[784,268,960,540]]],
  [109,[[271,155,330,272],[429,145,485,277]]],
  [110,[[301,83,389,283],[575,92,689,270]]],
  [114,[[407,82,552,290]]], [134,[[436,0,515,212]]],
  [154,[[88,155,205,297],[147,73,268,217]]],
  [156,[[307,0,461,222],[367,0,527,174]]],
  [160,[[711,223,813,333],[642,256,710,340]]],
  [162,[[649,109,773,237],[557,163,657,271]]],
  [166.5,[[207,24,325,120],[119,0,216,103]]],
  [176,[[364,76,459,199],[855,2,956,213],[805,367,960,516]]],
  [177,[[328,0,414,81],[812,0,925,117],[779,200,960,383]]],
  [177.5,[[895,224,960,391]]]
])
const part=n=>String(n).padStart(2,'0')
function code(t){return part(Math.floor(t/60))+'-'+part(Math.floor(t%60))+(t%1?String(t%1).slice(1):'')}
function frame(input,dest,filters){
  execFileSync('ffmpeg',['-v','error','-nostdin','-y','-threads','1','-i',input,
    '-filter_complex_threads','1','-filter_complex',filters,'-map','[out]','-frames:v','1',
    '-map_metadata','-1','-threads','1','-q:v','2',dest],{stdio:['ignore','ignore','inherit']})
}
function masked(portrait,masks,src,dst){
  if(!masks.length){
    frame(src,dst,'[0:v]format=yuvj444p[out]')
    return
  }
  const filters=['[0:v]format=yuv444p[base0]']
  for(const [i,[x,y,r,b]] of masks.entries()){
    assert(x>=0 && y>=0 && x<r && y<b && r<=(portrait?540:960) && b<=(portrait?960:540))
    const w=r-x,h=b-y
    filters.push('[base'+i+']split[under][cut]',
        '[cut]crop='+[w,h,x,y].join(':')+',scale=3:3:flags=area,scale='+w+':'+h+':flags=bilinear[paste]',
        '[under][paste]overlay='+x+':'+y+':format=yuv444[base'+(i+1)+']')
  }
  filters.push('[base'+masks.length+']format=yuvj444p[out]')
  frame(src,dst,filters.join(';'))
}
function sourceSize(path){
 const raw=readFileSync(path)
 for(let i=2;i<raw.length-10;){
   if(raw[i]!==255)break
   const type=raw[i+1]
   if(type===192||type===194)return [raw.readUInt16BE(i+7),raw.readUInt16BE(i+5)]
   i+=2+raw.readUInt16BE(i+2)
 }
 throw new Error('JPEG dimensions missing at '+path)
}
const html=readFileSync('scripts/gallery.html','utf8')
function page(folder,poses,stats,bedroom=false){
  const photos=poses.map(q=>{
    const file=(bedroom?'B-':'')+code(q.t), path=join(frameDir,file)
    const portrait=bedroom||q.t===0
    const masks=bedroom?bedroomMasks(q.t):privacy.get(q.t)??[]
    const src=bedroom ? join('private/B/frames',String(Math.round(q.t*4)).padStart(4,'0')+'.jpg')
      :join(sourceDir,file+'.jpg')
    assert.deepEqual(sourceSize(src),portrait?[540,960]:[960,540])
    const full=join(folder,file+'.png'),direct=join(folder,file+'-direct.png')
    if(!pageOnly){
      assert(existsSync(full)&&existsSync(direct),file+' needs a matched lighting pair')
      masked(portrait,masks,src,path+'.jpg')
      copyFileSync(full,path+'.png')
      copyFileSync(direct,path+'-direct.png')
      frame(full,path+'-sm.jpg','[0:v]scale=240:-2:flags=lanczos,format=yuvj444p[out]')
    }
    for(const ext of ['.jpg','.png','-direct.png','-sm.jpg'])assert(existsSync(path+ext))
    return {...q,file,masked:!!masks.length}
  })
  const name=bedroom?'bedroom-b.html':'index.html'
  const embedded=JSON.stringify({photos,chrome:stats.chrome,renderSize:stats.size,signature:stats.stats.signature,
    bedroom,paired:!!room}).replaceAll('<','\\u003c')
  writeFileSync(join(out,name),html.replace('/*PROOF_DATA*/',()=>embedded))
  console.log(name,photos.length,'comparisons,',photos.filter(p=>p.masked).length,'masked,',stats.stats.signature)
}
if(room){
  const bRoot=join('private',room)
  const load=file=>JSON.parse(readFileSync(join(bRoot,file+'.json'),'utf8'))
  const stats=load('stats'),poses=load('poses')
  assert(stats.stats.baked&&stats.stats.maskedShadows)
  assert.equal(stats.stats.signature,info.stats.signature,'Both proof sets need the same lighting.')
  assert(poses.length>=6&&poses.every(q=>q.clip==='B'&&Number.isFinite(q.pts)))
  assert.equal(poses.filter(q=>q.reserved).length,2)
  page(bRoot,poses,stats,true)
}
page(root,points,info)
