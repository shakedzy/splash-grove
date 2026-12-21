import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const types={txt:'text/plain; charset=utf-8',html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg'}
createServer(async(req,res)=>{
  const file=req.url.split('?')[0].slice(1)||'index.html'
  const mime=types[file.split('.').pop()]
  try{
    if(!mime||!/^[-.\w]+$/.test(file))throw Error()
    const data=await readFile(file)
    res.writeHead(200,{'Content-Type':mime})
    res.end(data)
  }catch{res.writeHead(404).end()}
}).listen(5173,'0.0.0.0',()=>console.log('http://localhost:5173'))
