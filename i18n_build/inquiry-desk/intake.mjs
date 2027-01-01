import {digest} from './database.mjs'

const redact=value=>String(value).replace(/[\w.+%-]+@[\w.-]+\.[a-z]{2,}/gi,'[邮箱]').replace(/\+?\d[\d ().-]{7,}\d/g,'[号码]')
const text=value=>redact(value||'').trim()
function cleanBody(body){
 if(/password|one.time code|passcode|login code|密码|验证码|bank details|routing number|iban:|swift code/i.test(body||''))return '此邮件可能含登录或账户信息，请在 Gmail 内核实原文。'
 return text(body).replace(/https?:\/\/\S+/gi,'[链接]')
}
export function validLink(m){
 if(!m.url)return false
 try{
  const url=new URL(m.url)
  return url.origin==='https://mail.google.com'&&!url.username&&!url.password&&
   url.pathname==='/mail/u/'&&url.hash==='#all/'+m.id&&
   [...url.searchParams].length===1&&/^[^\s@]+@[^\s@]+$/.test(url.searchParams.get('authuser')||'')
 }catch{return false}
}
export function present(row,events,admin=false){
 const {details,...r}=row
 const {market,summary,segment,qty,lastBuyer,lastStaff,inbound,staff,timeline=[],action,advice,imported}=JSON.parse(details)
 return {...r,email:'••••@••••',phone:'•••• ••••',events,items:[r.item,r.item,r.item],market:market||'—',summary,segment,qty,lastBuyer,lastStaff,inbound,staff,action,advice,imported,
  timeline:timeline.map(m=>({date:m.date,staff:m.staff,subject:m.subject,excerpt:m.excerpt,
   ...(admin&&validLink(m)?{url:m.url}:{})}))}
}
const check=value=>{if(!value)throw Error('Invalid SANFAN import')}
export const segments=['批量需求','阶梯询价','试样小单','一件代发','待确认']
function normalize(project){
 const {key,email,locale='en',messages,replies=[],segment}=project
 check(/^gmail:[a-f0-9]{12,32}$/.test(key)&&typeof email==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
 check(typeof locale==='string'&&/^[a-z]{2}$/.test(locale)&&segments.includes(segment)&&text(project.item))
 check(Array.isArray(messages)&&messages.length&&Array.isArray(replies))
 const ids=new Set()
 for(const m of [...messages,...replies]){
  check(/^[a-f0-9]{12,32}$/.test(m.id)&&!ids.has(m.id)&&Number.isSafeInteger(m.date)&&m.date>0&&m.date<8640000000000000)
  ids.add(m.id)
 }
 const ordered=[...messages].sort((a,b)=>a.date-b.date)
 const first=ordered[0].date,lastBuyer=ordered.at(-1).date
 const staff=replies.filter(m=>m.date>=first)
 const lastStaff=Math.max(0,...staff.map(m=>m.date))
 const message=ordered.map(m=>new Date(m.date).toISOString().slice(0,10)+' UTC · '+text(m.subject)+'\n'+cleanBody(m.body)).reverse().join('\n\n')
 const timeline=[...ordered.map(m=>({...m,staff:false})),...staff.map(m=>({...m,staff:true}))]
  .sort((a,b)=>b.date-a.date).map(m=>({
   id:m.id,date:m.date,staff:m.staff,subject:text(m.subject).slice(0,200),
   excerpt:cleanBody(m.body).slice(0,500),url:validLink(m)?m.url:null
  }))
 const action=project.action||(!lastStaff?'核查首回':lastBuyer>lastStaff?'待我方回复':'待客户回复')
 check(['核查首回','待我方回复','待客户回复','内部处理','暂缓跟进','已知悉'].includes(action))
 const imported=Number.isSafeInteger(project.imported)?project.imported:0
 const details={key,action,advice:text(project.advice),imported,timeline,market:text(project.market),segment,qty:text(project.qty),summary:text(project.summary),inbound:ordered.length,staff:staff.length,lastBuyer,lastStaff,ids:[...ids].sort()}
 return ['SF00'+(BigInt('0x'+digest(key).slice(0,15))%1000000000000n).toString().padStart(12,'0'),
  Math.floor(first/1000),locale,project.form?'Formspree · Gmail':'Gmail',text(project.name)||'待核实',email.toLowerCase(),project.phone||'',
  text(project.company),text(project.item),message,JSON.stringify(details)]
}
// Reimport the complete correspondence for a project. Never discard a message,
// change ownership or overwrite a salesperson's stage, notes or reminders.
export function ingest(db,projects){
 check(Array.isArray(projects))
 const normalized=projects.map(normalize)
 return db.transaction(()=>{
  const byMessage=new Map()
  for(const row of db.sql.prepare('SELECT id,details FROM inquiries').all()){
   for(const message of JSON.parse(row.details).ids||[])byMessage.set(message,row.id)
  }
  const counts={added:0,updated:0,unchanged:0}
  for(const values of normalized){
   const id=values[0],ids=JSON.parse(values.at(-1)).ids
   for(const message of ids){
    check(!byMessage.has(message)||byMessage.get(message)===id)
    byMessage.set(message,id)
   }
   const prev=db.sql.prepare('SELECT * FROM inquiries WHERE id=?').get(id)
   if(prev){
    const old=JSON.parse(prev.details)
    check(prev.email===values[5]&&old.ids.every(m=>ids.includes(m))&&(!old.key||old.key===JSON.parse(values.at(-1)).key))
    if(Object.values(prev).every((v,i)=>v===values[i])){counts.unchanged++;continue}
    db.sql.prepare('UPDATE inquiries SET created=?,locale=?,source=?,name=?,email=?,phone=?,company=?,item=?,message=?,details=? WHERE id=?').run(...values.slice(1),id)
    counts.updated++
   }else{
    db.sql.prepare('INSERT INTO inquiries VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(...values)
    counts.added++
   }
   db.sql.prepare("INSERT INTO desk_audit(actor,action,target,created) VALUES('local','import',?,unixepoch())").run(id)
  }
  return counts
 })
}

// Append verified Gmail messages by a known message in the same project.
// Participant and workspace must match. An unknown thread requires review.
export function appendMail(db,entries){
 check(Array.isArray(entries))
 return db.transaction(()=>{
  const byId=new Map(),counts={added:0,unchanged:0}
  for(const r of db.prepare('SELECT id,email,details FROM inquiries').all().results){
   const details=JSON.parse(r.details)
   const project={...r,details}
   for(const id of details.ids||[])byId.set(id,project)
  }
  for(const m of entries){
   const row=byId.get(m.relatedId)
   check(row&&row.email===m.customer?.toLowerCase()&&typeof m.staff==='boolean')
   const d=row.details
   check(validLink(m)&&/^[a-f0-9]{12,32}$/.test(m.id)&&Number.isSafeInteger(m.date)&&m.date>0&&m.date<8640000000000000)
   const original=d.timeline.find(t=>validLink(t))
   check(original&&new URL(original.url).search===new URL(m.url).search)
   if(byId.has(m.id)){
    check(byId.get(m.id)===row)
    counts.unchanged++
    continue
   }
   const latest=Math.max(d.lastBuyer,d.lastStaff)
   const subject=text(m.subject).slice(0,200),body=cleanBody(m.body)
   check(body&&m.date>=Math.min(...d.timeline.map(t=>t.date)))
   d.timeline.push({id:m.id,date:m.date,staff:m.staff,subject,excerpt:body.slice(0,500),url:m.url})
   d.timeline.sort((a,b)=>b.date-a.date)
   d.ids.push(m.id)
   byId.set(m.id,row)
   if(m.staff){d.staff++;d.lastStaff=Math.max(m.date,d.lastStaff)}
   else{d.inbound++;d.lastBuyer=Math.max(m.date,d.lastBuyer)}
   if(m.date>=latest){
    d.action=m.action||(m.staff?'待客户回复':'待我方回复')
    check(['待客户回复','待我方回复','已知悉','内部处理','暂缓跟进'].includes(d.action))
    d.advice=text(m.advice)
   }
   d.imported=Date.now()
   const add=m.staff?'':new Date(m.date).toISOString().slice(0,10)+' UTC · '+subject+'\n'+body+'\n\n'
   db.prepare('UPDATE inquiries SET details=?,message=?||message WHERE id=?').bind(JSON.stringify(d),add,row.id).run()
   db.prepare("INSERT INTO desk_audit(actor,action,target,created) VALUES('local','mail',?,unixepoch())").bind(row.id).run()
   counts.added++
  }
  return counts
 })
}
