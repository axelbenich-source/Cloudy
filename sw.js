const C="cloudy-v7",A=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-512-maskable.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>Promise.allSettled(A.map(u=>c.add(new Request(u,{cache:"reload"}))))));self.skipWaiting();});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("cloudy-")&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
async function relay(r,u){
  const id=u.pathname.split("/_v/")[1],t=u.searchParams.get("t"),n=+u.searchParams.get("n")||0,m=u.searchParams.get("m")||"video/mp4";
  const rg=r.headers.get("range"),h={Authorization:"Bearer "+t};if(rg)h.Range=rg;
  let d;try{d=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"?alt=media",{headers:h});}catch(x){return new Response("",{status:502});}
  if(!d.ok)return new Response("",{status:d.status});
  const H={"Content-Type":m,"Accept-Ranges":"bytes","Cache-Control":"no-store"},g=/bytes=(\d+)-(\d*)/.exec(rg||"");
  if(d.status===206&&n&&g){const a=+g[1],b=g[2]?Math.min(+g[2],n-1):n-1;H["Content-Range"]="bytes "+a+"-"+b+"/"+n;H["Content-Length"]=b-a+1;return new Response(d.body,{status:206,headers:H});}
  if(n)H["Content-Length"]=n;
  return new Response(d.body,{status:200,headers:H});
}
const J=new Map(),wait=ms=>new Promise(r=>setTimeout(r,ms));
const tell=m=>self.clients.matchAll().then(l=>l.forEach(c=>c.postMessage(m)));
self.addEventListener("message",e=>{const m=e.data||{};
  if(m.dl){J.set(m.dl.k,{...m.dl,got:0,ac:new AbortController()});e.ports[0].postMessage(1);}
  if(m.cancel&&J.has(m.cancel)){J.get(m.cancel).ac.abort();J.delete(m.cancel);}
  if(m.tok)for(const j of J.values())if(m.tok[j.acc])j.t=m.tok[j.acc].t;
  if(m.state)e.source.postMessage({state:[...J.values()].map(j=>({k:j.k,got:j.got}))});});
async function download(e,k){
  const j=J.get(k);if(!j)return new Response(null,{status:204});
  let finish;e.waitUntil(new Promise(ok=>finish=err=>{J.delete(k);tell({end:k,err});ok();}));
  const S=8<<20,win=[];let next=0;
  const part=async a=>{for(let t=0;;t++){try{
    const h={Authorization:"Bearer "+j.t};if(j.size)h.Range="bytes="+a+"-"+(Math.min(a+S,j.size)-1);
    const r=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(j.id)+"?alt=media",{headers:h,signal:j.ac.signal});
    if(!r.ok||(j.size>S&&r.status!==206))throw new Error("Erreur "+r.status);
    const b=new Uint8Array(await r.arrayBuffer());if(j.size&&b.length!==Math.min(S,j.size-a))throw new Error("incomplet");return b;
  }catch(x){if(j.ac.signal.aborted||t>4)throw x;await wait(1500*(t+1));}}};
  const fill=()=>{const n=J.size>1?2:4;while(win.length<n&&(next<j.size||!next)){const p=part(next);p.catch(()=>{});win.push(p);next+=S;}};
  fill();
  try{await win[0];}catch(x){finish(x.message);return new Response(null,{status:204});}
  const body=new ReadableStream({
    async pull(c){try{const b=await win.shift();j.got+=b.length;c.enqueue(b);tell({prog:k,got:j.got});fill();if(!win.length){c.close();finish();}}
      catch(x){c.error(x);finish(j.ac.signal.aborted?"annulé":x.message);}},
    cancel(){j.ac.abort();finish("annulé");}});
  const H={"Content-Type":j.mime||"application/octet-stream","Content-Disposition":"attachment; filename*=UTF-8''"+encodeURIComponent(j.name).replace(/['()*]/g,c=>"%"+c.charCodeAt(0).toString(16)),"Cache-Control":"no-store"};
  if(j.size)H["Content-Length"]=j.size;
  return new Response(body,{headers:H});
}
async function net(e,r,u){
  const nav=r.mode==="navigate",c=await caches.open(C),key=nav?"./index.html":r;
  const p=fetch(nav||/\.(html|webmanifest)$/.test(u.pathname)?new Request(r.url,{cache:"no-cache"}):r).then(res=>{if(res.status===200&&res.type==="basic")c.put(key,res.clone()).catch(()=>{});return res;});
  const hit=await c.match(key,{ignoreSearch:true});
  if(hit){e.waitUntil(p.catch(()=>{}));return hit;}
  return p.catch(()=>Response.error());
}
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin)return;
  if(u.pathname.includes("/_dl/")){e.respondWith(download(e,decodeURIComponent(u.pathname.split("/_dl/")[1])));return;}
  if(u.pathname.includes("/_v/")){e.respondWith(relay(r,u));return;}
  e.respondWith(net(e,r,u));});
