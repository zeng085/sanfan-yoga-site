import {TOTP} from 'otpauth'
import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
export function fixtures(){
 const codes={},sql=[]
 for(const id of ['admin','lin','chen','ay','leo']){
  codes[id]=randomBytes(24).toString('hex')
  const digest=createHash('sha256').update(codes[id]).digest('hex')
  sql.push("INSERT INTO desk_staff(id,name,role,digest) VALUES('"+id+"','"+id+"','"+(id==='admin'?'admin':id==='lin'?'manager':'sales')+"','"+digest+"');")
 }
 return {codes,sql:sql.join('\n')}
}
export async function checkTeam(url,codes,schedule){
 const cookies={}
 async function api(id,route,body={},status=200,origin=url){
  const r=await fetch(url+'/team/api/'+route,{method:'POST',headers:{Origin:origin,'X-SANFAN-Desk':'1','Content-Type':'application/json',Cookie:cookies[id]||''},body:JSON.stringify({actor:id,...body})})
  assert.equal(r.status,status,id+' '+route+' '+(body.action||'')+' returned '+r.status)
  assert.match(r.headers.get('cache-control'),/no-store/)
  if(route==='login'&&r.ok){
   const header=r.headers.get('set-cookie')
   for(const s of ['HttpOnly','Secure','SameSite=Strict','__Host-'])assert(header.includes(s))
   cookies[id]=header.split(';')[0]
  }
  return r.json()
 }
 const snap=(id,status)=>api(id,'snapshot',{},status)
 const secrets={},steps={}
 function otp(id){
  const step=Math.max(Math.floor(Date.now()/30000)-1,(steps[id]||0)+1)
  steps[id]=step
  return new TOTP({secret:secrets[id]}).generate({timestamp:step*30000})
 }
 async function login(id,status=200){
  const code=codes[id]
  if(status!==200)return api(id,'login',{id,code},status)
  const {setup}=await api(id,'begin',{id,code})
  if(setup){secrets[id]=setup;steps[id]=0}
  const token=otp(id)
  await api(id,'login',{id,code,setup,otp:token})
  if(id==='admin'){
   await api(id,'login',{id,code,otp:token},401)
   assert(!('setup' in await api(id,'begin',{id,code})))
   await api(id,'login',{id,code},401)
  }
 }
 const staff=(id,action,revision,role,status)=>api('admin','staff',{id,name:'Test',action,revision,role,...(action==='rotate'||role==='manager'?{confirmCode:codes.admin,confirmOtp:otp('admin')}:{})},status)
 const save=(id,row,patch,status)=>api(id,'save',{targets:[{id:row.id,version:row.version}],patch},status)
 await snap('admin',401)
 await api('admin','login',{id:'admin',code:codes.ay},401)
 await api('admin','login',{},403,'https://example.invalid')
 for(const id of ['admin','lin','chen','ay'])await login(id)
 const first=await snap('admin')
 assert.equal(first.rows.length,18)
 for(const loc of ['zh','tr','en'])assert.equal(first.rows.filter(r=>r.locale===loc).length,6)
 assert.equal((await snap('lin')).rows.length,18)
 assert(!JSON.stringify(first).includes('digest'))
 const sales=await snap('chen')
 assert(sales.rows.length&&sales.rows.every(r=>r.owner==='chen'))
 assert(!sales.people.some(t=>'role' in t))
 await api('chen','audit',{},403)
 await api('lin','staff',{},403)
 await api('chen','save',{actor:'admin'},409)
 assert(!JSON.stringify(first).includes('@example.invalid'))
 const row=sales.rows[0]
 await api('ay','contact',{id:row.id},404)
 assert((await api('chen','contact',{id:row.id})).email.endsWith('@example.invalid'))
 await api('lin','archives',{},403)
 await api('chen','backup',{},403)
 await api('ay','download',{id:'auto-1'},403)
 await api('admin','staff',{id:'ay',action:'rotate',revision:1},403)
 await api('admin','staff',{id:'testxx',name:'Trial',action:'create',role:'manager'},403)
 await save('ay',row,{stage:'closed'},404)
 await save('chen',row,{owner:'lin'},403)
 const replies=await Promise.all(['lin','chen'].map(async id=>{
  const r=await fetch(url+'/team/api/save',{method:'POST',headers:{Origin:url,'X-SANFAN-Desk':'1','Content-Type':'application/json',Cookie:cookies[id]},body:JSON.stringify({actor:id,targets:[{id:row.id,version:row.version}],patch:{note:id+' İzmir'}})})
  return r.status
 }))
 assert.deepEqual([...replies].sort(),[200,409])
 const next=(await snap('lin')).rows.find(r=>r.id===row.id)
 assert.equal(next.events[0].note,(replies[0]===200?'lin':'chen')+' İzmir')
 assert.equal(next.version,row.version+1)
 await save('lin',next,{owner:'ay'})
 await api('chen','contact',{id:row.id},404)
 assert(!(await snap('chen')).rows.some(r=>r.id===row.id))
 assert((await snap('ay')).rows.some(r=>r.id===row.id))
 codes.test=(await staff('test','create',null,'sales')).code
 await login('test')
 assert.equal((await snap('test')).rows.length,0)
 await staff('test','role',1,'manager')
 await snap('test',401)
 await login('test')
 assert.equal((await snap('test')).rows.length,18)
 await staff('test','disable',1,null,409)
 await staff('test','disable',2)
 await snap('test',401)
 await login('test',401)
 await staff('test','enable',3)
 await login('test')
 const result=await staff('test','rotate',4)
 await snap('test',401)
 await login('test',401)
 codes.test=result.code
 await login('test')
 await api('test','logout')
 await snap('test',401)
 assert((await api('admin','audit')).some(e=>e.action==='rotate'&&e.target==='test'))
 await schedule()
 await schedule()
 const copies=await api('admin','backup')
 assert.equal(copies.filter(x=>x.kind==='auto').length,1)
 assert.equal(copies.filter(x=>x.kind==='manual').length,1)
 const record=copies[0]
 const copy=await api('admin','download',{id:record.id})
 assert.equal(createHash('sha256').update(copy.body).digest('base64'),record.checksum)
 assert(!copy.body.includes('example.invalid')&&!copy.body.includes('desk_sessions')&&!copy.body.includes(secrets.admin))
 console.log('MFA, replay, step-up, masked contacts, audited reveal, scheduled + manual archive passed')
 console.log('Team sandbox: scope, concurrent edits, transfer, role changes, account lifecycle, session revocation and audit passed')
}
