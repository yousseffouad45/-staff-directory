/* Working search: filters the staff index (staff-data.js) and shows live suggestions. */
(function(){
var COL={NU:'#182a68',CU:'#6b2630',ECU:'#1b3470',BUE:'#1d2036',AUC:'#0e3e60',GUC:'#17181c'};
var UN={ECU:['Egyptian Chinese University','الجامعة المصرية الصينية'],BUE:['The British University in Egypt','الجامعة البريطانية في مصر'],
 AUC:['The American University in Cairo','الجامعة الأمريكية بالقاهرة'],GUC:['German University in Cairo','الجامعة الألمانية بالقاهرة'],CU:['Cairo University','جامعة القاهرة'],NU:['Nile University','جامعة النيل']};
var TR=function(s){return window.I18N&&I18N.isAr()?I18N.tr(s):s};
function norm(s){return(s||'').toLowerCase().replace(/[\u064B-\u0652]/g,'').replace(/^(prof\.|dr\.|eng\.|ms\.)\s*/,'')}
function hay(r){var u=UN[r[4]]||[(window.DB&&DB.UNI[r[4]])||r[4],''];
  return [r[1],r[2],r[3],r[4],u[0],u[1],I18N?I18N.tr(r[2]):'',I18N?I18N.tr(r[3]):'',r[5].join(' ')].join(' ').toLowerCase()}
function plink(base,id){return base+(id>435?'profile.html?id='+id:'profile-'+id+'.html')}
function find(q,u,f){
  var terms=(q||'').toLowerCase().trim().split(/\s+/).filter(Boolean);
  return (window.STAFF||[]).filter(function(r){
    if(u&&r[4]!==u)return false;
    if(f&&f(r)===false)return false;
    if(!terms.length)return true;
    var h=hay(r);return terms.every(function(t){return h.indexOf(t)>-1});
  });
}
window.StaffSearch={find:find};

/* ---------- empty-search validation (KAN-11) ---------- */
var EMPTY_MSG=['Please enter a search keyword or select a filter.','يرجى إدخال كلمة بحث أو اختيار عامل تصفية.'];
function emptyMsg(){return window.I18N&&I18N.isAr()?EMPTY_MSG[1]:EMPTY_MSG[0]}
function showMsg(anchor,where,info){
  var m=document.getElementById('searchMsg');
  if(!m){m=document.createElement('div');m.id='searchMsg';m.setAttribute('role','alert')}
  m.className='alert '+(info?'alert-info':'alert-warning')+' py-2 small';m.style.cssText='text-align:start';
  m.textContent=emptyMsg();
  if(where==='before')anchor.parentNode.insertBefore(m,anchor);else anchor.parentNode.insertBefore(m,anchor.nextSibling);
  m.style.display='block';
}
function hideMsg(){var m=document.getElementById('searchMsg');if(m)m.style.display='none'}
function hasCriteria(form){
  var ok=false;
  [].forEach.call(form.querySelectorAll('input[name],select[name]'),function(el){
    if(el.type==='hidden'||el.type==='submit'||el.type==='button')return;
    if((el.value||'').trim()!=='')ok=true});
  return ok;
}

/* ---------- search page ---------- */
var cards=document.querySelector('#vcards .row'),tb=document.querySelector('#vtable tbody');
if(cards&&tb){
  var P=new URLSearchParams(location.search),form=document.querySelector('#filters form');
  ['q','u','c','d','p','t'].forEach(function(k){var el=document.getElementById(k);if(el&&P.get(k))el.value=P.get(k)});
  var cnt=document.querySelector('section.col-lg-9 strong'),sortSel=document.querySelector('section.col-lg-9 select');
  var pg=document.querySelector('nav[aria-label="Pages"]'),PER=12,page=1;
  var ADM=/^(Administrative Officer|Faculty Secretary)/;
  function val(id){var e=document.getElementById(id);return e?e.value:''}
  function drawPager(pages){
    if(!pg)return;
    if(pages<2){pg.style.display='none';return}
    pg.style.display='';
    var it=function(label,n,cls){return '<li class="page-item '+(cls||'')+'">'+(cls&&/disabled|active/.test(cls)&&label!=='…'&&/disabled/.test(cls)?'<span class="page-link">'+label+'</span>':(label==='…'?'<span class="page-link">…</span>':'<a class="page-link" href="#" data-p="'+n+'">'+label+'</a>'))+'</li>'};
    var h='<ul class="pagination flex-wrap">'+it('Previous',page-1,page===1?'disabled':'');
    var list=[],last=0;
    for(var i=1;i<=pages;i++)if(i===1||i===pages||Math.abs(i-page)<=1)list.push(i);
    list.forEach(function(i){if(last&&i-last>1)h+=it('…',0,'disabled');h+=it(String(i),i,i===page?'active':'');last=i});
    h+=it('Next',page+1,page===pages?'disabled':'')+'</ul>';
    pg.innerHTML=h;
  }
  function go(n){page=n;render();var t=document.querySelector('section.col-lg-9');if(t)t.scrollIntoView({behavior:'smooth',block:'start'})}
  if(pg)pg.addEventListener('click',function(e){var a=e.target.closest('a[data-p]');if(!a)return;e.preventDefault();go(+a.getAttribute('data-p'))});
  function render(log,submitted){
    if(form&&!hasCriteria(form)){
      /* never list every staff member without a keyword or filter */
      showMsg(document.getElementById('vcards'),'before',!submitted&&!P.has('q'));
      cards.innerHTML='';tb.innerHTML='';if(cnt)cnt.textContent='0 results';if(pg)pg.style.display='none';
      return}
    hideMsg();
    var q=val('q'),u=val('u'),c=val('c'),d=val('d'),p=val('p'),t=val('t');
    var res=find(q,u,function(r){
      if(c&&r[3]!==c)return false;
      if(d&&r[2].split(' · ')[1]!==d)return false;
      if(p&&r[2].split(' · ')[0]!==p)return false;
      if(t==='Administrative'&&!ADM.test(r[2]))return false;
      if(t==='Academic'&&ADM.test(r[2]))return false;
      return true});
    var s=sortSel?sortSel.selectedIndex:0;
    res.sort(function(a,b){
      if(s===1)return a[4].localeCompare(b[4])||a[1].localeCompare(b[1]);
      if(s===2)return (a[2].split(' · ')[1]||'').localeCompare(b[2].split(' · ')[1]||'');
      return norm(a[1]).localeCompare(norm(b[1]))});
    if(cnt)cnt.textContent=res.length+' results';
    if(log&&window.DB)DB.logSearch(q,{u:u,c:c,d:d,p:p,t:t},res.length);
    var pages=Math.max(1,Math.ceil(res.length/PER));if(page>pages)page=pages;
    res=res.slice((page-1)*PER,page*PER);drawPager(pages);
    var init=function(n){return n.replace(/^(Prof\.|Dr\.|Eng\.|Ms\.)\s*/,'').split(/\s+/).slice(0,2).map(function(w){return w[0]}).join('')};
    cards.innerHTML=res.length?res.map(function(r){
      return '<div class="col"><a class="card h-100 text-decoration-none text-reset" href="'+plink('',r[0])+'"><div class="card-body d-flex gap-3"><div class="rounded-circle text-white flex-shrink-0 fw-bold d-flex align-items-center justify-content-center" style="width:56px;height:56px;background:'+COL[r[4]]+'">'+init(r[1])+'</div><div><div class="fw-semibold">'+r[1]+'</div><div class="small text-body-secondary">'+r[2].split(' · ')[0]+', '+r[3]+'</div><span class="badge mt-1" style="background:'+COL[r[4]]+'">'+r[4]+'</span></div></div></a></div>'}).join('')
      :'<div class="col-12"><div class="alert alert-light border">No staff match your search.</div></div>';
    tb.innerHTML=res.map(function(r){var n=r[1].replace(/^(Prof\.|Dr\.|Eng\.|Ms\.)\s*/,''),w=n.split(' ');
      return '<tr><td><a href="'+plink('',r[0])+'">'+r[1]+'</a></td><td>'+r[2].split(' · ')[0]+'</td><td>'+(r[2].split(' · ')[1]||r[3])+'</td><td><span class="badge" style="background:'+COL[r[4]]+'">'+r[4]+'</span></td></tr>'}).join('');
    if(window.I18N&&I18N.isAr())I18N.apply();
  }
  window.onLangChange=null;
  if(form){form.addEventListener('submit',function(e){e.preventDefault();page=1;
      render(true,true);if(!hasCriteria(form)){var qe=document.getElementById('q');if(qe)qe.focus()}});
    form.addEventListener('reset',function(){setTimeout(function(){page=1;render(false,true)},0)});
    var qi=document.getElementById('q');if(qi)qi.addEventListener('input',function(){page=1;render()});
    form.querySelectorAll('select').forEach(function(s){s.addEventListener('change',function(){page=1;render()})})}
  if(sortSel)sortSel.addEventListener('change',function(){page=1;render()});
  render(!!P.get('q'));
}

/* ---------- live suggestions under any search box that posts to search.html ---------- */
document.querySelectorAll('form[action$="search.html"] input[name="q"]').forEach(function(inp){
  if(inp.closest('#filters'))return;
  var form=inp.form,uni=form.querySelector('input[name="u"]'),box=document.createElement('div');
  var base=form.getAttribute('action').replace('search.html','');
  box.className='list-group shadow position-absolute w-100 text-start';box.style.cssText='z-index:1050;top:100%;margin-top:4px;display:none;max-height:340px;overflow:auto';
  inp.parentNode.style.position='relative';inp.parentNode.appendChild(box);
  inp.removeAttribute('list');inp.setAttribute('autocomplete','off');
  function show(){
    var v=inp.value.trim();if(v.length<2){box.style.display='none';return}
    var res=find(v,uni?uni.value:'');
    var html=res.slice(0,6).map(function(r){return '<a class="list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2" href="'+plink(base,r[0])+'"><span><span class="fw-semibold d-block">'+r[1]+'</span><span class="small text-body-secondary">'+TR(r[2])+' · '+TR(r[3])+'</span></span><span class="badge" style="background:'+COL[r[4]]+'">'+r[4]+'</span></a>'}).join('');
    if(res.length>6)html+='<button type="submit" class="list-group-item list-group-item-action text-primary fw-semibold">'+(window.I18N&&I18N.isAr()?'عرض كل ال'+res.length+' نتيجة':'See all '+res.length+' results')+'</button>';
    if(!res.length)html='<div class="list-group-item text-body-secondary">'+(window.I18N&&I18N.isAr()?'لا توجد نتائج':'No staff found')+'</div>';
    box.innerHTML=html;box.style.display='block';
  }
  form.addEventListener('submit',function(e){
    if(!hasCriteria(form)){e.preventDefault();box.style.display='none';showMsg(form,'after');inp.focus()}});
  inp.addEventListener('input',function(){hideMsg();show()});inp.addEventListener('focus',show);
  document.addEventListener('click',function(e){if(!form.contains(e.target))box.style.display='none'});
});
})();
