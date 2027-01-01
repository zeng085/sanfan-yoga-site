import {execFile} from 'node:child_process'
import {createServer} from 'node:http'
import {directory,openDesk,bootstrap,environment,read} from './database.mjs'
import {teamAPI} from './cloud/team.mjs'
import {backup} from './cloud/archive.mjs'

const html=read('desk/index.tpl')
const pages=new Map([
 ['/desk/',html],
 ['/team/',html.replace('</head>','<link rel="stylesheet" href="./team.css"></head>').replace('<body>','<body class="shared locked">')],
 ['/team/qr.js',read('node_modules/qrcode-generator/dist/qrcode.mjs')]
])
for(const name of ['app.js','style.css','model.js','team.js','team.css','demo.js']){
 const file=read('desk/'+name)
 if(!name.startsWith('team.'))pages.set('/desk/'+name,file)
 if(name!=='demo.js')pages.set('/team/'+name,file)
}
export function service(env){
 return createServer(async (req,res)=>{
  const host='127.0.0.1:'+req.socket.localPort
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; style-src 'self' 'unsafe-inline'")
  const reject=status=>{res.writeHead(status);res.end()}
  try{
   if(req.headers.host!==host)return reject(403)
   if(req.url==='/'){res.setHeader('Location','/team/');return reject(302)}
   if(pages.has(req.url)&&req.method==='GET'){
    res.setHeader('Content-Type',(req.url.endsWith('/')?'text/html':req.url.endsWith('.css')?'text/css':'text/javascript')+'; charset=utf-8')
    return res.end(pages.get(req.url))
   }
   if(!/^\/team\/api\/[a-z]+$/.test(req.url))return reject(404)
   if(req.method!=='POST')return reject(405)
   const parts=[]
   let size=0
   for await(const chunk of req){
    size+=chunk.length
    if(size>24000)return reject(413)
    parts.push(chunk)
   }
   const request=new Request('http://'+host+req.url,{method:'POST',headers:req.headers,body:Buffer.concat(parts)})
   const result=await teamAPI(request,env)
   res.writeHead(result.status,Object.fromEntries(result.headers))
   res.end(await result.text())
  }catch{reject(500)}
 })
}
if(import.meta.main){
 const db=openDesk(),env=environment(directory,db)
 const server=service(env)
 server.listen(43721,'127.0.0.1',()=>{
  const code=bootstrap(db)
  if(code)console.log('管理员账号 admin\n首次登录码仅显示一次，请保存到密码管理器并绑定验证器。\n'+code)
  console.log('三梵询盘管理 http://127.0.0.1:43721/team/   离线样例 http://127.0.0.1:43721/desk/')
  if(process.platform==='darwin'&&process.argv.includes('--open'))execFile('/usr/bin/open',['http://127.0.0.1:43721/team/'])
  const daily=()=>backup(env).catch(()=>console.error('自动备份失败，请检查剩余空间及密钥。'))
  daily()
  setInterval(daily,3600000).unref()
 })
}
