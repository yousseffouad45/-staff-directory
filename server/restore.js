/* usage: node restore.js backups/directory-....db  (stop the server first; RTO target 4 h) */
const fs=require('fs'),path=require('path');const src=process.argv[2];if(!src||!fs.existsSync(src)){console.error('usage: node restore.js <backup.db>');process.exit(1)}
const dst=process.env.DB_FILE||path.join(__dirname,'data','directory.db');fs.mkdirSync(path.dirname(dst),{recursive:true});for(const e of ['','-wal','-shm'])if(fs.existsSync(dst+e))fs.unlinkSync(dst+e);fs.copyFileSync(src,dst);console.log('Restored',src,'->',dst);
