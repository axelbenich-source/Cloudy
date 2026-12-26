// version : à augmenter avec VER dans index.html
const C="cloudy-v39",A=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-512-maskable.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(async c=>{const add=u=>c.add(new Request(u,{cache:"reload"}));await Promise.all(A.slice(0,2).map(add));await Promise.allSettled(A.slice(2).map(add));}));self.skipWaiting();});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("cloudy-")&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const ask=(c,a)=>new Promise(res=>{if(!c)return res("");const ch=new MessageChannel(),to=setTimeout(res,4000,"");ch.port1.onmessage=ev=>{clearTimeout(to);res(ev.data);};c.postMessage({tk:a},[ch.port2]);});
async function relay(r,u,cid){
  const id=u.pathname.split("/_v/")[1],a=u.searchParams.get("a"),n=+u.searchParams.get("n")||0,m=u.searchParams.get("m")||"video/mp4";
  if(r.mode==="navigate"||!/^video\/[\w.+-]+$/i.test(m))return new Response("",{status:403});
  const t=await ask(await self.clients.get(cid)||(await self.clients.matchAll({type:"window"}))[0],a);
  if(!t)return new Response("",{status:401});
  const rg=r.headers.get("range"),h={Authorization:"Bearer "+t};if(rg)h.Range=rg;
  let d;try{d=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"?alt=media",{headers:h});}catch(x){return new Response("",{status:502});}
  if(!d.ok)return new Response("",{status:d.status});
  const H={"Content-Type":m,"Accept-Ranges":"bytes","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"sandbox"},g=/bytes=(\d+)-(\d*)/.exec(rg||"");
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
  if(m.tok)for(const j of J.values())if(j.T)for(const a in m.tok)j.T[a]=m.tok[a].t;
  if(m.net)for(const j of J.values())if(j.cs)for(const c of j.cs){c.r=1;c.abort();}
  if(m.state)e.source.postMessage({state:[...J.values()].map(j=>({k:j.k,got:j.got}))});});
const CRC=new Uint32Array(256).map((_,n)=>{for(let i=0;i<8;i++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n;});
const le=(...a)=>{const b=[];for(const[n,v]of a)for(let i=0;i<n;i++)b.push(v>>>(8*i)&255);return new Uint8Array(b);};
function zip(e,k,j){
  let done,over=false;const sig=j.ac.signal;e.waitUntil(new Promise(r=>done=r));
  const tm=setInterval(()=>tell({prog:k,got:j.got}),1000);
  const end=err=>{if(over)return;over=true;clearInterval(tm);if(err&&err!=="annulé")note("ZIP : "+err);tell({end:k,err,got:j.got}).finally(()=>{J.delete(k);done();});};
  async function*gen(){
    const cd=[],seen=new Set();let off=0;
    for(const f of j.zip){
      let name=f.name.replace(/[\/\\\x00-\x1f]/g,"_");if(/^\.*$/.test(name))name="fichier";
      for(let n=2,b=name;seen.has(name.toLowerCase());n++)name=b.replace(/(\.[^.]*)?$/,x=>" ("+n+")"+x);
      seen.add(name.toLowerCase());
      const nm=new TextEncoder().encode(name),d=new Date(f.d),h=d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1,day=Math.max(0,d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate();
      yield le([4,0x04034b50],[2,20],[2,0x808],[2,8],[2,h],[2,day],[4,0],[4,0],[4,0],[2,nm.length],[2,0]);yield nm;
      let crc=-1,got=0,comp=0;
      for(let t=0;;){
        try{
          if(got&&got>=f.size)break;
          const H={Authorization:"Bearer "+j.T[f.acc]};if(got)H.Range="bytes="+got+"-";
          const r=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(f.id)+"?alt=media",{headers:H,signal:sig});
          if(r.status!==(got?206:200)){const x=new Error("Erreur "+r.status);x.s=r.status;throw x;}
          const rd=r.body.getReader();
          for(;;){const{value,done}=await rd.read();if(done)break;
            for(let i=0;i<value.length;i+=65535){const v=value.subarray(i,i+65535),L=v.length;
              for(let q=0;q<L;q++)crc=CRC[(crc^v[q])&255]^(crc>>>8);
              got+=L;j.got+=L;comp+=5+L;t=0;yield le([1,0],[2,L],[2,L^65535]);yield v;}}
          if(got<f.size)throw new Error("incomplet");
          break;
        }catch(x){
          if(sig.aborted)throw x;
          if(x.s===401){if(++t>100)throw new Error("Session expirée");tell({need:f.acc,bad:j.T[f.acc]});await wait(6000);continue;}
          if((x.s>=400&&x.s<500&&![403,408,429].includes(x.s))||++t>8)throw new Error(x.s?x.message:"Réseau coupé");
          await wait(Math.min(30000,500*2**t));
        }
      }
      if(got!==f.size)throw new Error("Un fichier a changé sur Drive, actualise la liste");
      yield le([1,1],[2,0],[2,65535]);comp+=5;
      yield le([4,0x08074b50],[4,~crc],[4,comp],[4,got]);
      cd.push([le([4,0x02014b50],[2,20],[2,20],[2,0x808],[2,8],[2,h],[2,day],[4,~crc],[4,comp],[4,got],[2,nm.length],[2,0],[2,0],[2,0],[2,0],[4,0],[4,off]),nm]);
      off+=30+nm.length+comp+16;
    }
    let size=0;for(const c of cd)for(const p of c){size+=p.length;yield p;}
    yield le([4,0x06054b50],[2,0],[2,0],[2,cd.length],[2,cd.length],[4,size],[4,off],[2,0]);
  }
  const it=gen(),body=new ReadableStream({
    start(c){sig.addEventListener("abort",()=>{c.error(new Error("annulé"));end("annulé");});},
    async pull(c){try{const{value,done}=await it.next();if(sig.aborted)return;if(done){c.close();end();}else c.enqueue(value);}catch(x){if(!sig.aborted){c.error(x);end(x.message);}}},
    cancel(){end("annulé");j.ac.abort();}},new ByteLengthQueuingStrategy({highWaterMark:4<<20}));
  return new Response(body,{headers:{"Content-Type":"application/zip","Content-Disposition":"attachment; filename=\""+j.name+"\"","Cache-Control":"no-store"}});
}
async function download(e,k){
  const j=J.get(k);if(!j)return new Response(null,{status:204});
  if(j.zip)return zip(e,k,j);
  const url="https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(j.id)+"?alt=media",sig=j.ac.signal,T0=Date.now(),CAP=(self.navigator.deviceMemory||4)<=4?64<<20:96<<20,MIN=8<<20,MAX=16<<20,win=[];
  let finish,over=false,tm,waker,bad="",next=0,act=0,held=0,net=0,prev=0,acc=0,ticks=0,best=0,par=6,S=MIN,cool=0,lat=0,nl=0;
  j.cs=new Set();
  const st={max:0,seg:0,req:0,err:0,re:0,rl:0,dev:0,up:0};
  const wake=()=>{const f=waker;waker=null;if(f)f();},sleep=()=>new Promise(r=>waker=r);
  e.waitUntil(new Promise(ok=>finish=err=>{if(over)return;over=true;clearInterval(tm);if(err&&err!=="annulé")note((j.hid?"Fichier masqué":j.name)+" : "+err);const ms=Date.now()-T0,avg=net/Math.max(1,ms)*1000;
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
async function bgDone(e){
  const g=e.registration;
  if(g.id.startsWith("up-")){let ok=0,n=0;for(const r of await g.matchAll()){n++;const x=await r.responseReady.catch(()=>null);if(x&&(x.status===200||x.status===201))ok++;}
    if(e.updateUI)await e.updateUI({title:ok===n?ok+" fichier(s) envoyé(s)":(n-ok)+" envoi(s) à terminer : ouvre Cloudy"}).catch(()=>{});
    await tell({bgu:1});return;}
  const c=await caches.open("bgf"),m=await c.match("_bgm/"+g.id);if(!m)return;
  const list=await m.json();let ok=0;
  for(const rec of await g.matchAll()){
    const id=decodeURIComponent(new URL(rec.request.url).pathname.split("/files/")[1]),f=list.find(x=>x[0]===id);
    const res=await rec.responseReady.catch(()=>null);
    if(f&&res&&res.status===200)try{await c.put("_bgf/"+g.id+"/"+encodeURIComponent(id),new Response(res.body,{headers:{"Content-Type":f[2],"Content-Disposition":"attachment; filename*=UTF-8''"+encodeURIComponent(f[1]).replace(/['()*]/g,x=>"%"+x.charCodeAt(0).toString(16))}}));ok++;}catch(x){}
  }
  await c.delete("_bgm/"+g.id);
  const bad=list.length-ok;const t=ok+" fichier(s) prêt(s)"+(bad?", "+bad+" échec(s)":"")+" : ouvre Cloudy";
  if(e.updateUI)await e.updateUI({title:t}).catch(()=>{});
  await tell({bg:1,ok,bad,why:g.failureReason});
}
for(const n of ["backgroundfetchsuccess","backgroundfetchfail","backgroundfetchabort"])self.addEventListener(n,e=>e.waitUntil(bgDone(e)));
self.addEventListener("backgroundfetchclick",e=>e.waitUntil(self.clients.matchAll({type:"window"}).then(l=>l[0]?l[0].focus():self.clients.openWindow("./"))));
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
  if(u.pathname.includes("/_bgf/")){e.respondWith(caches.open("bgf").then(c=>c.match(r)).then(x=>x||new Response(null,{status:204})));return;}
  if(u.pathname.includes("/_v/")){e.respondWith(relay(r,u,e.clientId));return;}
  e.respondWith(net(e,r,u));});
