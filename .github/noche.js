// Repaso de cada noche. Abre la página en local, baja las direcciones que la propia página pide,
// guarda lo nuevo en coordenadas.json y manda a los móviles los avisos que la página devuelve.
// Todo lo demás (qué se mira, cómo se calcula y qué se dice) está dentro de la página, que va cifrada.
// n.dat: la clave de la página, cifrada para la clave privada guardada en GitHub (ECDH P-256 + HKDF + AES-GCM).
const fs=require("fs"), http=require("http"), path=require("path"), crypto=require("crypto"), {execFileSync}=require("child_process");
const wp=require("web-push"), pp=require("puppeteer-core");
const DIR="coordenadas", DATOS=DIR+"/coordenadas.json", RAMA=process.env.GITHUB_REF_NAME||"main", PRUEBA=process.env.PRUEBA==="1";
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const git=(...a)=>execFileSync("git",a,{encoding:"utf8"}).trim();
const TIPOS={".html":"text/html;charset=utf-8",".js":"text/javascript",".json":"application/json",".dat":"application/json",".png":"image/png",".webmanifest":"application/manifest+json"};

function clave(){
  const n=JSON.parse(fs.readFileSync(DIR+"/n.dat","utf8")), e=crypto.createECDH("prime256v1");
  e.setPrivateKey(Buffer.from(process.env.VPRIV.trim(),"base64url"));
  const k=Buffer.from(crypto.hkdfSync("sha256",e.computeSecret(Buffer.from(n.e,"base64")),Buffer.alloc(0),"n.dat",32)), c=Buffer.from(n.d,"base64");
  const d=crypto.createDecipheriv("aes-256-gcm",k,Buffer.from(n.i,"base64")); d.setAuthTag(c.subarray(-16));
  return Buffer.concat([d.update(c.subarray(0,-16)),d.final()]).toString("utf8").trimEnd();
}
async function repasa(){
  const srv=http.createServer((q,r)=>{ let f=path.join(process.cwd(),decodeURIComponent(new URL(q.url,"http://x").pathname)); if(f.endsWith(path.sep)) f+="index.html";
    fs.readFile(f,(e,b)=>{ if(e||!f.startsWith(process.cwd())){ r.writeHead(404); r.end(); return; } r.writeHead(200,{"content-type":TIPOS[path.extname(f)]||"application/octet-stream"}); r.end(b); }); });
  await new Promise(r=>srv.listen(8123,"127.0.0.1",r));
  const nav=await pp.launch({executablePath:process.env.CHROME||"/usr/bin/google-chrome",args:["--no-sandbox","--lang=es-ES"]});
  try{
    const pg=await nav.newPage(); await pg.emulateTimezone("Europe/Madrid");
    await pg.evaluateOnNewDocument((k,a)=>{ try{ localStorage.setItem("cgp-k",k); }catch(e){}
      if(a){ const D=Date, dif=new D(a).getTime()-D.now(); window.Date=class extends D{ constructor(...x){ x.length?super(...x):super(D.now()+dif); } static now(){ return D.now()+dif; } }; } },clave(),process.env.AHORA||"");
    await pg.goto(`http://localhost:8123/${DIR}/`,{waitUntil:"domcontentloaded"});
    await pg.waitForFunction("window.NOCHE&&NOCHE.lista",{timeout:60000,polling:250});
    for(const {id,u} of await pg.evaluate("NOCHE.pide()")){
      let t="", c=0;
      try{ const r=await fetch(u,{headers:{"user-agent":"coordenadas/1.0 (uso personal)"},signal:AbortSignal.timeout(30000)}); c=r.status; if(r.ok) t=await r.text(); }catch(e){ c=e.name; }
      console.log(id,c,await pg.evaluate((i,h)=>NOCHE.lee(i,h),id,t)); await espera(1500);
    }
    return await pg.evaluate("NOCHE.cierra()");
  } finally { await nav.close(); srv.close(); }
}
function sube(datos){
  fs.writeFileSync(DATOS,JSON.stringify(datos));
  git("config","user.name","departamentdedibuix-oss"); git("config","user.email","departamentdedibuix-oss@users.noreply.github.com");
  git("add",DATOS); if(!git("status","--porcelain","--",DATOS)) return false;
  git("commit","-q","-m","Coordenadas: datos");
  for(let i=0;i<4;i++){ try{ git("push","-q","origin","HEAD:"+RAMA); return true; }catch(e){ git("pull","-q","--rebase","origin",RAMA); } }
  throw new Error("no se ha podido subir");
}
// la página publicada tarda un poco en tener lo nuevo: se espera para que, al tocar el aviso, ya esté
async function publicada(t){
  const [quien,repo]=process.env.GITHUB_REPOSITORY.split("/"), u=`https://${repo}/${DATOS}`;
  for(let i=0;i<24;i++){ try{ const j=await (await fetch(u+"?v="+Date.now(),{cache:"no-store"})).json(); if(j.t===t&&JSON.stringify(j.av)===JSON.stringify(AV)) return true; }catch(e){}
    if(i===12) try{ // normalmente se publica sola; solo se pide si en 2 minutos no ha salido
      const r=await fetch(`https://api.github.com/repos/${quien}/${repo}/pages/builds`,{method:"POST",headers:{authorization:"Bearer "+process.env.GH,accept:"application/vnd.github+json"}}); console.log("pedida la publicación",r.status); }catch(e){}
    await espera(10000); }
  return false;
}
let AV=null;
async function avisa(a){
  wp.setVapidDetails("mailto:noreply@example.com",process.env.VPUB,process.env.VPRIV.trim());
  const subs=JSON.parse(fs.readFileSync(DIR+"/d.json","utf8")); let ok=0;
  for(const s of subs){ try{ await wp.sendNotification(s,JSON.stringify({t:a.t,b:a.b,tag:a.tag,url:"./#cobrar"}),{TTL:86400,urgency:"high"}); ok++; }catch(e){ console.log("fallo",e.statusCode||e.name,"…"+s.endpoint.slice(-12)); } }
  console.log("enviados",ok,"de",subs.length);
}
(async()=>{
  const {datos,avisos,reg}=await repasa(); reg.forEach(x=>console.log("-",x));
  console.log("cambios:",datos?"sí":"no","| avisos:",avisos.length);
  if(PRUEBA){ if(process.env.SALIDA) fs.writeFileSync(process.env.SALIDA,JSON.stringify({datos,avisos,reg})); return; }
  if(datos){ AV=datos.av; if(sube(datos)&&RAMA==="main") console.log("publicada:",await publicada(datos.t)); }
  for(const a of avisos) await avisa(a);
})().catch(e=>{ console.log("AVERÍA:",String(e&&e.message||e).split("\n")[0].slice(0,200)); process.exitCode=process.env.PRUEBA==="1"?1:0; });
