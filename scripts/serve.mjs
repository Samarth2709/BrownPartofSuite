// Serve only the production bundle, on IPv4 loopback. No directory browsing.
import {createServer} from 'node:http'
import {readFileSync,realpathSync,createReadStream,statSync} from 'node:fs'
import {dirname,sep,join,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
const port=Number(process.env.PORT||process.argv[2]||4206)
let root
try{root=realpathSync(join(dirname(fileURLToPath(import.meta.url)),'../dist'));readFileSync(join(root,'index.html'))}
catch{console.error('Build the scene with npm run build first.');process.exit(1)}
const mime={'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.html':'text/html','.webp':'image/webp','.jpg':'image/jpeg','.json':'application/json','.woff2':'font/woff2','.wasm':'application/wasm'}
const server=createServer((req,res)=>{
  function stop(n){res.writeHead(n);res.end()}
  if(!['127.0.0.1','localhost'].includes((req.headers.host||'').split(':')[0]))return stop(403)
  if(!['HEAD','GET'].includes(req.method))return stop(405)
  try {
    const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
    const path=realpathSync(join(root,pathname==='/'?'index.html':pathname))
    if(!path.startsWith(root+sep))return stop(404)
    const info=statSync(path)
    if(!info.isFile())return stop(404)
    res.setHeader('Content-Type',mime[extname(path)]||'application/octet-stream')
    res.setHeader('Content-Length',info.size)
    res.setHeader('Cache-Control','private, no-cache')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; frame-ancestors 'none'; connect-src 'self'")
    const etag='"'+info.size+'-'+Math.round(info.mtimeMs)+'"'
    res.setHeader('ETag',etag)
    if(req.headers['if-none-match']===etag)return stop(304)
    if(req.method==='HEAD')return stop(200)
    createReadStream(path).on('error',()=>res.destroy()).pipe(res)
  } catch{stop(404)}
})
server.on('error',err=>{console.error(err.message);process.exitCode=1})
server.listen(port,'127.0.0.1',()=>console.log('H206  http://127.0.0.1:'+port+'/'))
