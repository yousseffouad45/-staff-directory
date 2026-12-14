/* usage: node seed.js [--count 100000] [--fresh]  — loads the 435 real directory rows from ../assets/js/staff-data.js, then adds synthetic staff up to --count. */
const fs=require('fs'),path=require('path'),bcrypt=require('bcryptjs'),{open}=require('./db');
const arg=n=>{const i=process.argv.indexOf('--'+n);return i<0?null:(process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:true)};
const COUNT=+arg('count')||2000,file=process.env.DB_FILE||path.join(__dirname,'data','directory.db');
if(arg('fresh'))for(const e of ['','-wal','-shm'])if(fs.existsSync(file+e))fs.unlinkSync(file+e);
fs.mkdirSync(path.dirname(file),{recursive:true});const db=open(file);
if(db.prepare('SELECT COUNT(*) n FROM staff').get().n>0){console.log('Database already has data. Use --fresh to rebuild.');process.exit(0)}
const win={};new Function('window',fs.readFileSync(path.join(__dirname,'..','assets','js','staff-data.js'),'utf8'))(win);const DATA=win.STAFF;
const UNIS=[['CU','Cairo University','cu.edu.eg'],['ECU','Egyptian Chinese University','ecu.edu.eg'],['BUE','The British University in Egypt','bue.edu.eg'],['AUC','The American University in Cairo','aucegypt.edu'],['GUC','German University in Cairo','guc.edu.eg']];
const FIRST=['Ahmed','Mohamed','Mahmoud','Omar','Youssef','Karim','Tarek','Hassan','Ali','Khaled','Sara','Mona','Nour','Laila','Heba','Dina','Salma','Rania','Amira','Hana'],LAST=['Hassan','Ibrahim','Mostafa','Salem','Nabil','Farouk','Saad','Adel','Fouad','Gamal','Khalil','Mansour','Naguib','Rashed','Soliman','Zaki','Abdelrahman','Elsayed','Hegazy','Lotfy'];
const INT=['Machine learning','Big data','Cybersecurity','Robotics','Software engineering','Signal processing','Networks','Databases','Embedded systems','Energy','Optimization','Computer vision'];
const t0=Date.now();
db.tx(()=>{
 for(const [c,n,d] of UNIS)db.prepare('INSERT INTO university(name,short_name,email_domain) VALUES(?,?,?)').run(n,c,d);
 const uid={},cid={},did={},pid={};for(const u of db.prepare('SELECT * FROM university').all())uid[u.short_name]=u.university_id;
 const ADM=/^(Administrative Officer|Faculty Secretary)/;
 for(const r of DATA){const [,,pl,fac,uni]=r,[pos,dep]=pl.split(' · ');
   if(!pid[pos]){pid[pos]=+db.prepare('INSERT INTO position(title,category) VALUES(?,?)').run(pos,ADM.test(pos)?'Administrative':'Academic').lastInsertRowid}
   const ck=uni+'|'+fac;if(!cid[ck])cid[ck]=+db.prepare('INSERT INTO college(university_id,name) VALUES(?,?)').run(uid[uni],fac).lastInsertRowid;
   const dn=dep||'General Office',dk=ck+'|'+dn;if(!did[dk])did[dk]={id:+db.prepare('INSERT INTO department(college_id,name) VALUES(?,?)').run(cid[ck],dn).lastInsertRowid,uni}}
 const deps=Object.values(did),poss=Object.values(pid),ins=db.prepare('INSERT INTO staff(university_id,department_id,position_id,employee_no,first_name,last_name,academic_title,email,interests,phone) VALUES(?,?,?,?,?,?,?,?,?,?)');
 const fts=db.fts?db.prepare('INSERT INTO staff_fts(rowid,txt) VALUES(?,?)'):null,used=new Set();let n=0;
 const add=(u,d,p,first,last,title,ints,dept,pos)=>{n++;let e=(first+'.'+last).toLowerCase().replace(/[^a-z.]/g,'')+'@'+UNIS.find(x=>x[0]===u)[2],k=1;while(used.has(e)){e=e.replace(/(\d*)@/,(++k)+'@')}used.add(e);
   const id=+ins.run(uid[u],d,p,'E'+n,first,last,title,e,ints,n%3?'+20 2 3000 '+(1000+n%9000):null).lastInsertRowid;if(fts)fts.run(id,[first,last,ints,dept,pos].join(' '));return id};
 const posName=Object.fromEntries(Object.entries(pid).map(([k,v])=>[v,k]));
 for(const r of DATA){const [,nm,pl,fac,uni,ints]=r,[pos,dep]=pl.split(' · '),m=nm.match(/^(Prof\.|Dr\.|Mr\.|Ms\.|Mrs\.|Eng\.)\s+/),name=m?nm.slice(m[0].length):nm,parts=name.split(' ');
   add(uni,did[uni+'|'+fac+'|'+(dep||'General Office')].id,pid[pos],parts[0],parts.slice(1).join(' ')||parts[0],m?m[1]:null,(ints||[]).join(', '),dep||'',pos)}
 while(n<COUNT){const d=deps[(Math.random()*deps.length)|0],p=poss[(Math.random()*poss.length)|0],f=FIRST[(Math.random()*FIRST.length)|0],l=LAST[(Math.random()*LAST.length)|0]+(n%7?'':' '+LAST[(n/7|0)%LAST.length]);
   add(d.uni,d.id,p,f,l,n%4?null:'Dr.',INT[n%12]+', '+INT[(n*7+3)%12],'',posName[p])}
 const role=n=>db.prepare('SELECT role_id FROM role WHERE name=?').get(n).role_id,h=p=>bcrypt.hashSync(p,10);
 const cuDept=db.prepare("SELECT d.department_id id FROM department d JOIN college c USING(college_id) WHERE d.name='Computer Engineering' AND c.university_id=?").get(uid.CU);
 const acc=db.prepare('INSERT INTO user_account(role_id,university_id,department_id,email,password_hash) VALUES(?,?,?,?,?)');
 acc.run(role('SuperAdmin'),null,null,'super@platform.org',h('Admin@12345'));acc.run(role('UniAdmin'),uid.CU,null,'uadmin@cu.edu.eg',h('Admin@12345'));acc.run(role('DeptAdmin'),uid.CU,cuDept?cuDept.id:null,'dadmin@cu.edu.eg',h('Admin@12345'));
 const ah=db.prepare("SELECT staff_id,email FROM staff WHERE email='ahmed.hassan@cu.edu.eg'").get();if(ah){const u=+acc.run(role('Staff'),uid.CU,null,ah.email,h('Staff@12345')).lastInsertRowid;db.prepare('UPDATE staff SET user_id=? WHERE staff_id=?').run(u,ah.staff_id)}
});
console.log('Seeded',db.prepare('SELECT COUNT(*) n FROM staff').get().n,'staff in',((Date.now()-t0)/1000).toFixed(1)+'s ->',file);
