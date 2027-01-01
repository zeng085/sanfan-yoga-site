import {readFileSync} from 'node:fs'
import {openDesk} from './database.mjs'
import {ingest,appendMail} from './intake.mjs'
const db=openDesk()
try{
 const batch=JSON.parse(readFileSync(process.argv[2]||0,'utf8'))
 if(batch.site!=='fjsanfan.com'||batch.provider!=='gmail')throw Error('Wrong source')
 if(batch.mail&&batch.projects)throw Error("Use separate batches")
 console.log(batch.mail?appendMail(db,batch.mail):ingest(db,batch.projects))
}finally{db.sql.close()}
