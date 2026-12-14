const {DatabaseSync}=require('node:sqlite'),fs=require('fs'),path=require('path');
function open(file){const db=new DatabaseSync(file||process.env.DB_FILE||path.join(__dirname,'data','directory.db'));
  db.exec('PRAGMA journal_mode=WAL;PRAGMA synchronous=NORMAL;PRAGMA busy_timeout=5000;');db.exec(fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8'));
  let fts=true;try{db.exec("CREATE VIRTUAL TABLE IF NOT EXISTS staff_fts USING fts5(txt,tokenize='unicode61 remove_diacritics 2',prefix='2 3')")}catch(e){fts=false}
  for(const r of ['Staff','DeptAdmin','UniAdmin','SuperAdmin'])db.prepare('INSERT OR IGNORE INTO role(name) VALUES(?)').run(r);
  db.fts=fts;db.tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}};return db}
module.exports={open};
