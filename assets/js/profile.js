/* Renders a staff profile from the store, applying privacy settings (FR-06, 07, 15, UC-03). */
(function(){
var COL={NU:'#182a68',CU:'#6b2630',ECU:'#1b3470',BUE:'#1d2036',AUC:'#0e3e60',GUC:'#17181c'},m=location.pathname.match(/profile-(\d+)\.html$/),id=m?m[1]:new URLSearchParams(location.search).get('id');
var main=document.querySelector('main');if(!main||!id||!window.DB)return;
var s=DB.get(id),u=Auth.session(),logged=!!u;
function na(msg){main.innerHTML='<div class="alert alert-light border mt-3"><strong>Profile not available.</strong> '+msg+'</div><a href="search.html">Back to search</a>'}
if(!s||!DB.visible(s))return na('This staff member is archived, or the university is suspended.');
var col=COL[s.uni]||'#102a47',un=DB.UNI[s.uni],ini=s.name.split(/\s+/).slice(0,2).map(function(w){return w[0]}).join('');
function show(v){return v==='Public'||(v==='Members'&&logged)}
var contact='<span class="badge text-bg-secondary"><i class="bi bi-lock"></i> Contact the department</span>';
var emailOk=show(s.emailVis),phoneOk=s.phone&&show(s.phoneVis);
var vc='BEGIN:VCARD\nVERSION:3.0\nFN:'+(s.title?s.title+' ':'')+s.name+'\nORG:'+un+'\nTITLE:'+s.position+(emailOk?'\nEMAIL:'+s.email:'')+(phoneOk?'\nTEL:'+s.phone:'')+'\nEND:VCARD';
var ints=(s.interests||'').split(/\s*,\s*/).filter(Boolean);
var bio=s.bio||(s.name+' is a member of the '+(s.dept||s.faculty)+' at '+un+(ints.length?', working on '+ints.join(' and ').toLowerCase():'')+'.');
var avatar=s.photo?'<img src="'+s.photo+'" class="rounded-circle flex-shrink-0" style="width:110px;height:110px;object-fit:cover" alt="">':'<div class="rounded-circle text-white flex-shrink-0 fw-bold d-flex align-items-center justify-content-center" style="width:110px;height:110px;background:'+col+'">'+esc(ini)+'</div>';
document.title=s.name+' · '+un;
main.innerHTML='<nav aria-label="breadcrumb"><ol class="breadcrumb"><li class="breadcrumb-item"><a href="browse.html">Universities</a></li><li class="breadcrumb-item"><a href="uni-'+s.uni.toLowerCase()+'.html">'+esc(un)+'</a></li><li class="breadcrumb-item">'+esc(s.faculty||'')+'</li><li class="breadcrumb-item active">'+esc(s.name)+'</li></ol></nav>'+
'<div class="card shadow-sm" style="border-top:5px solid '+col+'"><div class="card-body"><div class="mb-3"><span class="d-inline-flex align-items-center gap-2"><img src="../assets/img/uni/'+s.uni.toLowerCase()+'.png" height="40" alt=""><span class="lh-1 fw-bold text-primary">'+esc(un)+'</span></span></div><div class="d-flex gap-4 flex-wrap">'+avatar+'<div class="flex-grow-1"><h1 class="h3">'+esc((s.title?s.title+' ':'')+s.name)+'</h1><p class="mb-1">'+esc(s.position+(s.dept?' · '+s.dept:''))+'</p><p class="text-body-secondary">'+esc((s.faculty?s.faculty+', ':'')+un)+'</p>'+
'<p class="mb-1"><i class="bi bi-envelope"></i> '+(emailOk?'<a href="mailto:'+esc(s.email)+'">'+esc(s.email)+'</a>':contact)+'</p>'+
'<p class="mb-1"><i class="bi bi-telephone"></i> '+(phoneOk?esc(s.phone):(s.phone&&s.phoneVis==='Members'?'<span class="badge text-bg-secondary"><i class="bi bi-lock"></i> Visible to logged-in users</span>':contact))+'</p>'+
(s.office||s.hours?'<p class="mb-1"><i class="bi bi-geo-alt"></i> '+esc([s.office,s.hours].filter(Boolean).join(' · '))+'</p>':'')+
'</div><div><a class="btn btn-outline-primary" download="'+esc(s.name.replace(/\s+/g,'_'))+'.vcf" href="data:text/vcard;charset=utf-8,'+encodeURIComponent(vc)+'"><i class="bi bi-person-vcard"></i> Export contact</a></div></div><hr><h2 class="h6">Biography</h2><p>'+esc(bio)+'</p>'+(s.bioAr?'<p dir="rtl" lang="ar">'+esc(s.bioAr)+'</p>':'')+
'<h2 class="h6">Research interests</h2><p>'+(ints.map(function(k){return '<span class="badge text-bg-secondary me-1">'+esc(k)+'</span>'}).join('')||'<span class="text-body-secondary">None listed</span>')+'</p></div></div>'+
(logged?'':'<p class="small text-body-secondary mt-3">Private contact details are shown only as the staff member allows. <a href="login.html">Log in</a> to see members-only fields.</p>');
if(window.I18N&&I18N.isAr&&I18N.isAr())I18N.apply();
})();
