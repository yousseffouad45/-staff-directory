/* Business logic: classes follow SRS Figure 6 (User > DepartmentAdmin > UniversityAdmin > SuperAdmin; services). */
const crypto=require('crypto'),bcrypt=require('bcryptjs');
const RANK={Staff:0,DeptAdmin:1,UniAdmin:2,SuperAdmin:3},IDLE=30*60*1000,HASH_COST=+process.env.BCRYPT_COST||10;
const sha=s=>crypto.createHash('sha256').update(s).digest('hex'),rnd=n=>crypto.randomBytes(n).toString('hex');
class AppError extends Error{constructor(status,msg){super(msg);this.status=status}}
const bad=(m,s=400)=>{throw new AppError(s,m)};
const POLICY='Password needs at least 10 characters with letters and digits, and must differ from your last three passwords.';
const okPw=p=>typeof p==='string'&&p.length>=10&&/[A-Za-z]/.test(p)&&/\d/.test(p);
/* ---------- services ---------- */
class AuditLog{constructor(db){this.db=db}
  record(u,action,type,id,detail,ip){this.db.prepare('INSERT INTO audit_log(user_id,university_id,action,entity_type,entity_id,detail,ip_address) VALUES(?,?,?,?,?,?,?)').run(u?u.user_id:null,u?u.university_id:null,action,type||null,id||null,detail||null,ip||null)}
  list(u,{from,to}={}){let q='SELECT l.*,a.email FROM audit_log l LEFT JOIN user_account a ON a.user_id=l.user_id WHERE 1=1',p=[];
    if(u.rank<3){q+=' AND l.university_id=?';p.push(u.university_id)}if(from){q+=' AND l.logged_at>=?';p.push(from)}if(to){q+=' AND l.logged_at<=?';p.push(to+' 23:59:59')}
    return this.db.prepare(q+' ORDER BY l.log_id DESC LIMIT 500').all(...p)}}
class NotificationService{constructor(db){this.db=db}
  sendEmail(to,subject,body,link){this.db.prepare('INSERT INTO mail_outbox(to_email,subject,body,link) VALUES(?,?,?,?)').run(to,subject,body,link||null);
    if(this.transport)this.transport({to,subject,body,link})}}/* plug an SMTP sender into .transport */
const CACHE=new Map(),CACHE_TTL=process.env.SEARCH_CACHE_MS!==undefined?+process.env.SEARCH_CACHE_MS:5000;
class SearchService{constructor(db){this.db=db}
  static get cache(){return CACHE}
  _where(f,viewerLoggedIn){const w=["s.status='Active'","u.status='Active'","c.is_archived=0","d.is_archived=0"],p=[];
    if(f.university){w.push('u.short_name=?');p.push(f.university)}if(f.college){w.push('c.name=?');p.push(f.college)}if(f.department){w.push('d.name=?');p.push(f.department)}if(f.position){w.push('pos.title=?');p.push(f.position)}
    if(f.type==='Academic'||f.type==='Administrative'){w.push('pos.category=?');p.push(f.type)}
    if(f.interest){w.push("(','||lower(s.interests)||',') LIKE ?");p.push('%,'+f.interest.toLowerCase()+',%')}return {w,p}}
  _ftsQuery(q){const t=(q||'').toLowerCase().normalize('NFKC').split(/[^\p{L}\p{N}]+/u).filter(Boolean).slice(0,6);return t.length?t.map(x=>x+'*').join(' '):null}
  search(f,logged){const key=JSON.stringify([f.q,f.university,f.college,f.department,f.position,f.type,f.interest,f.sort,f.page,f.size,!!logged]),hit=CACHE.get(key);
    if(hit&&hit.t>Date.now()){if(f.q&&(+f.page||1)===1)this.log(f.q,f,hit.v.total);return hit.v}
    const v=this._search(f,logged);if(CACHE.size>3000)CACHE.clear();CACHE.set(key,{t:Date.now()+CACHE_TTL,v});return v}
  _search(f,logged){const page=Math.max(1,+f.page||1),size=Math.min(100,+f.size||20),{w,p}=this._where(f);const fq=this._ftsQuery(f.q);
    if(!fq&&!f.university&&!f.college&&!f.department&&!f.position&&!f.interest&&!f.type)throw new AppError(400,'Enter a keyword or choose a filter.');
    let from=' FROM staff s JOIN university u USING(university_id) JOIN department d USING(department_id) JOIN college c USING(college_id) JOIN position pos USING(position_id)';
    if(fq){if(this.db.fts){from+=' JOIN (SELECT rowid FROM staff_fts WHERE staff_fts MATCH ?) m ON m.rowid=s.staff_id';p.unshift(fq)}else{for(const t of fq.split(' ')){w.push("(lower(s.first_name||' '||s.last_name||' '||ifnull(s.interests,'')||' '||d.name||' '||pos.title) LIKE ?)");p.push('%'+t.slice(0,-1)+'%')}}}
    const order={university:'u.short_name,s.last_name',department:'d.name,s.last_name'}[f.sort]||'s.last_name,s.first_name';
    const total=this.db.prepare('SELECT COUNT(*) n'+from+' WHERE '+w.join(' AND ')).get(...p).n;
    const rows=this.db.prepare('SELECT s.staff_id id,s.academic_title title,s.first_name,s.last_name,pos.title position,d.name department,c.name college,u.short_name university'+from+' WHERE '+w.join(' AND ')+' ORDER BY '+order+' LIMIT ? OFFSET ?').all(...p,size,(page-1)*size);
    if(f.q&&page===1)this.log(f.q,f,total);return {total,page,size,rows}}
  suggest(q){const fq=this._ftsQuery(q);if(!q||q.trim().length<2||!fq)return [];/* only public data: name + position */
    const from=this.db.fts?' JOIN (SELECT rowid FROM staff_fts WHERE staff_fts MATCH ?) m ON m.rowid=s.staff_id':'';const p=this.db.fts?[fq]:['%'+q.toLowerCase()+'%'];
    return this.db.prepare("SELECT s.staff_id id,s.academic_title title,s.first_name,s.last_name,pos.title position FROM staff s JOIN university u USING(university_id) JOIN department d USING(department_id) JOIN college c USING(college_id) JOIN position pos USING(position_id)"+from+" WHERE s.status='Active' AND u.status='Active' AND c.is_archived=0 AND d.is_archived=0"+(this.db.fts?'':" AND lower(s.first_name||' '||s.last_name) LIKE ?")+' LIMIT 6').all(...p)}
  log(term,filters,count){const row=[String(term).trim().toLowerCase().slice(0,150),JSON.stringify({u:filters.university,c:filters.college,d:filters.department,p:filters.position}),count];
    if(!SearchService.batch)return this.db.prepare('INSERT INTO search_log(term,filters,result_count) VALUES(?,?,?)').run(...row);
    (this._buf=SearchService._buf=SearchService._buf||[]).push(row);if(!SearchService._t){SearchService._t=setTimeout(()=>{const b=SearchService._buf;SearchService._buf=[];SearchService._t=null;try{this.db.tx(()=>{const i=this.db.prepare('INSERT INTO search_log(term,filters,result_count) VALUES(?,?,?)');b.forEach(r=>i.run(...r))})}catch(e){console.error('search log',e.message)}},1000);SearchService._t.unref()}}
  index(id){CACHE.clear();if(!this.db.fts)return;const r=this.db.prepare('SELECT s.*,d.name dept,pos.title pos FROM staff s JOIN department d USING(department_id) JOIN position pos USING(position_id) WHERE staff_id=?').get(id);if(!r)return;
    this.db.prepare('DELETE FROM staff_fts WHERE rowid=?').run(id);this.db.prepare('INSERT INTO staff_fts(rowid,txt) VALUES(?,?)').run(id,[r.first_name,r.last_name,r.first_name_ar,r.last_name_ar,r.bio,r.interests,r.dept,r.pos].filter(Boolean).join(' '))}}
const isVisible=(v,logged)=>v==='Public'||(v==='Members'&&logged);
function profile(db,id,logged){const s=db.prepare("SELECT s.*,u.status ustatus,u.name university,u.short_name,d.name department,c.name college,c.is_archived carch,d.is_archived darch,pos.title position FROM staff s JOIN university u USING(university_id) JOIN department d USING(department_id) JOIN college c USING(college_id) JOIN position pos USING(position_id) WHERE s.staff_id=?").get(id);
  if(!s||s.status!=='Active'||s.ustatus!=='Active'||s.carch||s.darch)throw new AppError(404,'Profile not available');
  const out={id:s.staff_id,title:s.academic_title,first_name:s.first_name,last_name:s.last_name,position:s.position,department:s.department,college:s.college,university:s.university,office_location:s.office_location,office_hours:s.office_hours,bio:s.bio,bio_ar:s.bio_ar,photo_url:s.photo_url,interests:s.interests};
  out.email=isVisible(s.email_visibility,logged)?s.email:null;out.phone=isVisible(s.phone_visibility,logged)?s.phone:null;if(out.email===null||out.phone===null)out.contact_note='Contact the department';return out}
function vcard(p){return ['BEGIN:VCARD','VERSION:3.0','FN:'+[p.title,p.first_name,p.last_name].filter(Boolean).join(' '),'ORG:'+p.university,'TITLE:'+p.position].concat(p.email?['EMAIL:'+p.email]:[],p.phone?['TEL:'+p.phone]:[],['END:VCARD']).join('\r\n')}
/* ---------- users ---------- */
class User{constructor(db,row){this.db=db;Object.assign(this,row);this.rank=RANK[row.role]}
  static load(db,id){const r=db.prepare('SELECT a.*,r.name role FROM user_account a JOIN role r USING(role_id) WHERE a.user_id=?').get(id);return r?User.make(db,r):null}
  static byEmail(db,e){const r=db.prepare('SELECT a.*,r.name role FROM user_account a JOIN role r USING(role_id) WHERE a.email=?').get(String(e||'').trim().toLowerCase());return r?User.make(db,r):null}
  static make(db,r){return new ({Staff:User,DeptAdmin:DepartmentAdmin,UniAdmin:UniversityAdmin,SuperAdmin:SuperAdmin}[r.role])(db,r)}
  inScope(){return false}
  async changePassword(oldPw,newPw){if(!bcrypt.compareSync(oldPw||'',this.password_hash||''))bad('Current password is not correct.');return User.setPassword(this.db,this,newPw)}
  static setPassword(db,u,pw){if(!okPw(pw))bad(POLICY);const hist=JSON.parse(u.pw_history||'[]'),used=[u.password_hash].concat(hist).filter(Boolean).slice(0,3);
    if(used.some(h=>bcrypt.compareSync(pw,h)))bad('You cannot reuse one of your last three passwords.');
    const nh=bcrypt.hashSync(pw,HASH_COST);db.prepare('UPDATE user_account SET password_hash=?,pw_history=?,failed_attempts=0,locked_until=NULL WHERE user_id=?').run(nh,JSON.stringify([u.password_hash].concat(hist).filter(Boolean).slice(0,2)),u.user_id);db.prepare('DELETE FROM session WHERE user_id=?').run(u.user_id)}}
class DepartmentAdmin extends User{
  inScope(s){return this.university_id===s.university_id&&this.department_id===s.department_id}
  reviewRequest(id,approve,comment,ip){return new RequestService(this.db).decide(this,id,approve,comment,ip)}}
class UniversityAdmin extends DepartmentAdmin{inScope(s){return this.university_id===s.university_id}}
class SuperAdmin extends UniversityAdmin{inScope(){return true}}
class AuthService{constructor(db,audit,mail){this.db=db;this.audit=audit;this.mail=mail}
  login(email,pw,ip){const u=User.byEmail(this.db,email);const fail=()=>bad('E-mail or password is not correct.',401);
    if(!u||!u.password_hash)return fail();
    if(u.locked_until&&u.locked_until>Date.now())bad('Account locked for 15 minutes after five failed logins.',423);
    if(!bcrypt.compareSync(pw||'',u.password_hash)){const n=(u.failed_attempts||0)+1;if(n>=5){this.db.prepare('UPDATE user_account SET failed_attempts=0,locked_until=? WHERE user_id=?').run(Date.now()+15*60000,u.user_id);this.audit.record(u,'LOCKED','user',u.user_id,null,ip);bad('Too many failed logins. Account locked for 15 minutes.',423)}
      this.db.prepare('UPDATE user_account SET failed_attempts=? WHERE user_id=?').run(n,u.user_id);return fail()}
    if(!u.is_active)bad('This account is inactive. Contact your administrator.',403);
    if(u.university_id){const un=this.db.prepare('SELECT status FROM university WHERE university_id=?').get(u.university_id);if(un.status!=='Active')bad('Your university is suspended.',403)}
    this.db.prepare("UPDATE user_account SET failed_attempts=0,last_login=datetime('now') WHERE user_id=?").run(u.user_id);
    const sid=rnd(32),csrf=rnd(16);this.db.prepare('INSERT INTO session VALUES(?,?,?,?)').run(sha(sid),u.user_id,csrf,Date.now());this.audit.record(u,'LOGIN','user',u.user_id,null,ip);return {sid,csrf,user:u}}
  session(sid){if(!sid)return null;const h=sha(sid),s=this.db.prepare('SELECT * FROM session WHERE sid_hash=?').get(h);if(!s)return null;
    if(Date.now()-s.last_seen>IDLE){this.db.prepare('DELETE FROM session WHERE sid_hash=?').run(h);return null}
    if(Date.now()-s.last_seen>30000)this.db.prepare('UPDATE session SET last_seen=? WHERE sid_hash=?').run(Date.now(),h);
    const u=User.load(this.db,s.user_id);if(!u||!u.is_active)return null;return {user:u,csrf:s.csrf}}
  logout(sid){if(sid)this.db.prepare('DELETE FROM session WHERE sid_hash=?').run(sha(sid))}
  token(u,purpose,ms){const raw=rnd(24);this.db.prepare('DELETE FROM user_token WHERE user_id=? AND purpose=? AND used_at IS NULL').run(u.user_id,purpose);this.db.prepare('INSERT INTO user_token(user_id,token_hash,purpose,expires_at) VALUES(?,?,?,?)').run(u.user_id,sha(raw),purpose,Date.now()+ms);return raw}
  forgot(email,base){const u=User.byEmail(this.db,email);if(u&&u.is_active){const t=this.token(u,'Reset',30*60000);this.mail.sendEmail(u.email,'Reset your password','Single-use link, valid 30 minutes.',base+'/reset-form.html?t='+t)}}/* same answer either way */
  useToken(raw,purpose){const t=this.db.prepare('SELECT * FROM user_token WHERE token_hash=? AND purpose=?').get(sha(raw||''),purpose);if(!t||t.used_at||t.expires_at<Date.now())bad('This link is invalid, expired or already used.');return t}
  reset(raw,pw){const t=this.useToken(raw,'Reset'),u=User.load(this.db,t.user_id);this.db.tx(()=>{User.setPassword(this.db,u,pw);this.db.prepare("UPDATE user_token SET used_at=datetime('now') WHERE token_id=?").run(t.token_id)});this.audit.record(u,'PASSWORD_RESET','user',u.user_id)}
  activate(raw,pw){const t=this.useToken(raw,'Activation'),u=User.load(this.db,t.user_id);this.db.tx(()=>{User.setPassword(this.db,u,pw);this.db.prepare("UPDATE user_token SET used_at=datetime('now') WHERE token_id=?").run(t.token_id);this.db.prepare('UPDATE user_account SET is_active=1 WHERE user_id=?').run(u.user_id)});this.audit.record(u,'ACTIVATE','user',u.user_id)}
  createAccount(admin,o,base){if(admin.rank<2)bad('Not allowed.',403);const role=o.role;if(!(role in RANK))bad('Unknown role.');
    if(admin.rank===2&&(RANK[role]>1||+o.university_id!==admin.university_id))bad('University admins can only create Staff and Department Admin accounts in their own university.',403);
    const email=String(o.email||'').trim().toLowerCase();if(!/^\S+@\S+\.\S+$/.test(email))bad('Invalid e-mail.');if(User.byEmail(this.db,email))bad('E-mail already used.',409);
    if(role!=='SuperAdmin'){const un=this.db.prepare('SELECT * FROM university WHERE university_id=?').get(o.university_id);if(!un)bad('Choose a university.');if(email.split('@')[1]!==un.email_domain)bad('E-mail must be on @'+un.email_domain)}
    if(role==='DeptAdmin'&&!o.department_id)bad('A Department Admin needs a department.');
    const id=this.db.tx(()=>{const r=this.db.prepare('INSERT INTO user_account(role_id,university_id,department_id,email,is_active) VALUES((SELECT role_id FROM role WHERE name=?),?,?,?,0)').run(role,role==='SuperAdmin'?null:o.university_id,role==='DeptAdmin'?o.department_id:null,email);return +r.lastInsertRowid});
    const u=User.load(this.db,id),t=this.token(u,'Activation',72*3600000);this.mail.sendEmail(email,'Activate your account','Set your password within 72 hours.',base+'/activate.html?t='+t);this.audit.record(admin,'CREATE','user',id,role);return id}}
/* ---------- update requests (FR-14, FR-31, UC-08, UC-11) ---------- */
const OFFICIAL={first_name:'Name',last_name:'Name',academic_title:'Academic title',position_id:'Position',department_id:'Department',email:'E-mail'};
const OPEN={phone:'phone',office_location:'office_location',office_hours:'office_hours',bio:'bio',bio_ar:'bio_ar',photo_url:'photo_url',interests:'interests'};
class RequestService{constructor(db){this.db=db;this.audit=new AuditLog(db);this.mail=new NotificationService(db);this.search=new SearchService(db)}
  submit(user,changes,ip){const st=this.db.prepare('SELECT * FROM staff WHERE user_id=?').get(user.user_id);if(!st)bad('Your account is not linked to a staff profile.');
    const open={},made=[],waiting=[];
    for(const k of Object.keys(changes)){const v=changes[k];if(OPEN.hasOwnProperty(k)){if(k==='photo_url'&&v&&String(v).length>3e6)bad('Photo is too large.');open[k]=v}
      else if(OFFICIAL.hasOwnProperty(k)){if(String(v)===String(st[k]))continue;
        if(this.db.prepare("SELECT 1 FROM profile_update_request WHERE staff_id=? AND field=? AND status='Pending'").get(st.staff_id,k))waiting.push(OFFICIAL[k]);
        else{if(k==='email'&&String(v).toLowerCase().split('@')[1]!==this.db.prepare('SELECT email_domain d FROM university WHERE university_id=?').get(st.university_id).d)bad('The new e-mail must be on your university domain.');
          const level=k==='department_id'?Math.max(2,user.rank+1):Math.min(3,user.rank+1);made.push({k,old:st[k],val:v,level})}}
      else bad('Field not editable: '+k)}
    this.db.tx(()=>{const keys=Object.keys(open);if(keys.length){this.db.prepare('UPDATE staff SET '+keys.map(k=>k+'=?').join(',')+",updated_at=datetime('now') WHERE staff_id=?").run(...keys.map(k=>open[k]),st.staff_id);this.audit.record(user,'UPDATE','staff',st.staff_id,keys.join(','),ip)}
      for(const m of made){this.db.prepare('INSERT INTO profile_update_request(staff_id,submitted_by,level,field,changes) VALUES(?,?,?,?,?)').run(st.staff_id,user.user_id,m.level,m.k,JSON.stringify({old:m.old,new:m.val}));this.audit.record(user,'REQUEST','staff',st.staff_id,m.k,ip);this.notifyApprover(st,m.level,m.k)}});
    this.search.index(st.staff_id);return {saved:Object.keys(open),requested:made.map(m=>OFFICIAL[m.k]),already_pending:waiting}}
  notifyApprover(st,level,field){const ap=this.db.prepare("SELECT a.email,r.name role FROM user_account a JOIN role r USING(role_id) WHERE a.is_active=1 AND ((r.name='DeptAdmin' AND a.department_id=?) OR (r.name='UniAdmin' AND a.university_id=?) OR r.name='SuperAdmin') ORDER BY CASE r.name WHEN 'DeptAdmin' THEN 1 WHEN 'UniAdmin' THEN 2 ELSE 3 END").all(st.department_id,st.university_id).filter(a=>RANK[a.role]>=level)[0];
    if(ap)this.mail.sendEmail(ap.email,'Update request waiting','A request to change '+field+' needs your decision.')}
  pending(admin){const all=this.db.prepare("SELECT r.*,s.first_name,s.last_name,s.university_id,s.department_id,a.email submitted_email FROM profile_update_request r JOIN staff s USING(staff_id) JOIN user_account a ON a.user_id=r.submitted_by ORDER BY r.request_id DESC LIMIT 500").all();
    return all.filter(r=>admin.rank>=r.level&&admin.inScope(r)).map(r=>({...r,changes:JSON.parse(r.changes)}))}
  mine(user){return this.db.prepare('SELECT * FROM profile_update_request WHERE submitted_by=? ORDER BY request_id DESC').all(user.user_id).map(r=>({...r,changes:JSON.parse(r.changes)}))}
  cancel(user,id){const r=this.db.prepare('SELECT * FROM profile_update_request WHERE request_id=?').get(id);if(!r||r.submitted_by!==user.user_id)bad('Request not found.',404);if(r.status!=='Pending')bad('Only pending requests can be cancelled.',409);
    this.db.prepare("UPDATE profile_update_request SET status='Cancelled',reviewed_at=datetime('now') WHERE request_id=?").run(id);this.audit.record(user,'CANCEL','request',id)}
  decide(admin,id,approve,comment,ip){const r=this.db.prepare('SELECT * FROM profile_update_request WHERE request_id=?').get(id);if(!r)bad('Request not found.',404);if(r.status!=='Pending')bad('Already decided.',409);
    const st=this.db.prepare('SELECT * FROM staff WHERE staff_id=?').get(r.staff_id);
    if(r.submitted_by===admin.user_id)bad('You cannot approve your own request; it goes to the next higher admin.',403);
    if(admin.rank<r.level||!admin.inScope(st))bad('This request must be decided by a higher administrator.',403);
    if(!approve&&!String(comment||'').trim())bad('A reason is required when rejecting.');
    const ch=JSON.parse(r.changes);
    this.db.tx(()=>{if(approve){if(String(st[r.field])!==String(ch.old))bad('The record changed since the request was made. Ask the staff member to submit it again.',409);
        if(r.field==='email'){const e=String(ch.new).toLowerCase();if(this.db.prepare('SELECT 1 FROM staff WHERE email=? AND staff_id<>?').get(e,st.staff_id))bad('Another staff member uses this e-mail.',409);this.db.prepare('UPDATE staff SET email=? WHERE staff_id=?').run(e,st.staff_id);if(st.user_id)this.db.prepare('UPDATE user_account SET email=? WHERE user_id=?').run(e,st.user_id)}
        else if(r.field==='department_id'){const nd=this.db.prepare('SELECT c.university_id u FROM department d JOIN college c USING(college_id) WHERE d.department_id=?').get(ch.new);if(!nd||nd.u!==st.university_id)bad('The new department must belong to the same university.');this.db.prepare('UPDATE staff SET department_id=? WHERE staff_id=?').run(ch.new,st.staff_id)}
        else this.db.prepare('UPDATE staff SET '+r.field+'=? WHERE staff_id=?').run(ch.new,st.staff_id);this.db.prepare("UPDATE staff SET updated_at=datetime('now') WHERE staff_id=?").run(st.staff_id)}
      this.db.prepare("UPDATE profile_update_request SET status=?,reviewed_by=?,review_comment=?,reviewed_at=datetime('now') WHERE request_id=?").run(approve?'Approved':'Rejected',admin.user_id,approve?null:comment,id);this.audit.record(admin,approve?'APPROVE':'REJECT','request',id,r.field,ip)});
    const sub=User.load(this.db,r.submitted_by);if(sub)this.mail.sendEmail(sub.email,'Your request was '+(approve?'approved':'rejected'),(approve?'Your change was published.':'Reason: '+comment));this.search.index(st.staff_id)}}
/* ---------- staff admin, import, reports ---------- */
class ImportService{constructor(db){this.db=db;this.audit=new AuditLog(db);this.search=new SearchService(db)}
  validate(admin,rows){const seenE=new Set(),seenN=new Set(),good=[],errors=[];rows.forEach((r,i)=>{const e=[],g=k=>String(r[k]==null?'':r[k]).trim();
      for(const k of ['first_name','last_name','email','employee_no','position','department'])if(!g(k))e.push('Missing '+k);
      const uid=admin.rank===3?+r.university_id:admin.university_id,un=this.db.prepare('SELECT * FROM university WHERE university_id=?').get(uid);if(!un)e.push('Unknown university');
      const em=g('email').toLowerCase();if(em){if(!/^\S+@\S+\.\S+$/.test(em))e.push('Invalid e-mail');else if(un&&em.split('@')[1]!==un.email_domain)e.push('E-mail not on @'+un.email_domain);if(this.db.prepare('SELECT 1 FROM staff WHERE email=?').get(em)||seenE.has(em))e.push('Duplicate e-mail');seenE.add(em)}
      const no=g('employee_no');if(no){if(this.db.prepare('SELECT 1 FROM staff WHERE university_id=? AND employee_no=?').get(uid,no)||seenN.has(uid+'|'+no))e.push('Duplicate employee number');seenN.add(uid+'|'+no)}
      const pos=this.db.prepare('SELECT position_id FROM position WHERE lower(title)=lower(?)').get(g('position'));if(g('position')&&!pos)e.push('Unknown position');
      const dep=un&&this.db.prepare('SELECT d.department_id FROM department d JOIN college c USING(college_id) WHERE c.university_id=? AND lower(d.name)=lower(?) AND d.is_archived=0 AND c.is_archived=0').get(uid,g('department'));if(g('department')&&!dep)e.push('Department does not exist');
      if(dep&&admin.rank===1&&dep.department_id!==admin.department_id)e.push('Outside your department');
      if(e.length)errors.push({row:i+2,errors:e});else good.push({uid,pos:pos.position_id,dep:dep.department_id,r,em,no})});return {good,errors}}
  commit(admin,rows,ip){if(admin.rank<1)bad('Not allowed.',403);const {good,errors}=this.validate(admin,rows);
    this.db.tx(()=>{const ins=this.db.prepare('INSERT INTO staff(university_id,department_id,position_id,employee_no,first_name,last_name,academic_title,email) VALUES(?,?,?,?,?,?,?,?)');
      for(const g of good){const id=+ins.run(g.uid,g.dep,g.pos,g.no,String(g.r.first_name).trim(),String(g.r.last_name).trim(),g.r.academic_title||null,g.em).lastInsertRowid;g.id=id}
      this.audit.record(admin,'IMPORT','staff',null,good.length+' rows',ip)});good.forEach(g=>this.search.index(g.id));return {imported:good.length,skipped:errors.length,errors}}}
class ReportService{constructor(db){this.db=db}
  scope(u){return u.rank===3?['1=1',[]]:u.rank===2?['s.university_id=?',[u.university_id]]:['s.department_id=?',[u.department_id]]}
  generate(u,type,range={}){const [w,p]=this.scope(u);
    if(type==='staff-per-department')return this.db.prepare("SELECT d.name department,un.short_name university,COUNT(*) staff FROM staff s JOIN department d USING(department_id) JOIN university un USING(university_id) WHERE s.status='Active' AND "+w+' GROUP BY d.department_id ORDER BY staff DESC').all(...p);
    if(type==='completeness')return this.db.prepare("SELECT d.name department,COUNT(*) staff,ROUND(AVG((s.phone IS NOT NULL)+(s.office_location IS NOT NULL)+(s.office_hours IS NOT NULL)+(s.bio IS NOT NULL)+(s.bio_ar IS NOT NULL)+(s.photo_url IS NOT NULL)+(ifnull(s.interests,'')<>''))*100.0/7) percent FROM staff s JOIN department d USING(department_id) WHERE s.status='Active' AND "+w+' GROUP BY d.department_id').all(...p);
    if(type==='most-searched'){if(u.rank<2)bad('Not allowed.',403);return this.db.prepare('SELECT term,COUNT(*) searches FROM search_log WHERE searched_at>=? AND searched_at<=? GROUP BY term ORDER BY searches DESC LIMIT 50').all(range.from||'0000',(range.to||'9999')+' 23:59:59')}
    bad('Unknown report.',404)}}
module.exports={AppError,bad,User,DepartmentAdmin,UniversityAdmin,SuperAdmin,AuthService,AuditLog,NotificationService,SearchService,RequestService,ImportService,ReportService,profile,vcard,POLICY,okPw,IDLE,sha,rnd,RANK};
