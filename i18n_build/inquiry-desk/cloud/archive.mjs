import {decode,b64,seal} from './protect.mjs'
const schema='CREATE TABLE IF NOT EXISTS desk_copies(id TEXT PRIMARY KEY,created INTEGER NOT NULL,kind TEXT NOT NULL,records INTEGER NOT NULL,events INTEGER NOT NULL,checksum TEXT NOT NULL,body TEXT NOT NULL)'
async function target(env){
 if(env.MODE!=='private'||env.DB||!env.TEAM_DB||!env.ARCHIVE_DB||!env.ARCHIVE_PUBLIC)throw Error('wrong_database')
 const db=env.ARCHIVE_DB
 if(await db.prepare("SELECT name FROM sqlite_schema WHERE name IN ('inquiries','desk_staff') LIMIT 1").first())throw Error('wrong_destination')
 await db.prepare(schema).run()
 return db
}
export async function backup(env,manual=false){
 const epoch=Math.floor(Date.now()/1000),kind=manual?'manual':'auto'
 const id=kind+'-'+Math.floor(epoch/(manual?300:86400))
 const db=await target(env)
 if(await db.prepare('SELECT id FROM desk_copies WHERE id=?').bind(id).first())return id
 const src=env.TEAM_DB
 const [rows,history,people,logs]=await src.batch([
  src.prepare('SELECT id,created,locale,source,name,email,phone,company,item,message,details FROM inquiries ORDER BY id'),
  src.prepare('SELECT inquiry_id,version,actor,recorded,owner,stage,due,channel,note FROM inquiry_events ORDER BY inquiry_id,version'),
  src.prepare('SELECT id,name,role,enabled,revision FROM desk_staff ORDER BY id'),
  src.prepare('SELECT id,actor,action,target,created FROM desk_audit ORDER BY id')
 ])
 const data=JSON.stringify({version:1,id,created:epoch,rows:rows.results,events:history.results,people:people.results,audit:logs.results})
 const pub=await crypto.subtle.importKey('spki',decode(env.ARCHIVE_PUBLIC),{name:'RSA-OAEP',hash:'SHA-256'},false,['wrapKey'])
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt'])
 const wrapped=b64(new Uint8Array(await crypto.subtle.wrapKey('raw',key,pub,'RSA-OAEP')))
 const body=JSON.stringify({id,wrapped,cipher:await seal(key,data,'sanfan-v1:'+id)})
 const bytes=new TextEncoder().encode(body)
 if(bytes.length>16777216)throw Error('archive_too_large')
 const checksum=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))
 await db.batch([
  db.prepare('INSERT OR IGNORE INTO desk_copies VALUES(?,?,?,?,?,?,?)').bind(id,epoch,kind,rows.results.length,history.results.length,checksum,body),
  db.prepare("DELETE FROM desk_copies WHERE created<? AND id NOT IN (SELECT id FROM desk_copies WHERE kind='auto' ORDER BY created DESC LIMIT 2)").bind(epoch-30*86400)
 ])
 return id
}
export async function archiveAPI(env,route,id){
 const db=await target(env)
 if(route==='download'){
  if(typeof id!=='string'||!/^(auto|manual)-\d+$/.test(id))throw Error('invalid')
  const row=await db.prepare('SELECT body,checksum FROM desk_copies WHERE id=?').bind(id).first()
  if(!row)throw Error('not_found')
  return row
 }
 if(route==='backup')await backup(env,true)
 return (await db.prepare('SELECT id,kind,records,events,created,checksum FROM desk_copies ORDER BY created DESC LIMIT 40').all()).results
}
