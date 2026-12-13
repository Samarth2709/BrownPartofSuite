// Validate before Vite clears the previous production bundle. Door hardware,
// geometry and all light metadata must agree with the transport on disk.
import {readFileSync,statSync} from 'node:fs'
import {buildWorld} from '../../src/world.js'
import {bakeFormat,collect} from '../../src/lighting/scene.js'
const path=new URL('../../public/gi/',import.meta.url)
const w=buildWorld()
const {signature,staticCorners}=collect(w.scene,w.lights)
const meta=JSON.parse(readFileSync(new URL('lighting.json',path),'utf8'))
if(signature!==meta.signature||staticCorners!==meta.staticCorners||meta.format!==bakeFormat||
    !statSync(new URL('radiance.bin.gz',path)).size){
  console.error('Lighting is out of date. Expected '+signature+', found '+meta.signature+
    '. Run npm run bake before building. The previous build is intact.')
  process.exitCode=1
} else console.log('Lighting and geometry agree. '+signature)
