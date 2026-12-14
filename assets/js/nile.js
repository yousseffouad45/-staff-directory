/* Nile University: optional sixth university. Nothing shows until the Super Admin adds it (Universities page).
   Schools and programs follow nu.edu.eg; the staff are fictional sample data. */
(function(){
var SCHOOLS=[
 ['School of Engineering & Applied Sciences',[['Electronics & Computer Engineering','Embedded systems,Signal processing'],['Architecture & Urban Design','Sustainable cities,Digital design'],['Civil & Construction Engineering','Structures,Construction management'],['Mechanical Engineering','Robotics,Thermal systems'],['Industrial Engineering','Optimization,Quality engineering']]],
 ['School of Information Technology & Computer Science',[['Computer Science','Software engineering,Cybersecurity'],['Biomedical Informatics','Health data,Medical imaging'],['Artificial Intelligence','Machine learning,Computer vision']]],
 ['School of Business Administration',[['Management & Entrepreneurship','Entrepreneurship,Strategy'],['Finance','Corporate finance,Fintech'],['Operations Management & Supply Chain','Logistics,Supply chain analytics'],['Integrated Marketing Communications','Digital marketing,Brand strategy']]],
 ['School of Biotechnology',[['Applied Biotechnology','Molecular biology,Gene editing'],['Bioinformatics','Genomics,Computational biology']]],
 ['School of Energy & Environmental Engineering',[['Data & Environmental Engineering','Environmental data,Climate modeling'],['Smart Energy Systems Engineering','Renewable energy,Smart grids']]],
 ['School of Digital Humanities',[['Digital Media & Communication','Digital media,Content studies'],['Big Data in Culture & Society','Cultural analytics,Social data'],['Psychology','Cognitive psychology,Behavioral research']]],
 ['School of Sciences',[['Industrial Chemistry','Catalysis,Materials chemistry']]],
 ['School of Water Science & Food Security',[['Food Security','Precision agriculture,Food quality'],['Water Science','Water treatment,Hydrology']]]];
var FIRST='Amr,Mariam,Khaled,Salma,Tamer,Nada,Sherif,Yasmin,Hossam,Rana,Wael,Heba,Karim,Dalia,Mostafa,Noha,Ayman,Reem,Fady,Aya,Ramy,Ghada'.split(','),
    LAST='Fathy,Soliman,Ezzat,Hegazy,Mansour,Shawky,Barakat,Nassar,Lotfy,Sabry,Hamdy,Zaki,Farouk'.split(',');
var RANK=[['Prof.','Professor'],['Dr.','Associate Professor'],['Dr.','Lecturer'],['','Assistant Lecturer']];
DB.hasNile=function(){return DB.unis().some(function(u){return u.domain==='nu.edu.eg'&&u.seeded})};
DB.addNile=function(){
  var me=Auth.session();if(!me||me.role!=='super')return {error:'Only the Super Admin can add a university.'};
  if(DB.hasNile())return {error:'Nile University is already added.'};
  return DB.tx(function(){
    var S=DB.state(),u=S.unis.filter(function(x){return x.domain==='nu.edu.eg'||x.code==='NU'})[0];
    if(u&&u.domain!=='nu.edu.eg')return {error:'Another university already uses the short name NU.'};
    if(!u){u={code:'NU',status:'Active'};S.unis.push(u)}
    u.name='Nile University';u.domain='nu.edu.eg';u.website='https://nu.edu.eg';u.seeded=true;
    var n=0,emails={};S.staff.forEach(function(s){emails[s.email]=1});
    ['Professor','Associate Professor','Lecturer','Assistant Lecturer'].forEach(function(p){if(!S.positions.some(function(x){return x.name===p}))S.positions.push({name:p,category:'Academic'})});
    SCHOOLS.forEach(function(sc){
      var c=S.cols.filter(function(x){return x.uni===u.code&&x.name===sc[0]})[0];
      if(!c){c={id:S.nextCol++,uni:u.code,name:sc[0],archived:false};S.cols.push(c)}
      sc[1].forEach(function(d){
        if(!S.deps.some(function(x){return x.cid===c.id&&x.name===d[0]}))S.deps.push({id:S.nextDep++,cid:c.id,name:d[0],code:'',archived:false});
        for(var i=0;i<4;i++,n++){
          var name=FIRST[n%FIRST.length]+' '+LAST[n%LAST.length],email=name.toLowerCase().replace(' ','.')+'@nu.edu.eg';
          if(emails[email])email=email.replace('@',n+'@');emails[email]=1;
          S.staff.push({id:S.nextStaff++,name:name,title:RANK[i][0],position:RANK[i][1],dept:d[0],faculty:sc[0],uni:u.code,empNo:'NU'+(100+n),email:email,
            phone:'',office:'',hours:'',bio:'',bioAr:'',interests:d[1].split(',').join(', '),photo:'',emailVis:'Public',phoneVis:'Members',status:'active'});
        }
      });
    });
    DB.logAct('Added Nile University with '+n+' sample staff');DB.refresh();return {ok:true,staff:n};
  });
};
/* show it beside the other universities: menu, search filters, home page */
var nu=DB.unis().filter(function(u){return u.seeded&&u.domain==='nu.edu.eg'&&u.status==='Active'})[0];
if(!nu)return;
var inPages=/\/pages\//.test(location.pathname),P=inPages?'':'pages/',A=inPages?'../assets/':'assets/';
document.querySelectorAll('.navbar .dropdown-menu a[href$="uni-cu.html"]').forEach(function(a){
  a.parentNode.insertAdjacentHTML('afterend','<li><a class="dropdown-item d-flex align-items-center gap-2" href="'+P+'uni-nu.html"><span class="d-inline-block rounded-circle" style="width:.7rem;height:.7rem;background:#2788c8"></span>Nile University</a></li>')});
function opts(id,html){var e=document.getElementById(id);if(e)e.insertAdjacentHTML('beforeend',html)}
if(document.getElementById('vcards')){
  opts('u','<option value="NU">Nile University</option>');
  var amp=function(s){return s.replace(/&/g,'&amp;')};
  opts('c','<optgroup label="NU">'+SCHOOLS.map(function(s){return '<option>'+amp(s[0])+'</option>'}).join('')+'</optgroup>');
  opts('d','<optgroup label="NU">'+SCHOOLS.map(function(s){return s[1].map(function(d){return '<option>'+amp(d[0])+'</option>'}).join('')}).join('')+'</optgroup>');
}
var btn=document.querySelector('main a.btn[href="pages/uni-cu.html"][title], a.btn[href="pages/uni-cu.html"][title]');
if(btn)btn.insertAdjacentHTML('afterend','<a class="btn btn-light d-inline-flex align-items-center px-3 py-2 shadow-sm" style="min-height:56px" href="pages/uni-nu.html" title="Nile University"><img src="'+A+'img/uni/nu.png" height="30" alt="Nile University"></a>');
/* home page slider: a sixth slide with its own indicator */
var car=document.getElementById('uniCarousel');
if(car){
  var ar=document.documentElement.lang==='ar',dots=car.querySelector('.carousel-indicators');
  dots.insertAdjacentHTML('beforeend','<button type="button" data-bs-target="#uniCarousel" data-bs-slide-to="'+dots.children.length+'" aria-label="NU"></button>');
  car.querySelector('.carousel-inner').insertAdjacentHTML('beforeend','<div class="carousel-item"><div class="text-white text-center py-5 px-3" style="background:#182a68 url('+A+'img/uni/nu-banner.jpg) center/cover"><div class="py-4"><div class="d-inline-block bg-white rounded-4 shadow-lg px-4 py-3 mb-3"><img src="'+A+'img/uni/nu.png" height="56" alt="Nile University"></div><h2 class="h3">'+(ar?'جامعة النيل':'Nile University')+'</h2><p class="opacity-75 mb-3">'+(ar?'جامعة أهلية بحثية لريادة الأعمال.':'A national research and entrepreneurial university.')+'</p><a class="btn btn-warning" href="pages/uni-nu.html" style="--bs-btn-bg:#2788c8;--bs-btn-border-color:#2788c8;--bs-btn-hover-bg:#1d6da3;--bs-btn-hover-border-color:#1d6da3;--bs-btn-color:#fff;--bs-btn-hover-color:#fff">'+(ar?'افتح NU':'Open NU')+'</a></div></div></div>');
}
})();
