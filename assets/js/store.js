/* Browser-side "backend": accounts, staff, structure, requests, mail outbox, audit log, search log (localStorage). */
(function(){
var K='fsd.v3',SK='fsd.session',IDLE=30*60000,R={staff:0,dadmin:1,uadmin:2,super:3};
var ADM=/^(Administrative Officer|Faculty Secretary)/,TITLES=/^(Prof\.|Dr\.|Mr\.|Ms\.|Mrs\.|Eng\.)\s+/;
var S;
function now(){return new Date().toISOString()}
function seed(){
  var unis=[{code:'CU',name:'Cairo University',domain:'cu.edu.eg',website:'https://cu.edu.eg',status:'Active'},{code:'ECU',name:'Egyptian Chinese University',domain:'ecu.edu.eg',website:'https://ecu.edu.eg',status:'Active'},{code:'BUE',name:'The British University in Egypt',domain:'bue.edu.eg',website:'https://bue.edu.eg',status:'Active'},{code:'AUC',name:'The American University in Cairo',domain:'aucegypt.edu',website:'https://aucegypt.edu',status:'Active'},{code:'GUC',name:'German University in Cairo',domain:'guc.edu.eg',website:'https://guc.edu.eg',status:'Active'}];
  var dom={};unis.forEach(function(u){dom[u.code]=u.domain});
  var cols=[],deps=[],pos={},ints={},cid=1,did=1;
  var staff=(window.STAFF||[]).map(function(r){
    var t='',n=r[1],m=n.match(TITLES);if(m){t=m[1];n=n.slice(m[0].length)}
    var p=r[2].split(' · '),c=cols.filter(function(x){return x.uni===r[4]&&x.name===r[3]})[0];
    if(!c){c={id:cid++,uni:r[4],name:r[3],archived:false};cols.push(c)}
    if(p[1]&&!deps.some(function(d){return d.cid===c.id&&d.name===p[1]}))deps.push({id:did++,cid:c.id,name:p[1],code:'',archived:false});
    pos[p[0]]=1;
    return {id:r[0],name:n,title:t,position:p[0],dept:p[1]||'',faculty:r[3],uni:r[4],empNo:'E'+r[0],
      email:n.toLowerCase().replace(/[^a-z ]/g,'').trim().replace(/\s+/g,'.')+'@'+dom[r[4]],
      phone:'',office:'',hours:'',bio:'',bioAr:'',interests:(r[5]||[]).join(', '),photo:'',emailVis:'Public',phoneVis:'Members',status:'active'};
  });
  var a=staff.filter(function(s){return s.id==1})[0];
  if(a){a.phone='+20 2 3000 1037';a.office='Building 2, Room 259';a.hours='Sun & Tue 10:00-12:00'}
  var d=Date.now();function ago(h){return new Date(d-h*36e5).toISOString()}
  var searches=[];[['big data',41],['machine learning',33],['cybersecurity',27]].forEach(function(t){for(var i=0;i<t[1];i++)searches.push({term:t[0],filters:{},count:5,at:ago(Math.random()*700)})});
  return {unis:unis,staff:staff,cols:cols,deps:deps,nextCol:cid,nextDep:did,
    positions:Object.keys(pos).map(function(p){return {name:p,category:ADM.test(p)?'Administrative':'Academic'}}),
    accounts:[
      {email:'super@platform.org',role:'super',name:'Platform Super Admin',pw:'Admin@12345',active:true},
      {email:'uadmin@cu.edu.eg',role:'uadmin',uni:'CU',name:'CU University Admin',pw:'Admin@12345',active:true},
      {email:'dadmin@cu.edu.eg',role:'dadmin',uni:'CU',dept:'Computer Engineering',name:'CU Department Admin',pw:'Admin@12345',active:true},
      {email:'ahmed.hassan@cu.edu.eg',role:'staff',uni:'CU',staffId:1,name:'Ahmed Hassan',pw:'Staff@12345',active:true}],
    requests:[
      {id:1,staffId:1,by:'ahmed.hassan@cu.edu.eg',field:'position',label:'Position',old:'Associate Professor',val:'Professor',level:1,status:'pending',at:ago(30)},
      {id:2,staffId:11,by:'youssef.ali@cu.edu.eg',field:'title',label:'Academic title',old:'Mr.',val:'Dr.',level:1,status:'pending',at:ago(20)}],
    log:[{a:'Approved request #14',by:'dadmin@cu.edu.eg',uni:'CU',at:ago(26)},{a:'Created a department',by:'uadmin@cu.edu.eg',uni:'CU',at:ago(27)},{a:'Imported 3 rows',by:'dadmin@cu.edu.eg',uni:'CU',at:ago(40)},{a:'Logged in',by:'ahmed.hassan@cu.edu.eg',uni:'CU',at:ago(46)}],
    searches:searches,mail:[],tokens:[],nextReq:3,nextStaff:1000,nextAcc:1,needHash:true};
}
function load(){try{S=JSON.parse(localStorage.getItem(K))}catch(e){}if(!S){S=seed();save()}}
function save(){try{localStorage.setItem(K,JSON.stringify(S))}catch(e){alert('Storage is full: use a smaller photo or restore a smaller backup.')}}
function tx(fn){var snap=JSON.stringify(S);try{var r=fn();save();return r}catch(e){S=JSON.parse(snap);throw e}}
/* Every tab keeps its own copy of the data. Re-read it when another tab saves (or the page returns from the
   back/forward cache), otherwise the next save here would erase that tab's new update requests. */
function sync(){load();buildSearch();dmap();dispatchEvent(new Event('fsd:sync'))}
addEventListener('storage',function(e){if(e.key===K&&e.newValue)sync()});
addEventListener('pageshow',function(e){if(e.persisted)sync()});
/* ---- hashing ---- */
function hex(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return x.toString(16).padStart(2,'0')}).join('')}
async function hash(pw,salt){
  if(window.crypto&&crypto.subtle){var k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
    return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},k,256))}
  var h=5381,s=salt+pw;for(var i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return 'f'+h}
async function sha(s){if(window.crypto&&crypto.subtle)return hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));return 'f'+(await hash(s,'t'))}
function rand(n){var a=new Uint8Array(n);(window.crypto||{getRandomValues:function(x){for(var i=0;i<x.length;i++)x[i]=Math.random()*256}}).getRandomValues(a);return hex(a)}
load();
var ready=(async function(){
  if(S.needHash){for(var i=0;i<S.accounts.length;i++){var a=S.accounts[i];if(a.pw){a.salt=rand(8);a.hash=await hash(a.pw,a.salt);delete a.pw}}S.needHash=false;save()}})();
/* ---- helpers ---- */
function uni(c){return S.unis.filter(function(u){return u.code===c})[0]}
function suspended(c){var u=uni(c);return !u||u.status!=='Active'}
function col(s){return S.cols.filter(function(c){return c.uni===s.uni&&c.name===s.faculty})[0]}
function dep(s){var c=col(s);return c&&S.deps.filter(function(d){return d.cid===c.id&&d.name===s.dept})[0]}
function visible(s){if(s.status!=='active'||suspended(s.uni))return false;var c=col(s),d=dep(s);return !(c&&c.archived)&&!(d&&d.archived)}
function row(s){return [s.id,((s.title?s.title+' ':'')+s.name),s.position+(s.dept?' · '+s.dept:''),s.faculty,s.uni,s.interests?s.interests.split(/\s*,\s*/).filter(Boolean):[]]}
function buildSearch(){window.STAFF=S.staff.filter(visible).map(row)}
buildSearch();
function dmap(){var o={},n={};S.unis.forEach(function(u){o[u.code]=u.domain;n[u.code]=u.name});DB.DOM=o;DB.UNI=n}
/* ---- session ---- */
function rawSession(){try{return JSON.parse(localStorage.getItem(SK))}catch(e){return null}}
function session(){var s=rawSession();if(!s)return null;if(Date.now()-(s.last||0)>IDLE){localStorage.removeItem(SK);return null}return s}
function touch(){var s=rawSession();if(s&&Date.now()-s.last<IDLE&&Date.now()-s.last>15000){s.last=Date.now();localStorage.setItem(SK,JSON.stringify(s))}}
['click','keydown','scroll'].forEach(function(e){addEventListener(e,touch,{passive:true,capture:true})});
setInterval(function(){var s=rawSession();if(s&&Date.now()-s.last>IDLE){localStorage.removeItem(SK);alert('Your session ended after 30 minutes of inactivity. Please log in again.');location.reload()}},30000);
function acct(e){e=(e||'').trim().toLowerCase();return S.accounts.filter(function(a){return a.email===e})[0]}
function logAct(a){var u=session()||{};S.log.unshift({a:a,by:u.email||'system',uni:u.uni||null,at:now()});S.log=S.log.slice(0,500);save()}
function mail(to,subject,body,link){S.mail.unshift({to:to,subject:subject,body:body,link:link||'',at:now()});S.mail=S.mail.slice(0,200)}
var POLICY='Password: at least 10 characters with letters and digits; it cannot repeat your last three passwords.';
function okPw(p){return p.length>=10&&/[A-Za-z]/.test(p)&&/\d/.test(p)}
async function reused(a,pw){var used=[{salt:a.salt,hash:a.hash}].concat(a.hist||[]).slice(0,3);for(var i=0;i<used.length;i++)if(used[i].hash&&await hash(pw,used[i].salt)===used[i].hash)return true;return false}
async function setPw(a,pw,pw2){if(!okPw(pw))return {error:POLICY};if(pw!==pw2)return {error:'The two passwords do not match.'};
  if(await reused(a,pw))return {error:'You cannot reuse one of your last three passwords.'};
  if(a.hash)a.hist=[{salt:a.salt,hash:a.hash}].concat(a.hist||[]).slice(0,2);a.salt=rand(8);a.hash=await hash(pw,a.salt);a.pending=false;a.fails=0;a.lockUntil=0;return {ok:true}}
async function newToken(email,purpose,ms){var raw=rand(16);S.tokens=S.tokens.filter(function(t){return !(t.email===email&&t.purpose===purpose)});S.tokens.push({th:await sha(raw),email:email,purpose:purpose,exp:Date.now()+ms,used:false});return raw}
async function useToken(email,raw,purpose){var th=await sha(raw||''),t=S.tokens.filter(function(x){return x.th===th&&x.email===(email||'').toLowerCase()&&x.purpose===purpose})[0];
  if(!t||t.used||t.exp<Date.now())return null;return t}
function base(){return location.href.replace(/[?#].*$/,'').replace(/[^\/]*$/,'')}
var Auth={ready:ready,policy:POLICY,okPw:okPw,session:session,
  signIn:async function(email,pw){await ready;var a=acct(email);
    if(!a)return {error:'E-mail or password is not correct.'};
    if(a.lockUntil&&a.lockUntil>Date.now())return {error:'Account locked after 5 wrong passwords. Try again in '+Math.ceil((a.lockUntil-Date.now())/60000)+' min.'};
    if(!a.hash||await hash(pw,a.salt)!==a.hash){a.fails=(a.fails||0)+1;if(a.fails>=5){a.lockUntil=Date.now()+15*60000;a.fails=0;logAct('Account locked: '+a.email);return {error:'Too many wrong passwords. Account locked for 15 minutes.'}}save();return {error:'E-mail or password is not correct. '+(5-a.fails)+' attempt(s) left.'}}
    if(a.active===false)return {error:'This account is inactive. Contact your administrator.'};
    if(a.role!=='super'&&suspended(a.uni))return {error:'Your university is suspended. Contact the platform administrator.'};
    a.fails=0;a.lockUntil=0;var st=a.staffId&&DB.get(a.staffId);
    if(st&&st.status!=='active')return {error:'This account is deactivated. Contact your administrator.'};
    localStorage.setItem(SK,JSON.stringify({email:a.email,role:a.role,name:st?st.name:a.name,staffId:a.staffId||null,uni:a.uni||null,dept:a.dept||null,last:Date.now()}));
    logAct('Logged in');return {ok:true,role:a.role}},
  signUp:async function(o){await ready;var e=o.email.trim().toLowerCase(),u=uni(o.uni);
    if(!u||u.status!=='Active')return {error:'Choose your university.'};
    if(e.split('@')[1]!==u.domain)return {error:'Use your institutional e-mail (@'+u.domain+') for '+u.name+'.'};
    if(acct(e))return {error:'An account with this e-mail already exists. Log in instead.'};
    if(!okPw(o.pw))return {error:POLICY};if(o.pw!==o.pw2)return {error:'The two passwords do not match.'};
    var st=S.staff.filter(function(s){return s.email===e})[0];
    if(!st){st={id:S.nextStaff++,name:o.name.trim(),title:'',position:'',dept:'',faculty:'',uni:o.uni,empNo:'',email:e,phone:'',office:'',hours:'',bio:'',bioAr:'',interests:'',photo:'',emailVis:'Public',phoneVis:'Members',status:'active'};S.staff.push(st)}
    var a={email:e,role:'staff',uni:o.uni,staffId:st.id,name:st.name,active:true};var r=await setPw(a,o.pw,o.pw);S.accounts.push(a);save();buildSearch();return Auth.signIn(e,o.pw)},
  signOut:function(){localStorage.removeItem(SK)},
  home:function(r){return R[r]>=1?'admin-dashboard.html':'profile-edit.html'},
  requestReset:async function(email){await ready;var a=acct(email);
    if(a&&a.active!==false){var raw=await newToken(a.email,'Reset',30*60000),link=base()+'reset-form.html?e='+encodeURIComponent(a.email)+'&t='+raw;mail(a.email,'Reset your password','Use this single-use link within 30 minutes to set a new password.',link);logAct('Password reset requested');save()}
    return {ok:true}},
  resetPassword:async function(email,raw,pw,pw2){await ready;var a=acct(email),t=a&&await useToken(email,raw,'Reset');if(!t)return {error:'This link is invalid, expired or already used. Request a new one.'};
    var r=await setPw(a,pw,pw2);if(r.error)return r;t.used=true;logAct('Password reset: '+a.email);save();var s=rawSession();if(s&&s.email===a.email)Auth.signOut();return {ok:true}},
  activate:async function(email,raw,pw,pw2){await ready;var a=acct(email),t=a&&await useToken(email,raw,'Activation');if(!t)return {error:'This activation link is invalid, expired (72 hours) or already used. Ask your administrator for a new one.'};
    var r=await setPw(a,pw,pw2);if(r.error)return r;t.used=true;a.active=true;logAct('Account activated: '+a.email);save();return {ok:true}},
  createAccount:async function(o){await ready;var u=session(),e=(o.email||'').trim().toLowerCase();
    if(!u||R[u.role]<2)return {error:'Not allowed.'};
    if(u.role==='uadmin'&&(o.uni!==u.uni||R[o.role]>1))return {error:'University admins can only create Staff and Department Admin accounts in their own university.'};
    if(!R.hasOwnProperty(o.role))return {error:'Choose a role.'};
    var un=o.role==='super'?null:uni(o.uni);if(o.role!=='super'&&!un)return {error:'Choose a university.'};
    if(o.role!=='super'&&e.split('@')[1]!==un.domain)return {error:'The e-mail must belong to the university domain (@'+un.domain+').'};
    if(!/^\S+@\S+\.\S+$/.test(e))return {error:'Enter a valid e-mail.'};if(acct(e))return {error:'An account with this e-mail already exists.'};
    if(o.role==='dadmin'&&!o.dept)return {error:'A Department Admin needs a department.'};
    var st=S.staff.filter(function(s){return s.email===e})[0];
    S.accounts.push({email:e,role:o.role,uni:o.uni||null,dept:o.role==='dadmin'?o.dept:null,staffId:st?st.id:null,name:o.name||(st?st.name:e),active:true,pending:true});
    var raw=await newToken(e,'Activation',72*3600000);mail(e,'Activate your account','An administrator created your account. Set your password within 72 hours.',base()+'activate.html?e='+encodeURIComponent(e)+'&t='+raw);
    logAct('Created account '+e+' ('+o.role+')');save();return {ok:true}},
  resend:async function(email){var a=acct(email);if(!a||!a.pending)return {error:'Already activated.'};var raw=await newToken(a.email,'Activation',72*3600000);mail(a.email,'Activate your account','New activation link (valid 72 hours).',base()+'activate.html?e='+encodeURIComponent(a.email)+'&t='+raw);save();return {ok:true}}
};
/* ---- data ---- */
var DB={
  all:function(){return S.staff},get:function(id){return S.staff.filter(function(s){return s.id==id})[0]},
  unis:function(){return S.unis},uni:uni,
  inScope:function(s,u){u=u||session()||{};return u.role==='super'||(u.role==='uadmin'&&s.uni===u.uni)||(u.role==='dadmin'&&s.uni===u.uni&&s.dept===u.dept)},
  scoped:function(){return S.staff.filter(function(s){return DB.inScope(s)})},
  active:function(){return DB.scoped().filter(function(s){return s.status==='active'})},
  visible:visible,rank:function(r){return R[r]},
  /* requests with routing (FR-14, FR-31) */
  requests:function(){var u=session();return S.requests.filter(function(r){var s=DB.get(r.staffId);return s&&R[u.role]>=r.level&&DB.inScope(s)})},
  myRequests:function(id){return S.requests.filter(function(r){return r.staffId==id})},
  addRequest:function(st,field,label,old,val){var u=session();
    if(S.requests.some(function(r){return r.staffId===st.id&&r.field===field&&r.status==='pending'}))return {exists:true};
    var lvl=field==='dept'?2:Math.max(1,R[u.role]+1>3?3:(R[u.role]===0?1:R[u.role]+1));
    var r={id:S.nextReq++,staffId:st.id,by:u.email,field:field,label:label,old:old,val:val,level:lvl,status:'pending',at:now()};S.requests.push(r);
    var ap=S.accounts.filter(function(a){return a.active!==false&&R[a.role]>=lvl&&(a.role==='super'||(a.uni===st.uni&&(a.role==='uadmin'||a.dept===st.dept)))}).sort(function(a,b){return R[a.role]-R[b.role]})[0];
    if(ap)mail(ap.email,'Update request waiting: '+label,st.name+' asked to change '+label+' from "'+(old||'-')+'" to "'+val+'".');save();return {ok:true}},
  cancelRequest:function(id){var r=S.requests.filter(function(x){return x.id==id})[0],u=session();if(r&&r.status==='pending'&&r.by===u.email){r.status='cancelled';logAct('Cancelled request #'+r.id);save();return true}return false},
  decide:function(id,approve,reason){var u=session(),r=S.requests.filter(function(x){return x.id==id})[0];
    if(!r||r.status!=='pending')return {error:'This request was already decided.'};
    if(r.by===u.email)return {error:'You cannot approve your own request.'};
    var s=DB.get(r.staffId);if(!s||R[u.role]<r.level||!DB.inScope(s))return {error:'This request must be decided by a higher administrator.'};
    if(approve){
      if(r.field==='email'){var d=DB.DOM[s.uni];if(r.val.split('@')[1]!==d)return {error:'The new e-mail is outside the university domain (@'+d+').'};
        if(S.staff.some(function(x){return x.email===r.val.toLowerCase()&&x.id!==s.id}))return {error:'Another staff member already uses this e-mail.'};
        var ac=S.accounts.filter(function(a){return a.staffId===s.id})[0];if(ac)ac.email=r.val.toLowerCase();r.val=r.val.toLowerCase()}
      if(r.field==='name'){var ac2=S.accounts.filter(function(a){return a.staffId===s.id})[0];if(ac2)ac2.name=r.val}
      s[r.field]=r.val;r.status='approved'}else r.status='rejected';
    r.reason=reason||'';r.decidedBy=u.email;r.decidedAt=now();
    mail(r.by,'Your request was '+r.status,'Change of '+r.label+' to "'+r.val+'" was '+r.status+(r.reason?'. Reason: '+r.reason:'.'));
    logAct((approve?'Approved':'Rejected')+' request #'+r.id+' ('+r.label+')');save();buildSearch();return {ok:true}},
  update:function(id,o,msg){var s=DB.get(id);Object.assign(s,o);if(msg)logAct(msg);save();buildSearch();var x=session();if(x&&x.staffId==id){x.name=s.name;localStorage.setItem(SK,JSON.stringify(x))}},
  add:function(o){o.id=S.nextStaff++;o.status='active';o.photo='';o.phone=o.office=o.hours=o.bio=o.bioAr=o.interests='';o.emailVis='Public';o.phoneVis='Members';S.staff.push(o);logAct('Added staff '+o.name);save();buildSearch();return o},
  setStatus:function(id,st){var s=DB.get(id);s.status=st;S.accounts.forEach(function(a){if(a.staffId===id)a.active=(st==='active')});logAct((st==='active'?'Restored ':'Archived ')+s.name+(st==='active'?'':' (login deactivated)'));save();buildSearch()},
  /* structure (FR-22) */
  colleges:function(){var u=session();return S.cols.filter(function(c){return u.role==='super'||c.uni===u.uni})},
  depts:function(cid){return S.deps.filter(function(d){return d.cid===cid})},
  staffIn:function(c,d){return S.staff.filter(function(s){return s.status==='active'&&col(s)===c&&(!d||s.dept===d.name)}).length},
  addCollege:function(u,name){name=name.trim();if(!name)return {error:'Enter a name.'};if(S.cols.some(function(c){return c.uni===u&&c.name.toLowerCase()===name.toLowerCase()}))return {error:'A college with this name already exists.'};S.cols.push({id:S.nextCol++,uni:u,name:name,archived:false});logAct('Created college '+name);save();return {ok:true}},
  addDept:function(cid,name,code){name=name.trim();if(!name)return {error:'Enter a name.'};if(S.deps.some(function(d){return d.cid===cid&&d.name.toLowerCase()===name.toLowerCase()}))return {error:'A department with this name already exists in this college.'};S.deps.push({id:S.nextDep++,cid:cid,name:name,code:code||'',archived:false});logAct('Created a department '+name);save();return {ok:true}},
  renameCollege:function(cid,name){var c=S.cols.filter(function(x){return x.id===cid})[0];name=name.trim();if(!name)return {error:'Enter a name.'};if(S.cols.some(function(x){return x.id!==cid&&x.uni===c.uni&&x.name.toLowerCase()===name.toLowerCase()}))return {error:'Duplicate name.'};S.staff.forEach(function(s){if(s.uni===c.uni&&s.faculty===c.name)s.faculty=name});logAct('Renamed college '+c.name+' to '+name);c.name=name;save();buildSearch();return {ok:true}},
  renameDept:function(did,name,code){var d=S.deps.filter(function(x){return x.id===did})[0],c=S.cols.filter(function(x){return x.id===d.cid})[0];name=name.trim();if(!name)return {error:'Enter a name.'};if(S.deps.some(function(x){return x.id!==did&&x.cid===d.cid&&x.name.toLowerCase()===name.toLowerCase()}))return {error:'Duplicate name.'};S.staff.forEach(function(s){if(s.uni===c.uni&&s.faculty===c.name&&s.dept===d.name)s.dept=name});S.accounts.forEach(function(a){if(a.role==='dadmin'&&a.uni===c.uni&&a.dept===d.name)a.dept=name});logAct('Renamed department '+d.name+' to '+name);d.name=name;d.code=code||d.code;save();buildSearch();return {ok:true}},
  archiveCollege:function(cid,on){var c=S.cols.filter(function(x){return x.id===cid})[0];if(on&&DB.staffIn(c)>0)return {error:'Move or archive the '+DB.staffIn(c)+' active staff first.'};c.archived=on;logAct((on?'Archived':'Restored')+' college '+c.name);save();buildSearch();return {ok:true}},
  archiveDept:function(did,on){var d=S.deps.filter(function(x){return x.id===did})[0],c=S.cols.filter(function(x){return x.id===d.cid})[0],n=DB.staffIn(c,d);if(on&&n>0)return {error:'Move or archive the '+n+' active staff first.'};d.archived=on;logAct((on?'Archived':'Restored')+' department '+d.name);save();buildSearch();return {ok:true}},
  findDept:function(u,name){var c=S.cols.filter(function(c){return c.uni===u&&!c.archived});for(var i=0;i<c.length;i++){var d=S.deps.filter(function(d){return d.cid===c[i].id&&d.name.toLowerCase()===(name||'').toLowerCase()&&!d.archived})[0];if(d)return {college:c[i],dept:d}}return null},
  /* universities (FR-23, FR-36) */
  addUni:async function(o){var code=(o.code||'').trim().toUpperCase(),name=(o.name||'').trim(),d=(o.domain||'').trim().toLowerCase();
    if(!code||!name||!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d))return {error:'Enter a short name, a name and a valid e-mail domain.'};
    if(S.unis.some(function(u){return u.code===code||u.name.toLowerCase()===name.toLowerCase()||u.domain===d}))return {error:'Duplicate name, short name or e-mail domain.'};
    S.unis.push({code:code,name:name,domain:d,website:o.website||'',status:'Active'});logAct('Registered university '+name);save();dmap();
    if(o.admin){var r=await Auth.createAccount({email:o.admin,role:'uadmin',uni:code,name:name+' Admin'});if(r.error)return {ok:true,warn:'University created, but the invitation failed: '+r.error}}return {ok:true}},
  editUni:function(code,o){var u=uni(code);var d=(o.domain||'').trim().toLowerCase();if(S.unis.some(function(x){return x.code!==code&&(x.name.toLowerCase()===o.name.trim().toLowerCase()||x.domain===d)}))return {error:'Duplicate name or e-mail domain.'};u.name=o.name.trim();u.domain=d;u.website=o.website||'';logAct('Edited university '+u.name);save();dmap();return {ok:true}},
  setUniStatus:function(code,st){uni(code).status=st;logAct((st==='Active'?'Reactivated ':'Suspended ')+uni(code).name);save();buildSearch()},
  /* accounts */
  accounts:function(){var u=session();return S.accounts.filter(function(a){return u.role==='super'||(a.uni===u.uni&&R[a.role]<=1)})},
  setActive:function(email,on){var u=session(),a=acct(email);if(!a||(u.role!=='super'&&(a.uni!==u.uni||R[a.role]>1)))return false;if(a.email===u.email)return false;a.active=on;logAct((on?'Reactivated ':'Deactivated ')+a.email);save();return true},
  mail:function(){return S.mail},
  /* positions & interests (FR-33) */
  positions:function(){return S.positions.map(function(p){return {name:p.name,category:p.category,n:S.staff.filter(function(s){return s.position===p.name}).length}})},
  addPosition:function(n,c){n=n.trim();if(!n)return {error:'Enter a title.'};if(S.positions.some(function(p){return p.name.toLowerCase()===n.toLowerCase()}))return {error:'This position already exists.'};S.positions.push({name:n,category:c});logAct('Added position '+n);save();return {ok:true}},
  renamePosition:function(o,n){n=n.trim();if(!n||S.positions.some(function(p){return p.name.toLowerCase()===n.toLowerCase()&&p.name!==o}))return {error:'Duplicate or empty title.'};S.positions.forEach(function(p){if(p.name===o)p.name=n});S.staff.forEach(function(s){if(s.position===o)s.position=n});logAct('Renamed position '+o+' to '+n);save();buildSearch();return {ok:true}},
  removePosition:function(n){if(S.staff.some(function(s){return s.position===n}))return {error:'This position is in use. Merge it into another one instead.'};S.positions=S.positions.filter(function(p){return p.name!==n});logAct('Removed position '+n);save();return {ok:true}},
  mergePosition:function(a,b){S.staff.forEach(function(s){if(s.position===a)s.position=b});S.positions=S.positions.filter(function(p){return p.name!==a});logAct('Merged position '+a+' into '+b);save();buildSearch();return {ok:true}},
  interests:function(){var m={};S.staff.forEach(function(s){(s.interests||'').split(/\s*,\s*/).filter(Boolean).forEach(function(k){m[k]=(m[k]||0)+1})});return Object.keys(m).sort(function(a,b){return a.toLowerCase()<b.toLowerCase()?-1:1}).map(function(k){return {name:k,n:m[k]}})},
  mergeInterest:function(from,to){to=to.trim();if(!to)return {error:'Enter the target keyword.'};S.staff.forEach(function(s){var l=(s.interests||'').split(/\s*,\s*/).filter(Boolean).map(function(k){return k===from?to:k}),seen={};s.interests=l.filter(function(k){var x=k.toLowerCase();return seen[x]?false:(seen[x]=1)}).join(', ')});logAct('Merged keyword '+from+' into '+to);save();buildSearch();return {ok:true}},
  /* search log (FR-32): anonymous */
  logSearch:function(term,filters,count){term=(term||'').trim().toLowerCase();if(!term)return;S.searches.push({term:term,filters:filters||{},count:count,at:now()});S.searches=S.searches.slice(-3000);save()},
  searches:function(from,to){return S.searches.filter(function(x){return (!from||x.at>=from)&&(!to||x.at<=to+'T23:59:59')})},
  auditLog:function(){var u=session();return S.log.filter(function(l){return u.role==='super'||l.uni===u.uni})},
  /* bulk import (FR-21) */
  checkRow:function(r,u,ctx){var e=[],g=function(k){return (r[k]||'').trim()};
    ['first_name','last_name','email','employee_no','position','department'].forEach(function(k){if(!g(k))e.push('Missing '+k)});
    var em=g('email').toLowerCase();if(em){if(!/^\S+@\S+\.\S+$/.test(em))e.push('Invalid e-mail');else if(em.split('@')[1]!==DB.DOM[u])e.push('E-mail not on @'+DB.DOM[u]);
      if(S.staff.some(function(s){return s.email===em})||ctx.em[em])e.push('Duplicate e-mail');ctx.em[em]=1}
    var no=g('employee_no');if(no){var key=u+'|'+no;if(S.staff.some(function(s){return s.uni===u&&s.empNo===no})||ctx.no[key])e.push('Duplicate employee number');ctx.no[key]=1}
    if(g('position')&&!S.positions.some(function(p){return p.name.toLowerCase()===g('position').toLowerCase()}))e.push('Unknown position');
    if(g('department')){var f=DB.findDept(u,g('department'));if(!f)e.push('Department does not exist');else{var us=session();if(us.role==='dadmin'&&f.dept.name!==us.dept)e.push('Outside your department')}}
    return e},
  commitImport:function(rows,u){return tx(function(){rows.forEach(function(r){var f=DB.findDept(u,r.department),p=S.positions.filter(function(p){return p.name.toLowerCase()===r.position.trim().toLowerCase()})[0];
      S.staff.push({id:S.nextStaff++,name:(r.first_name.trim()+' '+r.last_name.trim()),title:(r.academic_title||'').trim(),position:p.name,dept:f.dept.name,faculty:f.college.name,uni:u,empNo:r.employee_no.trim(),email:r.email.trim().toLowerCase(),phone:'',office:'',hours:'',bio:'',bioAr:'',interests:'',photo:'',emailVis:'Public',phoneVis:'Members',status:'active'})});
      logAct('Imported '+rows.length+' rows');buildSearch();return rows.length})},
  export:function(){return JSON.stringify(S)},
  restore:function(j){var o=JSON.parse(j);if(!o.staff||!o.accounts||!o.unis)throw new Error('Not a valid backup file.');localStorage.setItem(K,j);location.reload()},
  tx:tx,state:function(){return S},refresh:function(){buildSearch();dmap()},log:function(){return S.log},save:save,logAct:logAct,
  reset:function(){localStorage.removeItem(K);localStorage.removeItem(SK);location.reload()}
};
window.Auth=Auth;window.DB=DB;dmap();
window.esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
/* ---- nav: account menu ---- */
document.addEventListener('DOMContentLoaded',function(){
  var u=session(),b=document.querySelector('.navbar a.btn[href$="login.html"]');
  if(!b||!u)return;var pre=b.getAttribute('href').replace(/login\.html$/,''),adm=R[u.role]>=1,w=document.createElement('div');w.className='dropdown';
  w.innerHTML='<button class="'+b.className.replace(/\s*dropdown-toggle/,'')+' dropdown-toggle" data-bs-toggle="dropdown"><i class="bi bi-person-circle"></i> '+esc(u.name)+'</button><ul class="dropdown-menu dropdown-menu-end shadow"><li><a class="dropdown-item" href="'+pre+Auth.home(u.role)+'">'+(adm?'Admin dashboard':'Edit my profile')+'</a></li>'+(adm?'':'<li><a class="dropdown-item" href="'+pre+'privacy.html">Contact visibility</a></li>')+'<li><hr class="dropdown-divider"></li><li><a class="dropdown-item" href="#" id="lo">Log out</a></li></ul>';
  b.replaceWith(w);w.querySelector('#lo').onclick=function(e){e.preventDefault();Auth.signOut();location.href=pre+'login.html'}});
})();
