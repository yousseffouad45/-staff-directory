/* usage: node bench.js [--url http://localhost:3000] [--users 1000] [--seconds 15]  (start the server with RATE_OFF=1 so one test machine is not rate-limited) */
const http=require('http'),https=require('https'),a=n=>{const i=process.argv.indexOf('--'+n);return i<0?null:process.argv[i+1]};
const URLB=new URL(a('url')||'http://127.0.0.1:3000'),USERS=+a('users')||1000,SECS=+a('seconds')||15,lib=URLB.protocol==='https:'?https:http;
const agent=new lib.Agent({keepAlive:true,maxSockets:USERS,rejectUnauthorized:false});
const TERMS=['ahmed','mohamed','sara','hassan','machine learning','big data','cyber','robotics','prof','dr','networks','khaled','nour','energy','data','mona','karim','laila'];
const get=p=>new Promise(res=>{const t=process.hrtime.bigint();const r=lib.request({host:URLB.hostname,port:URLB.port,path:p,agent,rejectUnauthorized:false},x=>{x.resume();x.on('end',()=>res({ms:Number(process.hrtime.bigint()-t)/1e6,ok:x.statusCode===200}))});r.on('error',()=>res({ms:0,ok:false}));r.setTimeout(30000,()=>r.destroy());r.end()});
const pct=(arr,p)=>arr[Math.min(arr.length-1,Math.floor(arr.length*p))];
(async()=>{let lat=[],err=0,stop=Date.now()+SECS*1000;
  const worker=async()=>{while(Date.now()<stop){const t=TERMS[(Math.random()*TERMS.length)|0],page=1+((Math.random()*5)|0),kind=Math.random();
    const r=await get(kind<.7?'/api/search?q='+encodeURIComponent(t)+'&page='+page:kind<.9?'/api/suggest?q='+encodeURIComponent(t.slice(0,3)):'/api/search?q='+encodeURIComponent(t)+'&university=CU&sort=department');r.ok?lat.push(r.ms):err++}};
  const t0=Date.now();await Promise.all(Array.from({length:USERS},worker));const sec=(Date.now()-t0)/1000;lat.sort((x,y)=>x-y);
  console.log(JSON.stringify({users:USERS,seconds:+sec.toFixed(1),requests:lat.length+err,errors:err,rps:Math.round(lat.length/sec),p50_ms:+pct(lat,.5).toFixed(1),p95_ms:+pct(lat,.95).toFixed(1),p99_ms:+pct(lat,.99).toFixed(1),max_ms:+lat[lat.length-1].toFixed(1)}));process.exit(0)})();
