import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {openDesk,environment} from './database.mjs'
import {ingest,present} from './intake.mjs'
import {service} from './server.mjs'
import {fixtures,checkTeam} from './cloud/team-check.mjs'
import {initialize} from './cloud/fixture.mjs'
import {backup} from './cloud/archive.mjs'

function temp(t){
 const root=mkdtempSync(join(tmpdir(),'sanfan-test-'))
 const db=openDesk(root)
 t.after(()=>{db.sql.close();rmSync(root,{recursive:true,force:true})})
 return {db,root}
}
test('private database, deduplication, rollback and history',t=>{
 const {db,root}=temp(t)
 const p={key:'gmail:1111111111111111',segment:'批量需求',email:'customer@example.invalid',item:'TPE',
  messages:[{date:Date.now(),id:'1111111111111111',body:'300 mats customer@example.invalid'}]}
 assert.equal(ingest(db,[p,p]).added,1)
 const row=db.prepare('SELECT * FROM inquiry_work').first()
 assert(!JSON.stringify(present(row,[])).includes(p.email))
 db.prepare("INSERT INTO inquiry_events VALUES(?,1,'lin',1,'lin','quoted','','email','note')").bind(row.id).run()
 p.replies=[{date:Date.now(),id:'2222222222222222'}]
 assert.equal(ingest(db,[p]).updated,1)
 assert.throws(()=>ingest(db,[{...p,key:'gmail:3333333333333333'}]))
 assert.throws(()=>ingest(db,[{...p,replies:[]}]))
 const other=openDesk(root)
 assert.equal(other.prepare('SELECT stage FROM inquiry_work').first().stage,'quoted')
 other.sql.close()
})
test('staff workflow and backups',async t=>{
 const {root,db}=temp(t)
 const env=environment(root,db)
 env.TEAM_LIMIT.limit=()=>({success:true})
 const {sql,codes}=fixtures()
 db.sql.exec(sql)
 await initialize(db)
 const server=service(env).listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>{server.close();env.ARCHIVE_DB.sql.close()})
 const url='http://127.0.0.1:'+server.address().port
 for(const file of ['/cloud/team.sql','/team/demo.js','/.local/sanfan.sqlite','/recovery.pem'])assert.equal((await fetch(url+file)).status,404)
 await checkTeam(url,codes,()=>backup(env))
})

test('Gmail timeline, account guard, duplicate and out-of-order events',async t=>{
 const {db}=temp(t)
 const {appendMail}=await import('./intake.mjs')
 const id='abc1234567890abc',date=Date.now(),customer='buyer@example.invalid'
 const url='https://mail.google.com/mail/u/?authuser=account%40example.invalid#all/'
 ingest(db,[{key:'gmail:'+id,segment:'批量需求',email:customer,item:'PU',messages:[{date,id,url:url+id,body:'300 mats'}]}])
 const view=admin=>present(db.prepare('SELECT * FROM inquiry_work').first(),[],admin)
 const sent={relatedId:id,id:id+'1',url:url+id+'1',date:date+200,customer,staff:true,body:'password: secret'}
 assert.equal(appendMail(db,[sent,sent]).added,1)
 assert.equal(view().action,'待客户回复')
 assert(!JSON.stringify(view()).includes('secret'))
 assert(!view().timeline[0].url)
 assert.equal(view(true).timeline[0].url,sent.url)
 const answer={...sent,id:id+'2',url:url+id+'2',date:date+300,staff:false,body:'Need a sample'}
 assert.throws(()=>appendMail(db,[answer,{...answer,customer:'different@example.invalid'}]))
 assert.throws(()=>appendMail(db,[{...answer,url:answer.url.replace('account','other')}]))
 assert.throws(()=>appendMail(db,[{...answer,url:answer.url.replace('mail.google.com','bad.invalid')}]))
 assert.equal(view().timeline.length,2)
 appendMail(db,[answer,{...sent,id:id+'3',url:url+id+'3',date:date+100}])
 assert.equal(view().action,'待我方回复')
 assert.equal(view().timeline[0].excerpt,'Need a sample')
})
