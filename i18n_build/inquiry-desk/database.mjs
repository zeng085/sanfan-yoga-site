import {DatabaseSync} from 'node:sqlite'
import {readFileSync,mkdirSync,chmodSync,existsSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash,generateKeyPairSync,randomBytes} from 'node:crypto'

export const directory=resolve(process.env.SANFAN_DESK_HOME||'.local')
export const digest=s=>createHash('sha256').update(s).digest('hex')
export const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')

// The original desk uses D1-style prepared statements. Execute the complete
// batch on a single local connection, including the revision and session checks.
export function connect(path){
 const sql=new DatabaseSync(path)
 sql.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON')
 function prepare(query){
  const stmt=sql.prepare(query)
  const bound=(...params)=>({
   bind:bound,first:()=>stmt.get(...params),run:()=>stmt.run(...params),
   all:()=>({results:stmt.all(...params)})
  })
  return bound()
 }
 function transaction(fn){
  sql.exec('BEGIN IMMEDIATE')
  try{const result=fn();sql.exec('COMMIT');return result}
  catch(err){sql.exec('ROLLBACK');throw err}
 }
 return {sql,prepare,transaction,batch:items=>transaction(()=>items.map(i=>i.all()))}
}
export function openDesk(root=directory){
 process.umask(0o077)
 mkdirSync(root,{recursive:true,mode:0o700})
 chmodSync(root,0o700)
 const db=connect(join(root,'sanfan.sqlite'))
 db.transaction(()=>{
  const version=db.sql.prepare('PRAGMA user_version').get().user_version
  if(version===0)db.sql.exec(read('cloud/team.sql')+read('cloud/desk.sql')+'PRAGMA application_id=1397113921; PRAGMA user_version=1')
  if(version>1||db.sql.prepare('PRAGMA application_id').get().application_id!==1397113921)throw Error('Not a SANFAN desk')
 })
 return db
}
export function bootstrap(db){
 if(db.prepare("SELECT id FROM desk_staff WHERE role='admin'").first())return
 const code=randomBytes(24).toString('hex')
 db.prepare("INSERT INTO desk_staff(id,name,role,digest) VALUES('admin','三梵管理员','admin',?)").bind(digest(code)).run()
 return code
}
export function environment(root,db){
 const pub=join(root,'archive.pub')
 if(!existsSync(pub)){
  const pair=generateKeyPairSync('rsa',{modulusLength:3072})
  writeFileSync(join(root,'recovery.pem'),pair.privateKey.export({format:'pem',type:'pkcs8'}),{flag:'wx',mode:0o600})
  writeFileSync(pub,pair.publicKey.export({format:'der',type:'spki'}).toString('base64'),{flag:'wx'})
 }
 let since=Date.now(),count=0
 return {MODE:'private',TEAM_DB:db,ARCHIVE_DB:connect(join(root,'backups.sqlite')),ARCHIVE_PUBLIC:readFileSync(pub,'utf8'),
  TEAM_LIMIT:{limit(){
   if(Date.now()-since>=60000){since=Date.now();count=0}
   return {success:++count<=30}
  }}}
}
