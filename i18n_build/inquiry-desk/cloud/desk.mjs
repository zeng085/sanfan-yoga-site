// Internal data service only. No HTTP route. Identity and roster must come from a trusted server.
import {change} from '../desk/model.js'
export function inquiryDesk(db,identity,roster){
 if(!identity||!Object.hasOwn(roster,identity)||!['manager','sales'].includes(roster[identity]))throw Error('forbidden')
 const manager=roster[identity]==='manager'
 const ids=Object.keys(roster).filter(id=>['manager','sales'].includes(roster[id]))
 async function list({q='',stage='',owner=null,locale='',offset=0}={}){
  const conditions=[],params=[]
  if(!Number.isSafeInteger(offset)||offset<0||typeof q!=='string'||q.length>200)throw Error('invalid')
  for(const [key,value] of [['stage',stage||null],['locale',locale||null],['owner',manager?owner:identity]]){
   if(value!==null){conditions.push('w.'+key+'=?');params.push(value)}
  }
  if(q.trim()){
   const term=q.trim()
   const keys=['name','email','id','phone','company','item','message','source']
   conditions.push('('+keys.map(k=>'instr(lower(w.'+k+'),lower(?))>0').join(' OR ')+
    ' OR EXISTS(SELECT 1 FROM inquiry_events e WHERE e.inquiry_id=w.id AND instr(lower(e.note),lower(?))>0))')
   params.push(...Array(keys.length+1).fill(term))
  }
  const sql='SELECT id,created,locale,name,company,item,owner,stage,due,version FROM inquiry_work w '+
   (conditions.length?'WHERE '+conditions.join(' AND '):'')+' ORDER BY created DESC,id DESC LIMIT 50 OFFSET ?'
  return (await db.prepare(sql).bind(...params,offset).all()).results
 }
 async function read(id){
  const scope=manager?'':' AND owner=?'
  const row=await db.prepare('SELECT * FROM inquiry_work WHERE id=?'+scope).bind(id,...(manager?[]:[identity])).first()
  if(!row)throw Error('not_found')
  const history=await db.prepare('SELECT actor,recorded AS at,channel,note,owner,stage,due FROM inquiry_events WHERE inquiry_id=? AND version<=? ORDER BY version DESC').bind(id,row.version).all()
  const events=history.results.map((e,i,all)=>{
   const {owner='',stage='new',due=''}=all[i+1]||{}
   return {...e,previous:{owner,stage,due}}
  })
  return {...row,events}
 }
 async function save(targets,patch,guards=[]){
  if(!Array.isArray(targets)||!targets.length||targets.length>10||new Set(targets.map(t=>t.id)).size!==targets.length)throw Error('invalid')
  if(!manager&&(targets.length>1||('owner' in patch&&patch.owner!==identity)))throw Error('forbidden')
  const statements=[]
  for(const {id,version} of targets){
   const row=await read(id)
   if(row.version!==version)throw Error('conflict')
   const next=change(row,patch,identity,ids)
   if(next===row)continue
   const event=next.events[0]
   statements.push(db.prepare(`INSERT INTO inquiry_events
    (inquiry_id,version,actor,recorded,owner,stage,due,channel,note) VALUES (?,?,?,?,?,?,?,?,?)`)
    .bind(id,next.version,identity,event.at,next.owner,next.stage,next.due,event.channel,event.note))
  }
  // A concurrent write collides on the next version. A batch rolls back as a unit.
  if(statements.length)try{await db.batch([...guards,...statements])}catch(e){
   if(String(e).includes('UNIQUE constraint failed'))throw Error('conflict')
   throw e
  }
 }
 return {list,read,save}
}
