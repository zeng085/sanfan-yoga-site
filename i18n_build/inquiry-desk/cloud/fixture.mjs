import {seed} from '../desk/demo.js'
export async function initialize(db){
 const rows=seed(),events=rows.flatMap(r=>r.events.slice().reverse().map((e,i)=>[r.id,i+1,e.actor,e.at,e.owner,e.stage,e.due,e.channel,e.note]))
 const commands=[]
 for(const [table,fields,values] of [
  ['inquiries','id,created,locale,source,name,email,phone,company,item,message',rows.map(r=>[r.id,Math.floor(r.created/1000),r.locale,r.source,r.name,r.email,r.phone,r.company,r.item,r.message])],
  ['inquiry_events','inquiry_id,version,actor,recorded,owner,stage,due,channel,note',events]
 ]){
  for(let i=0;i<values.length;i+=8){
   const part=values.slice(i,i+8)
   const tokens=part.map(v=>'('+v.map(()=>'?').join(',')+')').join(',')
   commands.push(db.prepare('INSERT INTO '+table+'('+fields+') VALUES '+tokens).bind(...part.flat()))
  }
 }
 await db.batch(commands)
}
