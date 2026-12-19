const C="coffre-v3",A=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)));self.skipWaiting();});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
async function relay(r,u){
  const id=u.pathname.split("/_v/")[1],t=u.searchParams.get("t"),n=+u.searchParams.get("n")||0,m=u.searchParams.get("m")||"video/mp4";
  const rg=r.headers.get("range"),h={Authorization:"Bearer "+t};if(rg)h.Range=rg;
  let d;try{d=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"?alt=media",{headers:h});}catch(x){return new Response("",{status:502});}
  if(!d.ok)return new Response("",{status:d.status});
  const H={"Content-Type":m,"Accept-Ranges":"bytes"},g=/bytes=(\d+)-(\d*)/.exec(rg||"");
  if(d.status===206&&n&&g){const a=+g[1],b=g[2]?Math.min(+g[2],n-1):n-1;H["Content-Range"]="bytes "+a+"-"+b+"/"+n;H["Content-Length"]=b-a+1;return new Response(d.body,{status:206,headers:H});}
  if(n)H["Content-Length"]=n;
  return new Response(d.body,{status:200,headers:H});
}
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin)return;
  if(u.pathname.includes("/_v/")){e.respondWith(relay(r,u));return;}
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));}return res;}).catch(()=>caches.match(r).then(m=>m||caches.match("./index.html"))));});
