/* English / Arabic switch for every page. Language is kept in localStorage ("lang"). */
(function(){
var LS={get:function(k){try{return localStorage.getItem(k)}catch(e){return window.__ls&&window.__ls[k]||null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){(window.__ls=window.__ls||{})[k]=v}}};
var D={
/* universities */
'Egyptian Chinese University':'الجامعة المصرية الصينية',
'The British University in Egypt':'الجامعة البريطانية في مصر',
'The American University in Cairo':'الجامعة الأمريكية بالقاهرة',
'German University in Cairo':'الجامعة الألمانية بالقاهرة',
'Cairo University':'جامعة القاهرة',
'Egyptian Universities Federated Faculty & Staff Directory':'الدليل الاتحادي لأعضاء هيئة التدريس والعاملين بالجامعات المصرية',
'Egyptian Universities Federated Directory':'الدليل الاتحادي للجامعات المصرية',
'Federated directory':'الدليل الاتحادي',
/* mottos / about */
'Learn how to think, not what to think.':'تعلّم كيف تفكّر لا ماذا تفكّر.',
'Education New Era: Egypt and China learning together.':'التعليم عصر جديد: مصر والصين تتعلمان معاً.',
'Liberal-arts education in the heart of New Cairo.':'تعليم الفنون الحرة في قلب القاهرة الجديدة.',
'Engineering and technology with German academic partners.':'الهندسة والتكنولوجيا مع شركاء أكاديميين ألمان.',
"Egypt's flagship public university, founded 1908.":'جامعة مصر العامة الرائدة، تأسست عام 1908.',
'El Sherouk City, Cairo':'مدينة الشروق، القاهرة',
'El Sherouk City, Cairo. Motto: Learn How to Think not What to Think.':'مدينة الشروق، القاهرة. الشعار: تعلّم كيف تفكّر لا ماذا تفكّر.',
'Faculty members keep personal scholar pages.':'يحتفظ أعضاء هيئة التدريس بصفحات علمية شخصية.',
'Est. 2005':'تأسست 2005','Est. 2002':'تأسست 2002','Est. 2013':'تأسست 2013','Est. 1908':'تأسست 1908',
/* nav + common */
'Home':'الرئيسية','Search':'بحث','Browse':'تصفح','Universities':'الجامعات','All universities':'كل الجامعات',
'My account':'حسابي','Edit my profile':'تعديل ملفي','Contact visibility':'ظهور بيانات الاتصال',
'Log in':'تسجيل الدخول','Sign in':'تسجيل الدخول','Admin':'المشرف','Admin dashboard':'لوحة تحكم المشرف',
'All staff':'كل أعضاء هيئة التدريس','Browse faculties':'تصفح الكليات','Official site':'الموقع الرسمي',
'Staff':'أعضاء هيئة التدريس','Faculties':'الكليات','Departments':'الأقسام','Established':'سنة التأسيس',
'Featured staff':'أعضاء مميزون','About':'نبذة','Other universities':'جامعات أخرى','History':'التاريخ',
'More faculty members':'مزيد من أعضاء هيئة التدريس','View all faculty staff':'عرض كل أعضاء هيئة التدريس',
'View profile':'عرض الملف','No staff listed yet.':'لا يوجد أعضاء مسجلون بعد.',
'Find your university first':'اختر جامعتك أولاً','Staff members':'أعضاء هيئة التدريس',
'Previous':'السابق','Next':'التالي','Cards':'بطاقات','Table':'جدول','Filters':'عوامل التصفية',
'Search the directory':'البحث في الدليل','Results cover all active universities.':'تشمل النتائج كل الجامعات المفعّلة.',
'Keyword':'كلمة البحث','Name or interest':'الاسم أو الاهتمام','Name or research interest':'الاسم أو الاهتمام البحثي',
'University':'الجامعة','Faculty':'الكلية','Department':'القسم','Position':'الوظيفة','Staff type':'نوع العضو',
'All faculties':'كل الكليات','All departments':'كل الأقسام','All positions':'كل الوظائف','All':'الكل',
'Academic':'أكاديمي','Administrative':'إداري','Clear filters':'مسح عوامل التصفية',
'Sort by name':'ترتيب بالاسم','Sort by university':'ترتيب بالجامعة','Sort by department':'ترتيب بالقسم',
'Name':'الاسم','Biography':'السيرة','Research interests':'الاهتمامات البحثية','Export contact':'تصدير جهة الاتصال',
'Visible to logged-in users':'ظاهر للمسجّلين فقط','Filter by name, role or faculty':'تصفية بالاسم أو الوظيفة أو الكلية',
'Back to the university page':'العودة إلى صفحة الجامعة','Log in as admin':'دخول المشرف',
'Browse universities':'تصفح الجامعات','Institutional e-mail':'البريد الإلكتروني المؤسسي','Password':'كلمة المرور',
'Forgot password?':'نسيت كلمة المرور؟','Staff only':'للمشرفين فقط','Passcode':'رمز الدخول','Open dashboard':'فتح لوحة التحكم',
'Search and filter':'بحث وتصفية','Browse by structure':'تصفح حسب الهيكل','Staff and admin login':'دخول الأعضاء والمديرين',
'Lock':'قفل','Add staff':'إضافة عضو','Bulk import':'استيراد جماعي','View reports':'عرض التقارير',
'Active staff':'أعضاء نشطون','Pending requests':'طلبات معلّقة',
'Multi-University Hub · ECU, BUE, AUC, GUC, CU · front-end design (HTML, Bootstrap)':'مركز متعدد الجامعات · ECU، BUE، AUC، GUC، CU · تصميم واجهة (HTML, Bootstrap)',
'Faculty Staff Directory':'دليل أعضاء هيئة التدريس','front-end design (HTML, Bootstrap)':'تصميم واجهة (HTML, Bootstrap)',
/* positions */
'Professor':'أستاذ','Associate Professor':'أستاذ مشارك','Assistant Professor':'أستاذ مساعد','Lecturer':'مدرّس',
'Assistant Lecturer':'مدرّس مساعد','Teaching Assistant':'معيد','Administrative Officer':'موظف إداري','Dean':'عميد',
'Vice Dean':'وكيل الكلية','Head of Department':'رئيس القسم','Faculty Secretary':'سكرتير الكلية',
/* faculties */
'Administration & Services':'الإدارة والخدمات','Faculty of Applied Sciences & Arts':'كلية العلوم التطبيقية والفنون',
'Faculty of Arts':'كلية الآداب','Faculty of Business Administration':'كلية إدارة الأعمال',
'Faculty of Business Administration, Economics & Political Science':'كلية إدارة الأعمال والاقتصاد والعلوم السياسية',
'Faculty of Commerce':'كلية التجارة','Faculty of Computers & Artificial Intelligence':'كلية الحاسبات والذكاء الاصطناعي',
'Faculty of Computing':'كلية الحوسبة','Faculty of Dentistry':'كلية طب الأسنان','Faculty of Engineering':'كلية الهندسة',
'Faculty of Engineering & Materials Science':'كلية الهندسة وعلوم المواد',
'Faculty of Informatics & Computer Science':'كلية المعلوماتية وعلوم الحاسب',
'Faculty of Information Engineering & Technology':'كلية هندسة وتكنولوجيا المعلومات',
'Faculty of Languages & Chinese Studies':'كلية اللغات والدراسات الصينية','Faculty of Law':'كلية الحقوق',
'Faculty of Management Technology':'كلية تكنولوجيا الإدارة','Faculty of Medicine':'كلية الطب','Faculty of Nursing':'كلية التمريض',
'Faculty of Pharmacy':'كلية الصيدلة','Faculty of Pharmacy & Biotechnology':'كلية الصيدلة والتكنولوجيا الحيوية',
'Faculty of Science':'كلية العلوم','Graduate School of Education':'كلية الدراسات العليا للتربية','School of Business':'كلية إدارة الأعمال',
'School of Global Affairs & Public Policy':'كلية الشؤون العالمية والسياسات العامة',
'School of Humanities & Social Sciences':'كلية العلوم الإنسانية والاجتماعية','School of Sciences & Engineering':'كلية العلوم والهندسة',
/* departments */
'Accounting':'المحاسبة','Accounting & Finance':'المحاسبة والتمويل','Adult Health Nursing':'تمريض صحة البالغين','Anatomy':'التشريح',
'Arabic Language':'اللغة العربية','Artificial Intelligence':'الذكاء الاصطناعي','Biomedical Engineering':'الهندسة الطبية الحيوية',
'Biotechnology':'التكنولوجيا الحيوية','Botany':'النبات','Business Administration':'إدارة الأعمال','Business Informatics':'معلوماتية الأعمال',
'Chemistry':'الكيمياء','Chinese Language':'اللغة الصينية','Civil Engineering':'الهندسة المدنية','Clinical Pharmacy':'الصيدلة الإكلينيكية',
'Communication Engineering':'هندسة الاتصالات','Community Health Nursing':'تمريض صحة المجتمع','Computer Engineering':'هندسة الحاسبات',
'Computer Science':'علوم الحاسب','Computer Science & Engineering':'علوم وهندسة الحاسب','Cybersecurity':'الأمن السيبراني',
'Data Science':'علوم البيانات','Economics':'الاقتصاد','Educational Leadership':'القيادة التربوية','Electrical Engineering':'الهندسة الكهربائية',
'Electrical Power Engineering':'هندسة القوى الكهربائية','Electronics Engineering':'هندسة الإلكترونيات',
'English & Comparative Literature':'الأدب الإنجليزي والمقارن','English Language':'اللغة الإنجليزية','Finance':'التمويل',
'Graphic Design':'التصميم الجرافيكي','History':'التاريخ','Industrial Design':'التصميم الصناعي','Information Systems':'نظم المعلومات',
'Internal Medicine':'الباطنة','International Law':'القانون الدولي','Law':'القانون','Management':'الإدارة',
'Marketing':'التسويق','Materials Engineering':'هندسة المواد','Mathematics':'الرياضيات','Mechanical Engineering':'الهندسة الميكانيكية',
'Mechatronics':'الميكاترونيات','Mechatronics Engineering':'هندسة الميكاترونيات','Networks':'الشبكات','Oral Surgery':'جراحة الفم',
'Orthodontics':'تقويم الأسنان','Pharmaceutical Chemistry':'الكيمياء الصيدلانية','Pharmaceutical Technology':'التكنولوجيا الصيدلانية',
'Pharmaceutics':'الصيدلانيات','Pharmacognosy':'العقاقير','Pharmacology':'علم الأدوية','Philosophy':'الفلسفة','Physics':'الفيزياء',
'Political Science':'العلوم السياسية','Private Law':'القانون الخاص','Prosthodontics':'التعويضات السنية','Psychology':'علم النفس',
'Public Law':'القانون العام','Public Policy & Administration':'السياسات العامة والإدارة','Registrar Office':'مكتب التسجيل',
'Software Engineering':'هندسة البرمجيات','Student Affairs':'شؤون الطلاب','Surgery':'الجراحة','Teaching & Learning':'التعليم والتعلّم',
'Translation':'الترجمة','Engineering':'الهندسة'
};
var RX=[[/^(\w+): name or research interest$/,'$1: الاسم أو الاهتمام البحثي'],[/^(\d+) staff$/,'$1 عضو'],[/^(\d+) faculties ·?$/,'$1 كليات ·'],[/^(\d+) results?$/,'$1 نتيجة'],
 [/^Prof\. /,'أ.د. '],[/^Dr\. /,'د. '],[/^Eng\. /,'م. '],[/^Ms\. /,'أ. ']];
var AR=function(){return (LS.get('lang')||document.documentElement.lang)==='ar'};
function tr(s){
  if(s==null)return s; var k=s.trim(); if(!k)return s;
  var lead=s.match(/^\s*/)[0],trail=s.match(/\s*$/)[0];
  if(D[k]!==undefined)return lead+D[k]+trail;
  if(k.indexOf(' · ')>-1){var parts=k.split(' · '),hit=false;
    parts=parts.map(function(p){var t=tr1(p);if(t!==p)hit=true;return t});
    if(hit)return lead+parts.join(' · ')+trail}
  if(k.indexOf(', ')>-1){var ps=k.split(', '),h2=false;
    ps=ps.map(function(p){var t=tr1(p);if(t!==p)h2=true;return t});
    if(h2&&D[ps[ps.length-1]]===undefined)return lead+ps.join('، ')+trail}
  var r=tr1(k);return r!==k?lead+r+trail:s;
}
function tr1(k){
  if(D[k]!==undefined)return D[k];
  for(var i=0;i<RX.length;i++)if(RX[i][0].test(k))return k.replace(RX[i][0],RX[i][1]);
  return k;
}
var store=new WeakMap(),attrs=['placeholder','title','aria-label','alt'];
function walk(root,ar){
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
    var p=n.parentNode&&n.parentNode.nodeName;return(p==='SCRIPT'||p==='STYLE')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}});
  var n;while(n=w.nextNode()){
    if(!store.has(n))store.set(n,n.nodeValue);
    var o=store.get(n);if(!o.trim())continue;
    n.nodeValue=ar?tr(o):o;
  }
  root.querySelectorAll('[placeholder],[title],[aria-label],[alt]').forEach(function(el){
    attrs.forEach(function(a){
      if(!el.hasAttribute(a))return; var key='data-o-'+a;
      if(!el.hasAttribute(key))el.setAttribute(key,el.getAttribute(a));
      var o=el.getAttribute(key);
      if(a==='title'&&el.hasAttribute('hreflang'))return;
      el.setAttribute(a,ar?tr(o):o);
    });
  });
}
function applyLang(){
  var ar=AR(),h=document.documentElement;
  h.lang=ar?'ar':'en';h.dir=ar?'rtl':'ltr';
  document.querySelectorAll('link[href*="bootstrap/bootstrap"]').forEach(function(l){
    var href=l.getAttribute('href');
    l.setAttribute('href',ar?href.replace('bootstrap.min.css','bootstrap.rtl.min.css'):href.replace('bootstrap.rtl.min.css','bootstrap.min.css'));
  });
  walk(document.body,ar);
  if(!document.title.__o)document.title.__o=document.title;
  if(!window.__ot)window.__ot=document.title;
  document.title=ar?tr(window.__ot):window.__ot;
  if(window.onLangChange)window.onLangChange(ar);
}
function setLang(l){
  LS.set('lang',l);
  var f=location.pathname.split('/').pop();
  if(f==='index.html'||f==='index-ar.html'||f===''){
    var target=l==='ar'?'index-ar.html':'index.html';
    if(f!==target&&!(f===''&&l==='en')){location.href=(f===''?'':'')+target;return}
  }
  applyLang();
}
window.I18N={tr:tr,isAr:AR,setLang:setLang,apply:applyLang};
function init(){
  var f=location.pathname.split('/').pop();
  if(f==='index-ar.html'&&!LS.get('lang'))LS.set('lang','ar');
  var l=LS.get('lang');
  if(f==='index.html'&&l==='ar'){location.replace('index-ar.html');return}
  if(f==='index-ar.html'&&l==='en'){location.replace('index.html');return}
  document.querySelectorAll('a[hreflang]').forEach(function(a){
    a.addEventListener('click',function(e){e.preventDefault();setLang(a.getAttribute('hreflang'))});
  });
  applyLang();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
