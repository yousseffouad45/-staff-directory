const http=require('http'),https=require('https'),fs=require('fs'),path=require('path'),{open}=require('./db');
const C=require('./core');const {AppError,bad}=C;
const MIME={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
function createApp(db,opt={}){
  C.SearchService.batch=true;const audit=new C.AuditLog(db),mail=new C.NotificationService(db),auth=new C.AuthService(db,audit,mail),search=new C.SearchService(db),reqs=new C.RequestService(db),imp=new C.ImportService(db),rep=new C.ReportService(db);
  const buckets=new Map(),LIM={login:+process.env.RATE_LOGIN||10,search:+process.env.RATE_SEARCH||240,other:+process.env.RATE_OTHER||600};/* per IP per minute */
  function limited(ip,kind){const k=ip+kind,now=Date.now();let b=buckets.get(k);if(!b||now-b.t>60000){b={t:now,n:0};buckets.set(k,b)}return ++b.n>LIM[kind]}
  setInterval(()=>{const n=Date.now();for(const [k,b] of buckets)if(n-b.t>60000)buckets.delete(k)},60000).unref();
  const routes=[];const R=(m,p,fn,o={})=>routes.push({m,re:new RegExp('^'+p.replace(/:(\w+)/g,'(?<$1>[^/]+)')+'$'),fn,o});
  const num=v=>{const n=+v;if(!Number.isInteger(n))bad('Invalid id.');return n};
  /* ---- public ---- */
  R('GET','/api/health',()=>({ok:true,fts:db.fts}));
  R('GET','/api/universities',()=>db.prepare("SELECT university_id id,name,short_name,email_domain FROM university WHERE status='Active'").all());
  R('GET','/api/search',c=>search.search(c.q,!!c.user),{kind:'search'});
  R('GET','/api/suggest',c=>search.suggest(c.q.q),{kind:'search'});
  R('GET','/api/staff/:id',c=>C.profile(db,num(c.p.id),!!c.user));
  R('GET','/api/staff/:id/vcard',c=>({raw:C.vcard(C.profile(db,num(c.p.id),!!c.user)),type:'text/vcard'}));
  /* ---- auth ---- */
  R('POST','/api/login',c=>{const r=auth.login(c.body.email,c.body.password,c.ip);c.setSid=r.sid;return {csrf:r.csrf,user:{email:r.user.email,role:r.user.role,university_id:r.user.university_id}}},{kind:'login',pub:true});
  R('POST','/api/logout',c=>{auth.logout(c.sid);c.clearSid=true;return {ok:true}},{pub:true});
  R('GET','/api/me',c=>c.user?{csrf:c.csrf,user:{email:c.user.email,role:c.user.role,university_id:c.user.university_id,department_id:c.user.department_id}}:{user:null},{pub:true});
  R('POST','/api/password/forgot',c=>{auth.forgot(c.body.email,c.base);return {message:'If an account exists, a reset link was sent.'}},{kind:'login',pub:true});
  R('POST','/api/password/reset',c=>{auth.reset(c.body.token,c.body.password);return {ok:true}},{kind:'login',pub:true});
  R('POST','/api/activate',c=>{auth.activate(c.body.token,c.body.password);return {ok:true}},{kind:'login',pub:true});
  R('POST','/api/password/change',c=>{need(c);c.user.changePassword(c.body.old,c.body.password);return {ok:true}});
  const need=c=>{if(!c.user)bad('Please log in.',401)},admin=(c,r=1)=>{need(c);if(c.user.rank<r)bad('Not allowed.',403)};
  /* ---- own profile ---- */
  R('PUT','/api/me/profile',c=>{need(c);return reqs.submit(c.user,c.body,c.ip)});
  R('PUT','/api/me/visibility',c=>{need(c);const ok=['Public','Members','Hidden'];if(!ok.includes(c.body.email_visibility)||!ok.includes(c.body.phone_visibility))bad('Invalid visibility.');
    const r=db.prepare('UPDATE staff SET email_visibility=?,phone_visibility=? WHERE user_id=?').run(c.body.email_visibility,c.body.phone_visibility,c.user.user_id);if(!r.changes)bad('No staff profile.');audit.record(c.user,'VISIBILITY','staff',null,null,c.ip);return {ok:true}});
  R('GET','/api/me/requests',c=>{need(c);return reqs.mine(c.user)});
  R('POST','/api/requests/:id/cancel',c=>{need(c);reqs.cancel(c.user,num(c.p.id));return {ok:true}});
  /* ---- admin ---- */
  R('GET','/api/requests',c=>{admin(c);return reqs.pending(c.user)});
  R('POST','/api/requests/:id/approve',c=>{admin(c);reqs.decide(c.user,num(c.p.id),true,null,c.ip);return {ok:true}});
  R('POST','/api/requests/:id/reject',c=>{admin(c);reqs.decide(c.user,num(c.p.id),false,c.body.comment,c.ip);return {ok:true}});
  R('GET','/api/admin/staff',c=>{admin(c);const p=Math.max(1,+c.q.page||1),w=c.user.rank===3?'1=1':c.user.rank===2?'university_id=?':'department_id=?',a=c.user.rank===3?[]:[c.user.rank===2?c.user.university_id:c.user.department_id];
    return {total:db.prepare('SELECT COUNT(*) n FROM staff WHERE '+w).get(...a).n,rows:db.prepare('SELECT staff_id id,first_name,last_name,email,status FROM staff WHERE '+w+' ORDER BY last_name LIMIT 50 OFFSET ?').all(...a,(p-1)*50)}});
  R('POST','/api/staff/:id/:act',c=>{admin(c);const s=db.prepare('SELECT * FROM staff WHERE staff_id=?').get(num(c.p.id));if(!s||!c.user.inScope(s))bad('Staff not found in your scope.',404);
    if(!['archive','restore'].includes(c.p.act))bad('Unknown action.',404);const on=c.p.act==='restore';
    db.tx(()=>{db.prepare('UPDATE staff SET status=? WHERE staff_id=?').run(on?'Active':'Archived',s.staff_id);if(s.user_id)db.prepare('UPDATE user_account SET is_active=? WHERE user_id=?').run(on?1:0,s.user_id);if(!on&&s.user_id)db.prepare('DELETE FROM session WHERE user_id=?').run(s.user_id);audit.record(c.user,on?'RESTORE':'ARCHIVE','staff',s.staff_id,null,c.ip)});C.SearchService.cache.clear();return {ok:true}});
  R('POST','/api/accounts',c=>{admin(c,2);return {id:auth.createAccount(c.user,c.body,c.base)}});
  R('POST','/api/import',c=>{admin(c);const rows=c.body.rows;if(!Array.isArray(rows)||rows.length>5000)bad('Send up to 5000 rows.');
    if(!c.body.confirm){const v=imp.validate(c.user,rows);return {valid:v.good.length,errors:v.errors}}return imp.commit(c.user,rows,c.ip)});
  R('GET','/api/reports/:type',c=>{admin(c);return rep.generate(c.user,c.p.type,c.q)});
  R('GET','/api/audit',c=>{admin(c,2);return audit.list(c.user,c.q)});
  /* ---- http ---- */
  const secure=!!opt.tls,hdr={'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'",'Cache-Control':'no-store'};
  if(secure)hdr['Strict-Transport-Security']='max-age=31536000; includeSubDomains';
  const send=(res,code,body,type='application/json',extra={})=>{res.writeHead(code,{...hdr,'Content-Type':type,...extra});res.end(typeof body==='string'||Buffer.isBuffer(body)?body:JSON.stringify(body))};
  function cookies(req){const o={};(req.headers.cookie||'').split(/;\s*/).forEach(p=>{const i=p.indexOf('=');if(i>0)o[p.slice(0,i)]=decodeURIComponent(p.slice(i+1))});return o}
  const root=path.resolve(opt.staticRoot||path.join(__dirname,'..'));
  function serveStatic(req,res){let p=decodeURIComponent(new URL(req.url,'http://x').pathname);if(p==='/')p='/index.html';const f=path.resolve(path.join(root,p));
    if(!f.startsWith(root+path.sep)||/[\\/](server|\.git|node_modules)[\\/]/.test(f)||/\.(db|sql)$/.test(f)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return send(res,404,'Not found','text/plain');
    send(res,200,fs.readFileSync(f),MIME[path.extname(f)]||'application/octet-stream',{'Cache-Control':'public, max-age=300'})}
  return async function handler(req,res){
    try{const url=new URL(req.url,'http://x');if(!url.pathname.startsWith('/api/'))return serveStatic(req,res);
      const ip=req.socket.remoteAddress,route=routes.find(r=>r.m===req.method&&r.re.test(url.pathname));if(!route)return send(res,404,{error:'Not found'});
      if(limited(ip,route.o.kind||'other')&&!process.env.RATE_OFF)return send(res,429,{error:'Too many requests. Slow down.'},undefined,{'Retry-After':'60'});
      let body={};if(req.method!=='GET'){const ch=[];let n=0;for await(const d of req){n+=d.length;if(n>8e6)throw new AppError(413,'Body too large');ch.push(d)}const t=Buffer.concat(ch).toString();if(t){try{body=JSON.parse(t)}catch{throw new AppError(400,'Invalid JSON')}}}
      const sid=cookies(req).sid,s=auth.session(sid);
      if(req.method!=='GET'&&!(route.o.kind==='login')&&(s||!route.o.pub)&&s&&req.headers['x-csrf-token']!==s.csrf)throw new AppError(403,'Missing or wrong CSRF token');
      const c={q:Object.fromEntries(url.searchParams),p:route.re.exec(url.pathname).groups||{},body,ip,sid,user:s&&s.user,csrf:s&&s.csrf,base:(secure?'https://':'http://')+(req.headers.host||'localhost')};
      const out=route.fn(c),extra={};
      if(c.setSid)extra['Set-Cookie']='sid='+c.setSid+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=1800'+(secure?'; Secure':'');
      if(c.clearSid)extra['Set-Cookie']='sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0';
      if(out&&out.raw)return send(res,200,out.raw,out.type,extra);send(res,200,out,undefined,extra)}
    catch(e){if(e instanceof AppError)return send(res,e.status,{error:e.message});if(/UNIQUE|constraint/i.test(String(e.message)))return send(res,409,{error:'Duplicate or invalid data.'});console.error(e);send(res,500,{error:'Server error'})}}}
const cluster=require('cluster'),WORKERS=+process.env.WORKERS||Math.min(4,require('os').cpus().length);
if(require.main===module&&cluster.isPrimary&&WORKERS>1){/* NFR-02: several worker processes share one SQLite file (WAL mode allows parallel readers) */
  const db=open();console.log('Starting '+WORKERS+' workers');for(let i=0;i<WORKERS;i++)cluster.fork();cluster.on('exit',(w)=>{console.error('worker '+w.process.pid+' died, restarting');cluster.fork()});require('./backup').schedule(db)}
else if(require.main===module){
  const db=open(),port=+process.env.PORT||3000;let server;const certDir=path.join(__dirname,'certs');
  const key=process.env.TLS_KEY||path.join(certDir,'key.pem'),cert=process.env.TLS_CERT||path.join(certDir,'cert.pem'),tls=fs.existsSync(key)&&fs.existsSync(cert);
  const h=createApp(db,{tls});
  if(tls){server=https.createServer({key:fs.readFileSync(key),cert:fs.readFileSync(cert),minVersion:'TLSv1.2'},h).listen(port,()=>console.log('HTTPS (TLS 1.2+) on https://localhost:'+port));
    if(process.env.HTTP_REDIRECT_PORT)http.createServer((q,r)=>{r.writeHead(301,{Location:'https://'+(q.headers.host||'localhost').split(':')[0]+':'+port+q.url});r.end()}).listen(+process.env.HTTP_REDIRECT_PORT)}
  else{server=http.createServer(h).listen(port,()=>console.log('HTTP on http://localhost:'+port+' (no certificate found: run "npm run cert" for HTTPS; use a TLS proxy in production)'))}
  server.keepAliveTimeout=65000;if(WORKERS<=1)require('./backup').schedule(db)}
module.exports={createApp};
