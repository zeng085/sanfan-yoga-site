"""Restore only a SANFAN encrypted backup to a NEW isolated SQLite file. No network."""
import base64,json,hashlib,os,sqlite3,sys,tempfile
from pathlib import Path
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

def require(value):
 if not value:raise ValueError('Archive validation failed')
def decode(text):return base64.b64decode(text,validate=True)
def restore(archive,keypath,dest,checksum):
 body=archive.read_bytes()
 require(len(body)<=16777216 and hashlib.sha256(body).digest()==decode(checksum))
 package=json.loads(body)
 key=serialization.load_pem_private_key(keypath.read_bytes(),password=None)
 sha=hashes.SHA256()
 aes=key.decrypt(decode(package['wrapped']),padding.OAEP(mgf=padding.MGF1(sha),algorithm=sha,label=None))
 version,iv,cipher=package['cipher'].split('.')
 require(version=='v1')
 payload=json.loads(AESGCM(aes).decrypt(decode(iv),decode(cipher),('sanfan-v1:'+package['id']).encode()))
 require(payload['version']==1 and payload['id']==package['id'])
 schema=Path(__file__).with_name('team.sql').read_text()
 with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
  stage=Path(tmp)/'drill.sqlite'
  db=sqlite3.connect(stage)
  try:
   db.execute('PRAGMA foreign_keys=ON')
   db.executescript(schema[schema.index('CREATE TABLE inquiries'):])
   db.executescript(Path(__file__).with_name('desk.sql').read_text())
   db.executescript('CREATE TABLE inactive_roster(id TEXT PRIMARY KEY,name TEXT,role TEXT,enabled INTEGER,revision INTEGER); CREATE TABLE archived_audit(id INTEGER PRIMARY KEY,actor TEXT,action TEXT,target TEXT,created INTEGER);')
   with db:
    for k,table in [('rows','inquiries'),('events','inquiry_events'),('people','inactive_roster'),('audit','archived_audit')]:
     cols=[r[1] for r in db.execute('PRAGMA table_info('+table+')')]
     for row in payload[k]:
      require(set(row)==set(cols))
      db.execute('INSERT INTO '+table+' VALUES('+','.join('?'*len(cols))+')',[row[c] for c in cols])
     require(db.execute('SELECT count(*) FROM '+table).fetchone()[0]==len(payload[k]))
   require(db.execute('PRAGMA integrity_check').fetchone()==('ok',))
   require(not db.execute('PRAGMA foreign_key_check').fetchall())
   require(not db.execute('SELECT inquiry_id FROM inquiry_events GROUP BY inquiry_id HAVING min(version)!=1 OR max(version)!=count(*)').fetchall())
   require(not db.execute("SELECT actor FROM inquiry_events WHERE actor NOT IN (SELECT id FROM inactive_roster) OR (owner!='' AND owner NOT IN (SELECT id FROM inactive_roster))").fetchall())
   locales=dict(db.execute('SELECT locale,count(*) FROM inquiry_work GROUP BY locale'))
  finally:db.close()
  stage.chmod(0o600)
  os.link(stage,dest) # Fails if the destination already exists.
 return dict(snapshot=payload['id'],locales=locales,events=len(payload['events']),audit=len(payload['audit']),employees=len(payload['people']),sessions=0)
if __name__=='__main__':
 if len(sys.argv)!=5:sys.exit('python3 cloud/recover.py ARCHIVE PRIVATE_KEY NEW_SQLITE_FILE EXPECTED_SHA256_BASE64')
 print(json.dumps(restore(*map(Path,sys.argv[1:4]),sys.argv[4])))
