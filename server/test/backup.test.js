const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),make=require('./fixture'),{backup}=require('../backup'),{DatabaseSync}=require('node:sqlite');
test('backup writes a consistent copy that can be opened and keeps only the last 14',()=>{const {db}=make(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'bk-'));
  const f=backup(db,dir);const copy=new DatabaseSync(f);assert.equal(copy.prepare('SELECT COUNT(*) n FROM staff').get().n,3);copy.close();
  for(let i=0;i<16;i++)fs.writeFileSync(path.join(dir,'directory-2020-01-'+String(i+10).padStart(2,'0')+'.db'),'x');backup(db,dir);assert.ok(fs.readdirSync(dir).filter(x=>x.endsWith('.db')).length<=14)});
