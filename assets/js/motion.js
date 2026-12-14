(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches||!window.IntersectionObserver)return;
const bar=document.body.appendChild(document.createElement('div'));bar.className='progress-top';
addEventListener('scroll',()=>{const m=document.documentElement.scrollHeight-innerHeight;bar.style.scale=(m?scrollY/m:0)+' 1'},{passive:true});
const io=new IntersectionObserver(es=>es.filter(e=>e.isIntersecting).forEach((e,i)=>{const el=e.target;io.unobserve(el);el.style.opacity='';
el.animate([{opacity:0,transform:'translateY(28px)'},{opacity:1,transform:'none'}],{duration:700,delay:i*70,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});
el.querySelectorAll('[data-count]').forEach(n=>{const end=+n.dataset.count,t0=performance.now();const step=t=>{const p=Math.max(0,Math.min((t-t0)/1200,1));n.textContent=Math.round(end*(1-(1-p)**3));if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)})}));
document.querySelectorAll('main h1,main .card,main .accordion-item,main tbody tr,.dash-hero,footer .container').forEach(el=>{if(el.closest('.modal,.carousel')||el.parentElement.closest('.card'))return;el.style.opacity=0;io.observe(el)});
})();
(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
addEventListener('pointerdown',e=>{const b=e.target.closest('.btn');if(!b)return;const r=b.getBoundingClientRect(),s=b.appendChild(document.createElement('span'));s.className='ripple';s.style.left=e.clientX-r.left+'px';s.style.top=e.clientY-r.top+'px';s.animate([{scale:1,opacity:1},{scale:25,opacity:0}],600).onfinish=()=>s.remove()});
document.querySelectorAll('main a.card').forEach(c=>{c.onpointermove=e=>{const r=c.getBoundingClientRect();c.style.transform=`perspective(700px) rotateX(${(.5-(e.clientY-r.top)/r.height)*7}deg) rotateY(${((e.clientX-r.left)/r.width-.5)*7}deg)`};c.onpointerleave=()=>c.style.transform=''});
if(window.IntersectionObserver){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);e.target.animate([{opacity:0,translate:'-30px 0'},{opacity:1,translate:'0 0'}],{duration:800,easing:'ease-out'})}}));document.querySelectorAll('.timeline li').forEach(x=>io.observe(x))}
})();
document.querySelectorAll('[data-filter]').forEach(q=>q.oninput=()=>{const v=q.value.trim().toLowerCase();document.querySelectorAll('[data-fac]').forEach(s=>{let any=false;s.querySelectorAll('[data-p]').forEach(p=>{const ok=p.textContent.toLowerCase().includes(v)||s.dataset.fac.toLowerCase().includes(v);p.hidden=!ok;any=any||ok});s.hidden=!any})});
