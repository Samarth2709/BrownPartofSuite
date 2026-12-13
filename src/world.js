import * as T from 'three'
import { collect } from './kit.js'
import { buildArchitecture } from './architecture/index.js'
import { buildContents } from './contents.js'

export function buildWorld({shell=false}={}){
  const scene=new T.Scene()
  scene.name='H206'
  buildArchitecture(scene)
  const daylight=shell?null:buildContents(scene)
  return {...collect(scene),daylight}
}
