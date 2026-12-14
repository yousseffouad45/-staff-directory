/* Daily backup (NFR-07: RPO 24 h). Uses SQLite VACUUM INTO, which makes a consistent copy while the server runs. Keeps the last 14. */
const fs=require('fs'),path=require('path');
function backup(db,dir){dir=dir||process.env.BACKUP_DIR||path.join(__dirname,'backups');fs.mkdirSync(dir,{recursive:true});
  const f=path.join(dir,'directory-'+new Date().toISOString().replace(/[:.]/g,'-')+'.db');db.exec("VACUUM INTO '"+f.replace(/'/g,"''")+"'");
  const old=fs.readdirSync(dir).filter(x=>x.endsWith('.db')).sort();while(old.length>14)fs.unlinkSync(path.join(dir,old.shift()));return f}
function schedule(db){setInterval(()=>{try{console.log('backup',backup(db))}catch(e){console.error('backup failed',e.message)}},24*3600*1000).unref()}
if(require.main===module){const {open}=require('./db');console.log('Backup written to',backup(open()))}
module.exports={backup,schedule};
