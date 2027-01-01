import {TOTP,Secret} from 'otpauth'
import {derive,open,seal} from './protect.mjs'

const schema='CREATE TABLE IF NOT EXISTS desk_factor(staff TEXT PRIMARY KEY REFERENCES desk_staff(id),wrapped TEXT NOT NULL,step INTEGER NOT NULL)'
export async function beginFactor(db,id){
 await db.prepare(schema).run()
 if(await db.prepare('SELECT staff FROM desk_factor WHERE staff=?').bind(id).first())return {required:true}
 return {required:true,setup:new Secret({size:20}).base32}
}
// The one-time counter is consumed in the same transaction as login or reset.
// Both a duplicate enrollment and a repeated step roll back the whole batch.
export async function factorProof(db,id,code,otp,setup){
 if(typeof otp!=='string'||!/^\d{6}$/.test(otp))return null
 await db.prepare(schema).run()
 const row=await db.prepare('SELECT wrapped,step FROM desk_factor WHERE staff=?').bind(id).first()
 if(row&&setup||!row&&(typeof setup!=='string'||!/^[A-Z2-7]{32}$/.test(setup)))return null
 const context='factor:'+id
 const key=await derive(code,context)
 const secret=row?await open(key,row.wrapped,context):setup
 const timestamp=Date.now()
 const delta=new TOTP({secret,digits:6,period:30,algorithm:'SHA1'}).validate({token:otp,timestamp,window:1})
 if(delta===null)return null
 const step=Math.floor(timestamp/30000)+delta
 if(row&&step<=row.step)return null
 if(row)return [
  db.prepare('INSERT INTO desk_audit(actor,action,target,created) SELECT NULL,?, ?,0 WHERE NOT EXISTS(SELECT 1 FROM desk_factor WHERE staff=? AND step<? AND wrapped=?)').bind('repeat',id,id,step,row.wrapped),
  db.prepare('UPDATE desk_factor SET step=? WHERE staff=?').bind(step,id)
 ]
 return [
  db.prepare('INSERT INTO desk_factor(staff,wrapped,step) VALUES(?,?,?)').bind(id,await seal(key,secret,context),step),
  db.prepare("INSERT INTO desk_audit(actor,action,target,created) VALUES(?,'enroll',?,unixepoch())").bind(id,id)
 ]
}
