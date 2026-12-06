import http from 'node:http';
import fs from 'node:fs/promises';
import {resolve, sep, extname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../dist',import.meta.url));
const port=Number(process.env.PORT??8000);
const formats={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png','.webmanifest':'application/manifest+json'};
http.createServer(async(req,res)=>{
  try {
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=resolve(root,'.'+(path==='/'?'/index.html':path));
    if(!file.startsWith(root+sep)){res.writeHead(403).end();return;}
    const contents=await fs.readFile(file);
    res.writeHead(200,{'Content-Type':formats[extname(file)]??'application/octet-stream'}).end(contents);
  }catch{res.writeHead(404).end('Recurso no encontrado');}
}).listen(port,'0.0.0.0',()=>console.log('Local http://localhost:'+port));
