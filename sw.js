const C="cloudy-v6",A=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-512-maskable.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>Promise.allSettled(A.map(u=>c.add(new Request(u,{cache:"reload"}))))));self.skipWaiting();});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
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
const T=(p,ms)=>new Promise((ok,ko)=>{const t=setTimeout(()=>ko(new Error("timeout")),ms);p.then(v=>{clearTimeout(t);ok(v);},x=>{clearTimeout(t);ko(x);});});
async function net(r,u){
  const nav=r.mode==="navigate",c=await caches.open(C),key=nav?"./index.html":r;
  const req=nav||/\.(html|webmanifest)$/.test(u.pathname)?new Request(r.url,{cache:"no-cache"}):r;
  const p=fetch(req).then(res=>{if(res.status===200&&res.type==="basic")c.put(key,res.clone()).catch(()=>{});return res;});
  try{return await T(p,nav?4000:15000);}
  catch(x){return (await c.match(r,{ignoreSearch:true}))||(nav&&await c.match("./index.html"))||Response.error();}
}
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin)return;
  if(u.pathname.includes("/_v/")){e.respondWith(relay(r,u));return;}
  e.respondWith(net(r,u));});
