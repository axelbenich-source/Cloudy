const C="cloudy-v24",A=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-512-maskable.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(async c=>{const add=u=>c.add(new Request(u,{cache:"reload"}));await Promise.all(A.slice(0,2).map(add));await Promise.allSettled(A.slice(2).map(add));}));self.skipWaiting();});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("cloudy-")&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const ask=(c,a)=>new Promise(res=>{if(!c)return res("");const ch=new MessageChannel(),to=setTimeout(res,4000,"");ch.port1.onmessage=ev=>{clearTimeout(to);res(ev.data);};c.postMessage({tk:a},[ch.port2]);});
async function relay(r,u,cid){
  const id=u.pathname.split("/_v/")[1],a=u.searchParams.get("a"),n=+u.searchParams.get("n")||0,m=u.searchParams.get("m")||"video/mp4";
  const t=await ask(await self.clients.get(cid)||(await self.clients.matchAll({type:"window"}))[0],a);
  if(!t)return new Response("",{status:401});
  const rg=r.headers.get("range"),h={Authorization:"Bearer "+t};if(rg)h.Range=rg;
  let d;try{d=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"?alt=media",{headers:h});}catch(x){return new Response("",{status:502});}
  if(!d.ok)return new Response("",{status:d.status});
  const H={"Content-Type":m,"Accept-Ranges":"bytes","Cache-Control":"no-store"},g=/bytes=(\d+)-(\d*)/.exec(rg||"");
  if(d.status===206&&n&&g){const a=+g[1],b=g[2]?Math.min(+g[2],n-1):n-1;H["Content-Range"]="bytes "+a+"-"+b+"/"+n;H["Content-Length"]=b-a+1;return new Response(d.body,{status:206,headers:H});}
  if(n)H["Content-Length"]=n;
  return new Response(d.body,{status:200,headers:H});
}
const J=new Map(),wait=ms=>new Promise(r=>setTimeout(r,ms));
let gate=0;
const note=(t,g)=>self.clients.matchAll().then(l=>{if(!l.some(c=>c.visibilityState==="visible"))return self.registration.showNotification("Cloudy",{body:t,icon:"icon-192.png",tag:g||t});}).catch(()=>{});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window"}).then(l=>l[0]?l[0].focus():self.clients.openWindow("./")));});
const tell=m=>self.clients.matchAll().then(l=>l.forEach(c=>c.postMessage(m)));
self.addEventListener("message",e=>{const m=e.data||{};
  if(m.dl){J.set(m.dl.k,{...m.dl,got:0,ac:new AbortController()});e.ports[0].postMessage(1);}
  if(m.cancel&&J.has(m.cancel)){J.get(m.cancel).ac.abort();J.delete(m.cancel);}
  if(m.tok)for(const j of J.values())if(m.tok[j.acc])j.t=m.tok[j.acc].t;
  if(m.net)for(const j of J.values())if(j.cs)for(const c of j.cs){c.r=1;c.abort();}
  if(m.state)e.source.postMessage({state:[...J.values()].map(j=>({k:j.k,got:j.got}))});});
async function download(e,k){
  const j=J.get(k);if(!j)return new Response(null,{status:204});
  const url="https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(j.id)+"?alt=media",sig=j.ac.signal,T0=Date.now(),CAP=(self.navigator.deviceMemory||4)<=4?64<<20:96<<20,MIN=4<<20,MAX=16<<20,win=[];
  let finish,over=false,tm,waker,bad="",next=0,act=0,held=0,net=0,prev=0,acc=0,ticks=0,best=0,par=6,S=MIN,cool=0,lat=0,nl=0;
  j.cs=new Set();
  const st={max:0,seg:0,req:0,err:0,re:0,rl:0,dev:0,up:0};
  const wake=()=>{const f=waker;waker=null;if(f)f();},sleep=()=>new Promise(r=>waker=r);
  e.waitUntil(new Promise(ok=>finish=err=>{if(over)return;over=true;clearInterval(tm);if(err&&err!=="annulé")note(j.name+" : "+err);const ms=Date.now()-T0,avg=net/Math.max(1,ms)*1000;
    tell({end:k,err,got:net,st:{avg,max:Math.max(st.max,avg),seg:st.req,par:st.seg,err:st.err,re:st.re,rl:st.rl,dev:st.dev/Math.max(1,ticks),up:st.up,lat:lat/Math.max(1,nl),ms}}).finally(async()=>{J.delete(k);if(!err){await wait(4000);if(!J.size)await note("Transferts terminés.","fin");}ok();});}));
  const head={"Content-Type":j.mime||"application/octet-stream","Content-Disposition":"attachment; filename*=UTF-8''"+encodeURIComponent(j.name).replace(/['()*]/g,c=>"%"+c.charCodeAt(0).toString(16)),"Cache-Control":"no-store"};
  const fail=m=>{finish(m);return new Response(null,{status:204});};
  if(!j.size){try{const r=await fetch(url,{headers:{Authorization:"Bearer "+j.t},signal:sig});if(!r.ok)return fail("Erreur "+r.status);const b=await r.arrayBuffer();net=b.byteLength;finish();return new Response(b,{headers:head});}catch(x){return fail(x.message);}}
  const run=async s=>{
    for(let t=0;s.got<s.len&&!sig.aborted&&!bad;){
      const c=new AbortController(),stop=()=>c.abort(),g0=s.got;let to;const arm=()=>{clearTimeout(to);to=setTimeout(stop,30000);};
      sig.addEventListener("abort",stop);j.cs.add(c);
      try{
        while(Date.now()<gate&&!sig.aborted)await wait(250);
        arm();st.req++;const t0=Date.now();
        const r=await fetch(url,{headers:{Authorization:"Bearer "+j.t,Range:"bytes="+(s.a+s.got)+"-"+(s.a+s.len-1)},signal:c.signal});
        lat+=Date.now()-t0;nl++;
        if(r.status!==206&&!(r.status===200&&!s.a&&!s.got&&s.len===j.size)){
          const x=new Error("Erreur "+r.status);x.s=r.status;x.ra=+r.headers.get("retry-after")||0;
          x.rl=r.status===429||(r.status===403&&/ratelimit/i.test(await r.text()));c.abort();throw x;}
        const cr=r.headers.get("content-range");if(cr&&!cr.endsWith("/*")&&!cr.endsWith("/"+j.size)){c.abort();const x=new Error("Fichier modifié sur Drive, actualise la liste");x.s=412;throw x;}
        const rd=r.body.getReader();
        for(;;){const{value,done}=await rd.read();if(done)break;arm();const v=value.subarray(0,s.len-s.got);if(!v.length)continue;s.q.push(v);s.got+=v.length;net+=v.length;wake();}
        if(s.got<s.len)throw new Error("incomplet");
      }catch(x){
        if(sig.aborted)break;
        if(c.r)continue;
        if(s.got>g0)t=0;
        if(x.s===401){if(++t>100){bad="Session expirée";break;}if(t===2)note("Ouvre Cloudy pour reconnecter "+j.acc);tell({need:j.acc,bad:j.t});await wait(6000);continue;}
        st.err++;
        if(x.rl){st.rl++;if(Date.now()>gate){par=Math.max(1,par>>1);best=0;}cool=Date.now()+30000;gate=Date.now()+(x.ra*1000||2000);}
        if(self.navigator.onLine===false){st.re++;await wait(3000);continue;}
        if((x.s>=400&&x.s<500&&x.s!==408&&!x.rl)||++t>12){bad=x.s?x.message:"Réseau coupé";break;}
        st.re++;await wait(x.ra*1000||Math.min(30000,500*2**t)+Math.random()*500);
      }finally{clearTimeout(to);j.cs.delete(c);sig.removeEventListener("abort",stop);}
    }
    act--;wake();fill();
  };
  const fill=()=>{const cap=J.size>1?Math.min(3,par):par;
    while(!over&&!bad&&!sig.aborted&&next<j.size&&act<cap&&(!win.length||held+S<=Math.max(2*MIN,CAP/Math.max(1,J.size)))){
      const s={a:next,len:Math.min(S,j.size-next),got:0,q:[]};next+=s.len;held+=s.len;win.push(s);act++;st.seg=Math.max(st.seg,act);run(s);}};
  tm=setInterval(()=>{
    const d=net-prev;prev=net;ticks++;st.max=Math.max(st.max,d);acc+=d;
    if(!act&&next<j.size)st.dev++;
    tell({prog:k,got:net});
    if(ticks%3===0){const rate=acc/3;acc=0;
      if(rate>best*1.1&&Date.now()>cool){if(ticks>6&&par>6)st.up=1;best=rate;par=Math.min(8,par+1);}
      else if(rate<best*.7){par=Math.max(2,par-1);best=rate;}
      S=Math.max(MIN,Math.min(MAX,Math.floor(CAP/Math.max(1,J.size)/(par+2)/1048576)*1048576,Math.round(rate/par*6/1048576)*1048576));fill();}
  },1000);
  sig.addEventListener("abort",()=>{finish("annulé");wake();});
  fill();
  while(win[0]&&!win[0].got&&!bad&&!sig.aborted)await sleep();
  if(bad||sig.aborted){const m=bad||"annulé";const res=fail(m);j.ac.abort();return res;}
  const body=new ReadableStream({
    async pull(c){for(;;){
      if(sig.aborted&&!bad){c.error(new Error("annulé"));return;}
      const s=win[0];
      if(!s){if(next>=j.size){c.close();finish();return;}if(bad){c.error(new Error(bad));finish(bad);return;}fill();if(!win.length)await sleep();continue;}
      if(s.q.length){for(const v of s.q){c.enqueue(v);held-=v.length;}s.q=[];if(s.got===s.len)win.shift();fill();return;}
      if(s.got===s.len){win.shift();fill();continue;}
      if(bad){c.error(new Error(bad));finish(bad);j.ac.abort();return;}
      await sleep();
    }},
    cancel(){finish("annulé");j.ac.abort();}},new ByteLengthQueuingStrategy({highWaterMark:8<<20}));
  head["Content-Length"]=j.size;
  return new Response(body,{headers:head});
}
async function net(e,r,u){
  const nav=r.mode==="navigate",c=await caches.open(C),key=nav?"./index.html":r;
  const p=fetch(nav||/\.(html|webmanifest)$/.test(u.pathname)?new Request(r.url,{cache:"no-cache"}):r).then(res=>{if(res.status===200&&res.type==="basic")c.put(key,res.clone()).catch(()=>{});return res;});
  const hit=await c.match(key,{ignoreSearch:true});
  if(hit){e.waitUntil(p.catch(()=>{}));return hit;}
  return p.catch(()=>Response.error());
}
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);
  if(r.method==="POST"&&u.origin===location.origin&&u.pathname.endsWith("/_share")){e.respondWith(r.formData().then(async d=>{const c=await caches.open("share");let i=0;for(const f of d.getAll("f"))await c.put("_s/"+Date.now()+"-"+i++,new Response(f,{headers:{"x-n":encodeURIComponent(f.name),"content-type":f.type}}));return Response.redirect("./",303);}));return;}
  if(r.method!=="GET"||u.origin!==location.origin||u.searchParams.has("maj"))return;
  if(u.pathname.includes("/_dl/")){e.respondWith(download(e,decodeURIComponent(u.pathname.split("/_dl/")[1])));return;}
  if(u.pathname.includes("/_v/")){e.respondWith(relay(r,u,e.clientId));return;}
  e.respondWith(net(e,r,u));});
