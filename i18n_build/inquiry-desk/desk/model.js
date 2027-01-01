// Common transition rules. Only an authenticated operator may be passed by a server adapter.
export const stages=['new','working','quoted','won','closed']
export const channels=['note','call','email','chat','meeting']
export const completed=stage=>stage==='won'||stage==='closed'
export const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
export function day(offset=0){
 const d=new Date()
 d.setDate(d.getDate()+offset)
 return dateKey(d)
}
export function change(row,patch,actor,team,now=Date.now()){
 const {owner=row.owner,stage=row.stage,due=row.due,channel='note',note=''}=patch
 if(!team.includes(actor)||!['',...team].includes(owner)||!stages.includes(stage)||!channels.includes(channel))throw Error('invalid')
 if(typeof due!=='string'||(due&&(!/^\d{4}-\d\d-\d\d$/.test(due)||dateKey(new Date(due+'T12:00:00'))!==due)))throw Error('invalid')
 if(typeof note!=='string'||note.length>2000)throw Error('invalid')
 const next=completed(stage)?'':due
 if(!note.trim()&&owner===row.owner&&stage===row.stage&&next===row.due)return row
 const event={actor,at:now,channel,note:note.trim(),stage,owner,due:next,
   previous:{owner:row.owner,stage:row.stage,due:row.due}}
 return {...row,owner,stage,due:next,version:row.version+1,events:[event,...row.events]}
}
export function norm(value){
 return String(value??'').toLowerCase().replaceAll('ı','i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\s._+@()/—-]/g,'')
}
export function matches(row,query){
 const fields=[row.id,row.name,row.company,row.email,row.phone,row.item,...(row.items||[]),row.message,row.source,row.summary,row.market,row.qty,row.action,row.advice,...(row.timeline||[]).map(m=>m.excerpt),...row.events.map(e=>e.note)].map(norm)
 return query.trim().split(/\s+/).every(part=>fields.some(f=>f.includes(norm(part))))
}
