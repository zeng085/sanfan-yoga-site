// Never use env.DB, never accept a caller-provided identity or role.
import {beginFactor,factorProof} from './factor.mjs'
import {archiveAPI} from './archive.mjs'
import {inquiryDesk} from './desk.mjs'
import {present} from '../intake.mjs'
const cookie='__Host-sanfan_team'
const ttl=2*3600
const now=()=>Math.floor(Date.now()/1000)
const hex=buf=>Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('')
const random=()=>hex(crypto.getRandomValues(new Uint8Array(24)))
const digest=async text=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))
const setCookie=value=>cookie+'='+value+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(value?ttl:0)
const head={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}
const reply=(data,status=200,session)=>Response.json(data,{status,headers:session===undefined?head:{...head,'Set-Cookie':setCookie(session)}})
const deny=code=>reply({error:code},code)
const handle=/^[a-z][a-z0-9_-]{1,24}$/
const roles=['sales','manager']
function audit(db,actor,action,target){
 return db.prepare('INSERT INTO desk_audit(actor,action,target,created) VALUES(?,?,?,?)').bind(actor,action,target,now())
}
async function login(req,env,data,begin){
 const db=env.TEAM_DB
 if(!env.TEAM_LIMIT||!(await env.TEAM_LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'local'})).success)return deny(429)
 if(typeof data.id!=='string'||!handle.test(data.id)||typeof data.code!=='string'||!/^[-_a-zA-Z0-9]{32,64}$/.test(data.code))return deny(401)
 const user=await db.prepare('SELECT id,role,revision FROM desk_staff WHERE enabled=1 AND id=? AND digest=?').bind(data.id,await digest(data.code)).first()
 if(!user)return deny(401)
 if(begin)return reply(await beginFactor(db,user.id))
 const proof=await factorProof(db,user.id,data.code,data.otp,data.setup)
 if(!proof)return deny(401)
 const token=random()
 await db.batch([
  db.prepare("INSERT INTO desk_audit(actor,action,target,created) SELECT NULL,'expired','',0 WHERE NOT EXISTS(SELECT 1 FROM desk_staff WHERE id=? AND revision=? AND enabled=1)").bind(user.id,user.revision),
  ...proof,
  db.prepare('DELETE FROM desk_sessions WHERE expires<=?').bind(now()),
  db.prepare('INSERT INTO desk_sessions(digest,staff,revision,expires) VALUES(?,?,?,?)').bind(await digest('mfa-v1:'+token),user.id,user.revision,now()+ttl),
  audit(db,user.id,'login',user.id)
 ])
 return reply({ok:true},200,token)
}
async function snapshot(db,user){
 const wide=user.role!=='sales',auth=wide?[]:[user.id]
 const scope=wide?'':' WHERE w.owner=?'
 const [people,records,events]=await db.batch([
  db.prepare('SELECT id,name,role,enabled,revision,EXISTS(SELECT 1 FROM desk_factor WHERE staff=id) AS mfa FROM desk_staff ORDER BY id'),
  db.prepare('SELECT w.* FROM inquiry_work w'+scope+' ORDER BY w.created DESC,w.id DESC').bind(...auth),
  db.prepare('SELECT e.inquiry_id,e.actor,e.recorded AS at,e.owner,e.stage,e.due,e.note,e.channel FROM inquiry_events e JOIN inquiry_work w ON w.id=e.inquiry_id'+scope+' ORDER BY e.version DESC').bind(...auth)
 ])
 const rows=records.results.map(r=>{
  const list=events.results.filter(e=>e.inquiry_id===r.id)
  const history=list.map((e,i)=>{
   const {owner='',stage='new',due=''}=list[i+1]||{}
   return {...e,previous:{owner,stage,due}}
  })
  return present(r,history,user.role==='admin')
 })
 const peopleList=people.results.map(p=>user.role==='admin'?p:{id:p.id,name:p.name,enabled:p.enabled})
 return {me:{id:user.id,role:user.role},people:peopleList,rows}
}
async function staff(db,user,data,guard,req,env){
 if(user.role!=='admin')return deny(403)
 const {id,action,role,name,revision}=data
 if(typeof id!=='string'||!handle.test(id)||id===user.id||['constructor','prototype'].includes(id))return deny(400)
 const code=['create','rotate'].includes(action)?random():null
 const commands=[guard]
 if(action==='rotate'||(['create','role'].includes(action)&&role==='manager')){
  if(!(await env.TEAM_LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'local'})).success)return deny(429)
  if(typeof data.confirmCode!=='string'||!await db.prepare('SELECT id FROM desk_staff WHERE id=? AND digest=?').bind(user.id,await digest(data.confirmCode)).first())return deny(403)
  const proof=await factorProof(db,user.id,data.confirmCode,data.confirmOtp)
  if(!proof)return deny(403)
  commands.push(...proof)
 }
 if(action==='create'){
  if(!roles.includes(role)||typeof name!=='string'||!name.trim()||name.length>32||/[\x00-\x1f<>]/.test(name))return deny(400)
  commands.push(db.prepare('INSERT INTO desk_staff(id,name,role,digest) VALUES(?,?,?,?)').bind(id,name.trim(),role,await digest(code)))
 }else{
  if(!Number.isSafeInteger(revision))return deny(400)
  let assignment,parameter
  if(action==='role'&&roles.includes(role)){assignment='role';parameter=role}
  else if(action==='rotate'){assignment='digest';parameter=await digest(code)}
  else if(action==='enable'||action==='disable'){assignment='enabled';parameter=Number(action==='enable')}
  else return deny(400)
  // NOT NULL assertion aborts the entire batch if the version changed.
  commands.push(db.prepare("INSERT INTO desk_audit(actor,action,target,created) VALUES(?,?,(SELECT id FROM desk_staff WHERE id=? AND revision=? AND role!='admin'),?)").bind(user.id,action==='role'?role:action,id,revision,now()))
  commands.push(db.prepare(`UPDATE desk_staff SET ${assignment}=?,revision=revision+1 WHERE id=? AND revision=? AND role!='admin'`).bind(parameter,id,revision))
  if(action==='rotate')commands.push(db.prepare('DELETE FROM desk_factor WHERE staff=?').bind(id))
  commands.push(db.prepare('DELETE FROM desk_sessions WHERE staff=?').bind(id))
 }
 if(action==='create')commands.push(audit(db,user.id,'create',id))
 await db.batch(commands)
 return reply({ok:true,code})
}
async function handleRequest(req,env){
 const url=new URL(req.url),route=url.pathname.slice('/team/api/'.length)
 if(env.MODE!=='private'||!env.TEAM_DB||env.DB)return deny(404)
 if(req.method!=='POST')return deny(405)
 if(req.headers.get('Origin')!==url.origin||req.headers.get('X-SANFAN-Desk')!=='1'||!/^application\/json(;|$)/i.test(req.headers.get('Content-Type')||''))return deny(403)
 if(!req.body||!req.headers.has('Content-Length')||Number(req.headers.get('Content-Length'))>24000)return deny(413)
 let data
 try{data=await req.json()}catch{return deny(400)}
 if(!data||typeof data!=='object'||Array.isArray(data))return deny(400)
 if(route==='login'||route==='begin')return login(req,env,data,route==='begin')
 const token=req.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-sanfan_team=([a-f0-9]{48})(?:;|$)/)?.[1]
 if(!token)return deny(401)
 const db=env.TEAM_DB,hash=await digest('mfa-v1:'+token)
 const valid='SELECT p.id,p.role FROM desk_sessions s JOIN desk_staff p ON p.id=s.staff AND p.revision=s.revision WHERE s.digest=? AND p.enabled=1 AND s.expires>unixepoch()'
 const user=await db.prepare(valid).bind(hash).first()
 if(!user)return reply({error:401},401,'')
 if(route==='logout'){
  await db.batch([db.prepare('DELETE FROM desk_sessions WHERE digest=?').bind(hash),audit(db,user.id,'logout',user.id)])
  return reply({ok:true},200,'')
 }
 if(route==='snapshot')return reply(await snapshot(db,user))
 if(data.actor!==user.id)return deny(409)
 // Recheck the session inside the write transaction. No audit row is written on success.
 const guard=db.prepare(`INSERT INTO desk_audit(actor,action,target,created) SELECT NULL,'invalid','',0 WHERE NOT EXISTS(${valid})`).bind(hash)
 if(route==='staff')return staff(db,user,data,guard,req,env)
 if(route==='contact'){
  if(typeof data.id!=='string'||!/^SF00\d{12}$/.test(data.id))return deny(400)
  const scope=user.role==='sales'?' AND owner=?':''
  const args=user.role==='sales'?[data.id,user.id]:[data.id]
  const [,result]=await db.batch([guard,
   db.prepare('SELECT email,phone FROM inquiry_work WHERE id=?'+scope).bind(...args),
   db.prepare("INSERT INTO desk_audit(actor,action,target,created) SELECT ?,'contact',id,unixepoch() FROM inquiry_work WHERE id=?"+scope).bind(user.id,...args)])
  return result.results[0]?reply(result.results[0]):deny(404)
 }
 if(['archives','backup','download'].includes(route)){
  if(user.role!=='admin')return deny(403)
  await db.batch([guard,audit(db,user.id,route,route==='download'?String(data.id).slice(0,18):'sanfan')])
  return reply(await archiveAPI(env,route,data.id))
 }
 if(route==='audit'){
  if(user.role!=='admin')return deny(403)
  return reply((await db.prepare('SELECT actor,action,target,created FROM desk_audit ORDER BY id DESC LIMIT 40').all()).results)
 }
 if(route!=='save')return deny(404)
 const {targets,patch}=data
 if(!Array.isArray(targets)||targets.some(t=>!t||typeof t.id!=='string'||!/^SF00\d{12}$/.test(t.id)||!Number.isSafeInteger(t.version))||
  !patch||typeof patch!=='object'||Array.isArray(patch)||Object.keys(patch).some(k=>!['owner','stage','due','channel','note'].includes(k)))return deny(400)
 const who=(await db.prepare('SELECT id,role FROM desk_staff WHERE enabled=1').all()).results
 const roster=Object.fromEntries(who.map(p=>[p.id,p.role==='admin'?'manager':p.role]))
 const guards=[guard]
 if(patch.owner){
  if(typeof patch.owner!=='string'||!Object.hasOwn(roster,patch.owner))return deny(400)
  guards.push(db.prepare("INSERT INTO desk_audit(actor,action,target,created) SELECT NULL,'invalid','',0 WHERE NOT EXISTS(SELECT 1 FROM desk_staff WHERE enabled=1 AND id=?)").bind(patch.owner))
 }
 await inquiryDesk(db,user.id,roster).save(targets,patch,guards)
 return reply({ok:true})
}
export async function teamAPI(req,env){
 try{return await handleRequest(req,env)}
 catch(e){
  if(/UNIQUE constraint|NOT NULL constraint|conflict/.test(e.message))return deny(409)
  return deny(({invalid:400,not_found:404,forbidden:403})[e.message]||503)
 }
}
