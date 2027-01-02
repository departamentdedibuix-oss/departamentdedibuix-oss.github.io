/* Pont de Sant Bernat 3D · paseo, vista 3D, fotos e historia · Pau J. Carrascosa */
import * as T from 'three';
import {VERSION,AGUA,rasante} from './medidas.js';
import {U} from './materia.js';
import {mundo} from './mundo.js';
import {CAM,ejes,camaraFoto} from './fotos.js';
import {I,TECLAS,DNI,SITIOS,GUIA,FUENTE,FOTOS,HISTORIA,ROTULOS,PLANO} from './textos.js';
import {NARRA} from './guion.js';
import {$,el,ico,avisos,despierta,clic,abre,paso,ambiente,mudo,ambienteVol,SON} from './ui.js';
import {V,traeVoz,hayVoz,hay,dura,habla,calla,pausaVoz,ritmoVoz,volumen,desbloquea,donde,trae,limpio,frases,cual} from './voz.js';
import {Q,PISTAS,musica,musicaVol,pista,reintenta} from './musica.js';
import {OJO,RIO,ajusta,piso,toca,suave,mira,mundo3} from './camara.js';
/* ------------------------------------------------ estado y preferencias */
const LS='pontsb1',G=(()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return{}}})();
const tactil=matchMedia('(pointer:coarse)').matches,calma=matchMedia('(prefers-reduced-motion:reduce)').matches,nav=(navigator.language||'es').toLowerCase();
const S={modo:'',idi:G.idi??(nav.startsWith('ca')?1:nav.startsWith('es')||!nav.startsWith('en')?0:2),son:G.son??true,vv:G.vv??.9,va:G.v2?G.va??0:0,vi:G.vi??null,vm:G.vm??.6,mu:G.mu??0,cal:G.cal??(tactil||(navigator.deviceMemory||8)<8||(navigator.hardwareConcurrency||8)<=4?0:1),fov:G.fov||62,vel:G.vel||1,hora:14.5,nivel:'auto',cert:false,malla:false,antigua:false,rot:false,guia:null,foto:0,ev:8,doc:null,limpia:false};
const guarda=()=>{try{localStorage.setItem(LS,JSON.stringify({v2:1,idi:S.idi,son:S.son,cal:S.cal,fov:S.fov,vel:S.vel,vv:S.vv,va:S.va,vi:S.vi,vm:S.vm,mu:S.mu}))}catch(e){}};
const L=k=>I[k]?I[k][S.idi]:k,Tt=a=>a[S.idi];
SON.on=S.son;SON.va=S.va;V.vol=S.vv;Q.vol=S.vm;Q.n=Math.max(0,S.mu);
/* la voz va en el idioma de la página si es castellano o valenciano; en inglés, en castellano con subtítulos */
const dosVoces=()=>['es','va'].every(i=>V.man[i]&&Object.keys(V.man[i]).length),vozIdi=()=>{V.idi=dosVoces()?S.vi??(S.idi==1?1:0):0};vozIdi();
addEventListener('click',()=>{despierta();desbloquea();reintenta()},true);
/* ------------------------------------------------ lienzo */
const lienzo=$('c');let r;try{r=new T.WebGLRenderer({canvas:lienzo,antialias:true,powerPreference:'high-performance'})}catch(e){$('pb').textContent=L('sin3d');throw e}
lienzo.addEventListener('webglcontextlost',e=>{e.preventDefault();const p=$('pista');p.textContent=L('perdido');p.hidden=false;p.style.opacity=1});
document.addEventListener('visibilitychange',()=>{if(document.hidden){Q.el&&Q.el.pause();if(V.toca){V.oculta=1;pausaVoz(true)}SON.ctx&&SON.ctx.suspend()}else{SON.ctx&&SON.ctx.resume();reintenta();if(V.oculta){V.oculta=0;pausaVoz(false)}}});
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.97;r.info.autoReset=false;
const cam=new T.PerspectiveCamera(S.fov,1,.12,3000),camF=new T.Camera();cam.layers.enable(1);camF.layers.enable(1);let R=null,W=0,H=0,pr=1;
const maxpr=()=>Math.min(devicePixelRatio||1,S.cal?1.75:1.35);
/* ------------------------------------------------ cámara */
const C={x:-27,y:.9,z:'calle',ya:-1.57,pi:0,va:0,vp:0,alt:0,meta:null,anda:0,paso:0,
  np:mundo3(-60,-90,60),na:0,nb:0,nf:42, // vista 3D: sitio, giro, inclinación y campo visual
  vuelo:null,desp:[0,0],despV:[0,0]};
const q1=new T.Quaternion(),q2=new T.Quaternion(),v1=new T.Vector3(),v2=new T.Vector3(),eu=new T.Euler(0,0,0,'YXZ');
const giro=(q,ya,pi)=>q.setFromEuler(eu.set(pi,ya,0));
const deGiro=q=>{eu.setFromQuaternion(q,'YXZ');return[eu.y,eu.x]};
function destino(){ // dónde debería estar la cámara según el modo
  if(S.modo=='paseo'&&S.guia&&S.guia.cam){const c=S.guia.cam;/* en vertical se abre el objetivo para que quepa lo mismo a lo ancho */return{p:mundo3(c.x,c.y,c.z),q:giro(new T.Quaternion(),c.ya,c.pi),f:W<H?Math.min(82,c.f*1.55):c.f}}
  if(S.modo=='paseo'){const p=mundo3(C.x,C.y,C.alt+OJO);return{p,q:giro(new T.Quaternion(),C.ya,C.pi),f:S.fov}}
  if(S.modo=='historia'&&C.hist)return C.hist;
  return{p:C.np.clone(),q:giro(new T.Quaternion(),C.na,C.nb),f:C.nf}}
function volar(seg,fin){const d=destino(),l=cam.position.distanceTo(d.p);if(calma||seg===0){cam.position.copy(d.p);cam.quaternion.copy(d.q);cam.fov=d.f;C.vuelo=null;fin&&fin();return}
  C.vuelo={t:0,s:seg||Math.min(3.2,1.1+l*.018),p:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov,arco:l>14?Math.min(16,l*.2)*(Math.min(cam.position.y,d.p.y)<9?1:.25):0,fin}}
function irA(s,fin){C.z=s.z||'calle';[C.x,C.y]=ajusta(C.z,...s.p);C.alt=piso(C.z,C.x,C.y);C.meta=null;const o=mundo3(C.x,C.y,C.alt+OJO);[C.ya,C.pi]=deGiro(mira(o,mundo3(...s.m),q1));C.va=C.vp=0;volar(0||undefined,fin)}
/* ------------------------------------------------ paseo guiado */
const gT=GUIA[GUIA.length-1][0];
const guiaEn=t=>{let i=0;while(i<GUIA.length-2&&t>=GUIA[i+1][0])i++;return{i,t}};
/* cada canal (sitio, giro, inclinación y campo) pasa por sus puntos con una curva sin rebotes: ni tirones ni miradas al cielo */
const RUTA=(()=>{const K=[];let ya=0;PLANO.forEach((k,n)=>{const dx=k[4]-k[1],dy=k[5]-k[2],dz=k[6]-k[3];let a=Math.atan2(-dx,dy);if(n)while(a-ya>Math.PI)a-=2*Math.PI;if(n)while(a-ya<-Math.PI)a+=2*Math.PI;ya=a;K.push([k[0],k[1],k[2],k[3],a,Math.atan2(dz,Math.hypot(dx,dy)),k[7]])});
  const N=K.length,T=K.map(()=>[]);for(let c=1;c<7;c++){const h=[],s=[];for(let i=0;i<N-1;i++){h.push(K[i+1][0]-K[i][0]);s.push((K[i+1][c]-K[i][c])/h[i])}T[0][c]=T[N-1][c]=0;for(let i=1;i<N-1;i++)T[i][c]=s[i-1]*s[i]<=0?0:3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/s[i-1]+(h[i]+2*h[i-1])/s[i])}return{K,T}})();
function planoG(t){const{K,T}=RUTA;let i=0;while(i<K.length-2&&t>=K[i+1][0])i++;const a=K[i],b=K[i+1],h=b[0]-a[0],u=Math.min(1,Math.max(0,(t-a[0])/h)),u2=u*u,u3=u2*u,f=c=>(2*u3-3*u2+1)*a[c]+(u3-2*u2+u)*h*T[i][c]+(3*u2-2*u3)*b[c]+(u3-u2)*h*T[i+1][c];return{x:f(1),y:f(2),z:f(3),ya:f(4),pi:f(5),f:f(6)}}
function guia(on,t){if(on){S.guia={t:t??S.guia?.t??0,on:true,v:S.guia?.v||1,i:-1};C.z='calle';pon('paseo',1);aplicaGuia(S.guia.t);volar()}else if(S.guia){calla();S.guia=null;C.z='calle';[C.x,C.y]=ajusta('calle',C.x,C.y);C.alt=piso('calle',C.x,C.y);C.pi=Math.max(-.5,Math.min(.3,C.pi));if(S.modo=='paseo')volar()}pinta()}
/* cada tramo dura lo que tarda ella en contarlo (o lo suyo, si es más largo) */
const PAUSA=.9,tramo=i=>GUIA[i+1][0]-GUIA[i][0],ritmo=i=>hay('g'+i)?tramo(i)/Math.max(tramo(i),dura('g'+i)+PAUSA):1;
function vozGuia(){const g=S.guia,i=guiaEn(g.t).i,d=(g.t-GUIA[i][0])/ritmo(i);if(d<dura('g'+i)-.3)habla('g'+i,{vel:g.v,desde:d});else calla()}
function aplicaGuia(t){const p=S.guia.cam=planoG(t);C.x=p.x;C.y=p.y;C.ya=p.ya;C.pi=p.pi}
/* ------------------------------------------------ vistas de la historia */
const VIS={alto:[[-40,-66,30],[-2,0,-3]],sur:[[-5,-62,-3.2],[-.5,0,-1.6]],pretil:[[-14.5,-.9,2.0],[-5,-3.6,.3]],casalicis:[[-9.2,.15,2.0],[.4,0,2.9]],vila:[[-9.5,.5,1.95],[-34,-.2,2.3]],balcon:null,planta:[[0,-3,128],[0,1,0]],relleno:[[-34,-50,24],[0,2,-2]]},VISV={casalicis:[[-8.2,-2.3,2.0],[.1,3.9,3.0]],alto:[[-26,-78,40],[0,0,-3]],vila:[[-8,.8,1.95],[-34,.2,2.6]],pretil:[[-13,-1.1,2.1],[-7,-3.5,.2]],relleno:[[-26,-66,40],[0,2,-2]]};
function vistaHist(v){let p,b,q=new T.Quaternion(),f=50;if(v=='balcon'){const e=ejes('p5');p=mundo3(...e.p);b=mundo3(e.p[0]+e.f[0]*10,e.p[1]+e.f[1]*10,e.p[2]+e.f[2]*10);f=46}else{const[a,c]=W<H&&VISV[v]||VIS[v]||VIS.alto;p=mundo3(...a);b=mundo3(...c)}mira(p,b,q);return{p,q,f,b,p0:p.clone(),l:p.distanceTo(b),d:b.clone().sub(p).normalize(),r:new T.Vector3(1,0,0).applyQuaternion(q)}}
/* ------------------------------------------------ documental: las catorce fechas seguidas, con la cámara en movimiento lento */
const LAM={5:[2,2],8:[2,2],11:[0,1]}; // en qué frases se enseña la lámina antigua
const vozHist=()=>{habla('h'+S.ev,{fin:botVoz});trae('h'+(S.ev+1));botVoz()};
function botVoz(){const b=$('oye');if(!b)return;const on=V.k=='h'+S.ev&&V.toca;b.innerHTML=ico(on?'pausa':'play');b.dataset.t=L(on?'callate':'oye');b.setAttribute('aria-label',b.dataset.t)}
function docu(on,i=0){if(on){S.doc={t:0,L:9,on:true,n:-1};if(S.modo!='historia'){S.ev=i;pon('historia',1)}evento(i)}else if(S.doc){S.doc=null;calla();C.hist=vistaHist(HISTORIA[S.ev].v);volar(.9);pinta()}}
const durDoc=()=>{const k='h'+S.ev;return Math.max(7,hay(k)?dura(k)+1.9:limpio(NARRA.h[S.ev][S.idi]).length*.062+2.5)};
function pasoDoc(d){const n=S.ev+d;if(n>=0&&n<HISTORIA.length)evento(n)}
function docPausa(){const o=S.doc;if(!o)return;if(o.fin){o.fin=0;o.on=true;evento(0);return}o.on=!o.on;if(V.k)pausaVoz(!o.on);gesto(o.on);pintaDoc()}
function deriva(u){const h=C.hist;if(!h||!h.p0)return;const k=Math.min(3,h.l*.06),b=Math.min(4,h.l*.07);v1.copy(h.p0).addScaledVector(h.r,(u-.5)*k).addScaledVector(h.d,u*b);h.p.copy(v1);mira(h.p,h.b,h.q)}
function cuadroDoc(dt){const o=S.doc;if(o.on){o.t+=dt;if(o.t>=o.L&&!V.toca){if(S.ev<HISTORIA.length-1){evento(S.ev+1);return}o.on=false;o.fin=1;pintaDoc()}}
  const u=Math.min(1,o.t/o.L);deriva(u);const k='h'+S.ev,t=NARRA.h[S.ev][S.idi],n=cual(t,k,V.k==k?donde():hay(k)?1e9*(o.t>1):o.t,o.L-2);if(n!==o.n){o.n=n;$('ds').textContent=frases(t)[n];const l=LAM[S.ev];$('lam').classList.toggle('v',!!l&&n>=l[0]&&n<=l[1])}
  const b=$('dl').children[S.ev];if(b)b.firstChild.firstChild.style.width=u*100+'%'}
function pintaDoc(){const o=S.doc,h=HISTORIA[S.ev];$('doc').hidden=!o;$('doc').classList.toggle('sin',!!o&&callado('h'+S.ev));$('lam').hidden=!o||!h.img;if(!o)return;$('da').textContent=h.a;if(o.fin)$('ds').textContent=L('autoria');$('dt').textContent=Tt(h.t);$('dp').innerHTML=ico(o.fin?'inicio':o.on?'pausa':'play');[...$('dl').children].forEach((b,i)=>{if(i!=S.ev)b.firstChild.firstChild.style.width=i<S.ev?'100%':'0';b.setAttribute('aria-current',i==S.ev)});
  if(h.img){const f=$('lam'),m=f.querySelector('img'),r=`img/${h.img}.webp`;if(m.getAttribute('src')!=r){m.src=r;m.alt=Tt(h.t)}f.lastElementChild.textContent=h.ic}}
/* ------------------------------------------------ estados de la escena */
const NIV={lleno:-7.5,normal:AGUA,seco:-8.15},DEFOTO={p1:'seco',p2:'normal',p3:'normal',p4:'lleno'};
const E={relleno:0,cert:0};
function estado(){const h=S.modo=='historia'?HISTORIA[S.ev].e||{}:{},f=S.modo=='fotos'?FOTOS[S.foto].k:'';
  for(const m of R.cas.santos)m.visible=h.santos!==false;
  E.meta=h.relleno!==undefined?(C.rell??h.relleno):0;
  const n=S.nivel!='auto'?S.nivel:DEFOTO[f]||'lleno';E.niv=RIO.z=NIV[n];
  R.veg.ribera.visible=f!='p1';R.veg.juncos.visible=!/p1|p3|p4/.test(f);R.veg.tapiz.visible=/p1|p3|p4/.test(f);aplicaRelleno();r.shadowMap.needsUpdate=true}
function aplicaRelleno(){const f=E.relleno,A=R.avenida,hoy=f>.985;A.grupo.visible=f>.002;A.tierra.position.y=hoy?-.42:-(1-f)*8.6;A.hoy.visible=hoy;const p=R.puente;p.gA.visible=p.gP.visible=p.gH.visible=!hoy;R.tablero.visible=!hoy;R.agua.visible=f<.9;R.contacto.visible=!hoy&&!S.malla;
  if(S.modo!='fotos')R.veg.ribera.visible=R.veg.juncos.visible=!hoy;R.veg.matas.visible=!hoy;R.rocas.grupo.visible=!hoy}
/* ------------------------------------------------ modos */
function pon(m,callado){if(S.modo==m)return;calla();const de=S.modo;S.modo=m;if(m!='historia')S.doc=null;if(m!='paseo')$('pista').hidden=true;if(m!='paseo'&&S.guia)S.guia=null;if(m!='historia')C.rell=undefined;if(de=='fotos')saleFoto();
  if(m!='paseo')suelta();S.gen=false;C.tg=0;if(m=='orbita'&&!C.aqui)puenteCerca()
  if(m=='historia'){C.hist=vistaHist(HISTORIA[S.ev].v);vozHist()}if(m=='fotos'){if(C.dir)entraFoto();else general(1);C.dir=0}else if(!callado&&!C.aqui)volar();C.aqui=false;
  estado();lienzo.style.cursor='default';pinta()}
/* encuadre que abarca el puente y las siete cámaras, sea cual sea la pantalla */
const encaja=(P,f,a,e,mar=[36,120,36,0])=>{const v=W<H,c=new T.PerspectiveCamera(f,W/H,1,900),ob=new T.Vector3();let d=130;if(v)c.fov=Math.min(88,2*Math.atan(Math.tan(f*Math.PI/360)*Math.min(1.5,Math.sqrt(H/W)))*180/Math.PI);c.updateProjectionMatrix();for(const p of P)ob.addScaledVector(p,1/P.length);
  const x0=mar[0],x1=W-mar[2],y0=mar[1],y1=H-mar[3]-Math.max(alto('pie'),movil()?150:96)-10;for(let k=0;k<16;k++){c.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(d).add(ob);mira(c.position,ob,c.quaternion);c.updateMatrixWorld();let l=1e9,r=-1e9,t=1e9,b=-1e9;for(const p of P){v1.copy(p).project(c);const x=(v1.x*.5+.5)*W,y=(-v1.y*.5+.5)*H;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
    const s=Math.max((r-l)/(x1-x0),(b-t)/(y1-y0)),g=d*2*Math.tan(c.fov*Math.PI/360)/H,dx=(l+r-x0-x1)/2*g,dy=(t+b-y0-y1)/2*g/Math.max(.35,Math.sin(e)),cs=Math.cos(a),sn=Math.sin(a);ob.x+=dx*cs+dy*sn;ob.z+=-dx*sn+dy*cs;d=Math.max(20,Math.min(260,d*(1+(s-1)*.8)))}
  C.np.copy(c.position);[C.na,C.nb]=deGiro(c.quaternion);C.nf=f};
const aerea=()=>encaja([...FOTOS.map(f=>mundo3(...ejes(f.k).p)),mundo3(-30,-4,2),mundo3(20,4,8)],42,W<H?-.12:-.40,W<H?.86:.60),
  puenteCerca=()=>encaja([mundo3(-30,-4,-7),mundo3(19,-4,-7),mundo3(-30,4,1),mundo3(19,4,1),mundo3(0,-5,8),mundo3(0,5,8)],42,.10,.36);
/* pasar a la vista 3D sin moverse del sitio */
function vistaAqui(){if(S.modo=='orbita')return;const p=cam.position.clone(),q=deGiro(cam.quaternion),f=W<H?S.fov:cam.fov;C.vuelo=null;C.aqui=true;C.np.copy(p);[C.na,C.nb]=q;C.nf=f;pon('orbita')}
const cambia=(k,v)=>{S[k]=v??!S[k];if(k=='malla')modoMalla();pinta()};
function inicio(){S.guia=null;S.hora!=14.5&&(S.hora=14.5,R.hora(14.5));if(S.modo=='orbita')puenteCerca();if(S.modo=='fotos'){if(S.gen){aerea();volar();return}C.cor=.5;colocaFoto();return}if(S.modo=='historia'){C.hist=vistaHist(HISTORIA[S.ev].v);volar();return}if(S.modo=='paseo')irA(SITIOS[0]);else volar();pinta()}
/* ------------------------------------------------ fotos: la cámara, exactamente donde estuvo el fotógrafo */
const img=$('foto'),cort=$('cort');C.cor=1;
function marco(){const q=CAM[FOTOS[S.foto].k],arr=movil()?60:64,ab=alto('pie')+(movil()?0:0)+8,w=W-(movil()?0:24),h=Math.max(120,H-arr-ab),s=Math.min(w/q.W,h/q.H);return{w:q.W*s,h:q.H*s,x:(W-q.W*s)/2,y:arr+(h-q.H*s)/2}}
const alto=i=>$(i).getBoundingClientRect().height,movil=()=>W<=760;
function colocaFoto(){if(S.modo!='fotos'||S.gen)return;const m=C.mar=marco(),k=FOTOS[S.foto].k;camaraFoto(k,W,H,m.x,m.y,m.w,m.h,camF);camF.layers.enable(1);Object.assign(img.style,{width:m.w+'px',height:m.h+'px',transform:`translate(${m.x}px,${m.y}px)`});const c=C.cor;
  img.style.clipPath=`inset(0 ${(1-c)*100}% 0 0)`;cort.hidden=!C.llega;cort.style.left=m.x+m.w*c+'px';cort.style.top=m.y+'px';cort.style.height=m.h+'px';cort.setAttribute('aria-valuenow',Math.round(c*100))}
function entraFoto(){const f=FOTOS[S.foto];C.llega=false;C.cor=1;img.hidden=true;cort.hidden=true;pinta();requestAnimationFrame(()=>{colocaFoto();
  /* se vuela hasta el punto de vista con una cámara normal y al llegar se encaja la foto */
  const e=ejes(f.k),p=mundo3(...e.p),q=new T.Quaternion().setFromRotationMatrix(camF.matrixWorld),fv=2*Math.atan(1/camF.projectionMatrix.elements[5])*180/Math.PI;
  const llega=()=>{if(S.modo!='fotos')return;C.llega=true;img.src=`img/${f.k}.webp`;img.alt=Tt(f.t);img.hidden=false;colocaFoto();C.cor=1;C.anim={t:0,de:1,a:.5,s:calma?0:1.5,esp:calma?0:.9};abre();habla('f'+S.foto)};
  C.fijo={p,q,f:fv};const l=cam.position.distanceTo(p);if(calma){cam.position.copy(p);cam.quaternion.copy(q);llega();return}C.vuelo={t:0,s:Math.min(3,1+l*.018),p:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov,arco:l>14?Math.min(16,l*.2):0,fin:llega}})}
function saleFoto(){calla();img.hidden=true;cort.hidden=true;C.llega=false;C.anim=null;C.fijo=null}
/* plano general con los siete puntos de vista; al entrar se queda unos segundos y baja solo a la primera */
function general(auto){saleFoto();S.gen=true;C.tg=0;aerea();volar(undefined,()=>{if(auto&&S.gen)C.tg=4});pinta()}
function foto(i){S.foto=i;S.gen=false;C.tg=0;if(S.modo!='fotos'){C.dir=1;pon('fotos')}else{saleFoto();entraFoto();estado();pinta()}}
{let on=0;const mv=e=>{if(!on)return;const m=C.mar;C.anim=null;C.cor=Math.max(0,Math.min(1,(e.clientX-m.x)/m.w));colocaFoto()};
  cort.addEventListener('pointerdown',e=>{on=1;cort.setPointerCapture(e.pointerId);e.preventDefault()});cort.addEventListener('pointermove',mv);cort.addEventListener('pointerup',()=>on=0);cort.addEventListener('pointercancel',()=>on=0);
  cort.addEventListener('keydown',e=>{const d=e.key=='ArrowLeft'?-.04:e.key=='ArrowRight'?.04:0;if(d){e.stopPropagation();e.preventDefault();C.anim=null;C.cor=Math.max(0,Math.min(1,C.cor+d));colocaFoto()}})}
/* en la vista aérea, cada foto de pie en su sitio, con su cono de visión */
let conos;
function creaConos(){conos=new T.Group();const tl=new T.TextureLoader();FOTOS.forEach((f,i)=>{const q=CAM[f.k],e=ejes(f.k),D=[,15,16,12,15,5,5,4.4][+f.k[1]],p=mundo3(...e.p),B=(u,v)=>{const a=(u-q.pp[0])/e.foco,b=(q.pp[1]-v)/e.foco;return mundo3(...e.p.map((c,j)=>c+(e.f[j]+e.r[j]*a+e.u[j]*b)*D))},c=[B(0,q.H),B(q.W,q.H),B(q.W,0),B(0,0)],g=new T.Group();
    const pos=[];for(const x of c)pos.push(...p.toArray(),...x.toArray());for(let k=0;k<4;k++)pos.push(...c[k].toArray(),...c[(k+1)%4].toArray());const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(pos,3));const li=new T.LineSegments(lg,new T.LineBasicMaterial({color:'#ff9330',toneMapped:false,fog:false}));
    const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute([...p.toArray(),...c.flatMap(x=>x.toArray())],3));fg.setIndex([0,1,2,0,2,3,0,3,4,0,4,1]);const fa=new T.Mesh(fg,new T.MeshBasicMaterial({color:'#ff9330',transparent:true,opacity:.13,side:T.DoubleSide,depthWrite:false,toneMapped:false,fog:false}));
    const t=tl.load(`img/${f.k}.webp`);t.colorSpace=T.SRGBColorSpace;const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(c.flatMap(x=>x.toArray()),3));pg.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));pg.setIndex([0,1,2,0,2,3]);const pl=new T.Mesh(pg,new T.MeshBasicMaterial({map:t,side:T.DoubleSide,toneMapped:false,fog:false}));pl.userData.i=i;
    /* cámara de fuelle esquemática */
    const cu=new T.Mesh(new T.BoxGeometry(.9,.9,1.1),new T.MeshBasicMaterial({color:'#ff9330',toneMapped:false,fog:false}));cu.position.copy(p);cu.quaternion.copy(mira(p,mundo3(...e.p.map((x,j)=>x+e.f[j])),new T.Quaternion()));
    g.add(li,fa,pl,cu);g.userData={p,li,fa,cu,pl};conos.add(g)});conos.visible=false;conos.traverse(o=>{o.layers.set(1)});R.esc.add(conos)}
function resalta(i){if(!conos)return;conos.children.forEach((g,k)=>{const s=k===i;g.userData.fa.material.opacity=s?.34:.13;g.userData.cu.scale.setScalar(s?1.5:1)});C.sel=i}
/* ------------------------------------------------ triángulos a la vista */
const plano=new T.MeshBasicMaterial({color:'#3a3a3b',side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}),alam=new T.MeshBasicMaterial({color:'#ff9330',wireframe:true,transparent:true,opacity:.75});
function modoMalla(){const on=S.malla;R.cielo.visible=!on;R.agua.visible=!on&&E.relleno<.9;R.contacto.visible=!on;R.esc.background=on?new T.Color('#262627'):null}
/* ------------------------------------------------ rótulos, lápidas y números de las fotos */
const pins=$('pins'),pin=[];
function creaPins(){pins.textContent='';pin.length=0;const mas=(e,p,ve)=>{pins.append(e);pin.push({e,p,ve})};
  for(const[x,y,z,t]of ROTULOS)mas(el('div',{class:'p'},Tt(t)),mundo3(x,y,z),d=>S.rot&&(S.modo=='orbita'||S.modo=='historia'||S.modo=='paseo'&&d>2&&d<75));
  for(const[s,k]of[[1,'lapB'],[-1,'lapM']])mas(el('button',{class:'lap','data-l':k,on:{click:()=>{clic();lapida(k)}}},L(tactil?'toca':'tocaE')),mundo3(0,s*3.1,.72),d=>S.modo=='paseo'&&!S.guia&&d<4.7&&s*C.y>-1.2);
  FOTOS.forEach((f,i)=>{const e=el('button',{class:'num','data-t':Tt(f.t)+' · '+Tt(f.f),on:{click:()=>{clic();foto(i)},pointerenter:()=>resalta(i),pointerleave:()=>resalta(-1)}},i+1);const p=mundo3(...ejes(f.k).p);p.y+=1.6;mas(e,p,()=>S.gen)});mas(el('div',{class:'p'},L('torre')),mundo3(-29.3,0,5.4),()=>!!S.guia&&guiaEn(S.guia.t).i==1)}
function colocaPins(c){const puestos=[];for(const q of pin)q.d=q.p.distanceTo(cam.position);const orden=[...pin].sort((a,b)=>(a.e.className=='p')-(b.e.className=='p')||a.d-b.d);for(const q of orden){const d=v1.copy(q.p).distanceTo(cam.position);let v=q.ve(d);if(v){v1.project(c);v=v1.z<1&&Math.abs(v1.x)<1.1&&Math.abs(v1.y)<1.1}if(v){let x=(v1.x*.5+.5)*W,y=(-v1.y*.5+.5)*H;if(q.v!==true){q.e.hidden=false;if(!q.w){q.w=q.e.offsetWidth/2+3;q.h=q.e.offsetHeight+16}}if(q.e.className=='lap'&&!$('mando').hidden){const m=$('mando').getBoundingClientRect();if(x-q.w<m.right+6&&y>m.top-6&&y-q.h<m.bottom)y=m.top-8}const nu=q.e.className=='num';let X=x;/* dos números en el mismo sitio se ponen uno al lado del otro */if(nu)for(let k=0;k<6;k++){const b=puestos.find(b=>b[4]&&X-q.w<b[2]&&X+q.w>b[0]&&y-q.h+14<b[3]&&y-14>b[1]);if(!b)break;X=b[2]+q.w+1}const a=[X-q.w,y-q.h,X+q.w,y,nu];if(q.e.className=='p'&&puestos.some(b=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]))v=false;else{puestos.push(a);q.e.style.transform=`translate(${X.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`}}if(v!==q.v||q.e.hidden==v){q.e.hidden=!v;q.v=v}}}
function lapida(k){const c=$('carta');c.className='';c.innerHTML='';const d=el('div');d.append(el('img',{src:`tx/${k}.webp`,alt:L(k)}),el('h2',{},L(k)),el('p',{},L('lapT')));const b=el('button',{on:{click:()=>{clic();cierraCarta()}}},L('cerrar'));d.append(b);c.append(d);c.hidden=false;b.focus();habla('lap')}
function grande(src,alt){const c=$('carta');c.className='g';c.innerHTML='';const d=el('div');d.append(el('img',{src,alt}));c.append(d);c.hidden=false}
function cierraCarta(){$('carta').hidden=true;if(V.k=='lap')calla()}
$('carta').addEventListener('click',e=>{if(e.target.id=='carta'||$('carta').className=='g')cierraCarta()});
/* ------------------------------------------------ interfaz */
const MOD=[['paseo','1'],['guiado','2'],['orbita','3'],['fotos','4'],['historia','5']],UTI=['antigua','rotulos','idioma','config','ayuda','inicio'],SALE=['son','idi','cfg','tec','menu'];
const EST={certeza:()=>S.cert,malla:()=>S.malla,antigua:()=>S.antigua,rotulos:()=>S.rot};
const HAZ={certeza:()=>cambia('cert'),malla:()=>cambia('malla'),antigua:()=>cambia('antigua'),rotulos:()=>cambia('rot'),sonido:()=>saca('son'),mudo:()=>{S.son=!S.son;mudo(!S.son);guarda();if(!S.son)calla();else if(S.guia&&S.guia.on)vozGuia();pintaSon();pinta()},idioma:()=>saca('idi'),config:()=>saca('cfg'),ayuda:()=>saca('tec'),inicio,pantalla:()=>amplia()};
/* ampliar: pantalla completa de verdad; si el visor no la deja, se esconden las barras y la imagen ocupa todo el hueco */
const llena=()=>document.fullscreenElement||document.webkitFullscreenElement;
async function amplia(){const d=document,e=d.documentElement;if(llena()){(d.exitFullscreen||d.webkitExitFullscreen).call(d);return}if(S.limpia){limpia(false);return}
  const f=e.requestFullscreen||e.webkitRequestFullscreen;if(f&&(d.fullscreenEnabled||d.webkitFullscreenEnabled))try{await Promise.race([f.call(e,{navigationUI:'hide'}),new Promise((_,k)=>setTimeout(k,900))]);if(llena())return}catch(x){if(llena())return}
  limpia(true)}
function limpia(on){S.limpia=on;cierra();document.body.classList.toggle('limpia',on);$('vuelve').hidden=!on;pinta()}
for(const k of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(k,()=>{if(llena()&&S.limpia)limpia(false);pinta()});
$('vuelve').addEventListener('click',()=>{clic();limpia(false)});
function saca(i){const e=$(i),v=e.hidden;cierra();e.hidden=!v;if(v)abre();pintaFijos()}
function cierra(){for(const k of SALE)$(k).hidden=true;pintaFijos()}
function pintaFijos(){const[a,p]=$('fijos').children;if(!p)return;const g=!!llena()||S.limpia,k=g?'reduce':'pantalla';a.innerHTML=ico(S.son?'sonido':'mudo')+`<span>${L('sonido')}</span>`;a.setAttribute('aria-expanded',!$('son').hidden);p.innerHTML=ico(k)+`<span>${L(g?'red':'amp')}</span>`;p.dataset.t=L(k);p.setAttribute('aria-label',L(k));p.classList.toggle('ya',g)}
function pintaSon(){const s=$('son'),b=s.querySelector('.gr');s.classList.toggle('mu',!S.son);b.setAttribute('aria-pressed',!S.son);b.innerHTML=ico(S.son?'sonido':'mudo')+`<span>${L(S.son?'silencio':'consonido')}</span>`}
/* el nombre del autor lleva a su blog */
const AUTOR=()=>`<a class="autor" href="https://paucarrascosa.blogspot.com/" target="_blank" rel="noopener" data-t="${L('blog')}">Pau J. Carrascosa</a>`;
function montaUI(){document.documentElement.lang=['es','ca','en'][S.idi];$('h1').textContent=L('titulo');$('h1s').textContent=L('sub');$('ver').textContent=VERSION;$('h1a').innerHTML=AUTOR();
  $('modos').textContent='';for(const[m,t]of MOD)$('modos').append(el('button',{'data-m':m,'aria-pressed':S.modo==m,on:{click:()=>{clic();cierra();if(m=='guiado'){S.guia||guia(true,0);return}S.guia&&m=='paseo'&&guia(false);pon(m);m=='paseo'&&ataYa()}}},ico(m=='guiado'?'play':m)+(m=='guiado'?`<span class="tx la">${L(m)}</span><span class="tx co">${L('guiadoC')}</span>`:`<span class="tx">${L(m)}</span>`)));
  const bot=(k,tx)=>{const b=el('button',{class:tx?'':'ic','data-k':k,'data-t':tx?undefined:L(k),'aria-label':L(k),on:{click:e=>{clic();if(tx)$('menu').hidden=true;HAZ[k](e)}}},ico(k)+(tx?`<span>${L(k)}</span>`:''));return b};
  $('uts').textContent='';UTI.forEach(k=>$('uts').append(bot(k)));const mn=$('menu');mn.textContent='';UTI.forEach(k=>mn.append(bot(k,1)));
  $('fijos').textContent='';for(const k of['sonido','pantalla'])$('fijos').append(el('button',{'data-k':k,'data-t':L(k),'aria-label':L(k),on:{click:()=>{clic();HAZ[k]()}}}));$('vuelve').innerHTML=ico('reduce');$('vuelve').dataset.t=L('reduce');$('vuelve').setAttribute('aria-label',L('reduce'));$('bm').innerHTML=ico('mas');$('bm').dataset.t=L('mas');$('bm').setAttribute('aria-label',L('mas'));
  const id=$('idi');id.textContent='';['Castellano','Valencià','English'].forEach((t,i)=>id.append(el('button',{'aria-pressed':S.idi==i,on:{click:()=>{clic();S.idi=i;vozIdi();guarda();cierra();montaUI();pinta();otraVoz()}}},t)));
  /* audio: silenciar, volumen de la voz y del ambiente, idioma de la voz */
  {const a=$('son');a.textContent='';a.append(el('h2',{},L('sonido')),el('button',{class:'gr',on:{click:()=>{clic();HAZ.mudo()}}}));const vo=(t,v,f)=>{const o=el('output',{},Math.round(v*100)+' %'),l=el('label',{},t);l.append(o);a.append(l,el('input',{type:'range',min:0,max:1,step:.05,value:v,'aria-label':t,on:{input:e=>{const x=+e.target.value;o.textContent=Math.round(x*100)+' %';if(!S.son)HAZ.mudo();f(x);guarda()}}}))};
    if(hayVoz())vo(L('vozv'),S.vv,x=>{S.vv=x;volumen(x)});vo(L('ambv'),S.va,x=>{S.va=x;ambienteVol(x)});vo(L('mus'),S.vm,x=>{S.vm=x;if(S.mu<0){S.mu=Q.n;musica(true)}musicaVol(x)});
    {const d=el('div',{class:'pis'});PISTAS.forEach((p,i)=>d.append(el('button',{'data-p':i,on:{click:()=>{clic();if(!S.son)HAZ.mudo();S.mu=i;guarda();Q.on=true;pista(i)}}},`<b>${p.t}</b><span>${p.a}</span>`)));d.append(el('button',{'data-p':-1,on:{click:()=>{clic();S.mu=-1;guarda();musica(false)}}},`<b>${L('musoff')}</b>`));a.append(d);Q.pinta=()=>{if(Q.on)S.mu=Q.n;for(const b of d.children)b.setAttribute('aria-pressed',+b.dataset.p==S.mu)};Q.pinta()}
    if(hayVoz()){if(dosVoces()){a.append(el('label',{},L('vozi')));const d=el('div',{class:'dos'});['Castellano','Valencià'].forEach((t,i)=>d.append(el('button',{'aria-pressed':V.idi==i,on:{click:e=>{clic();S.vi=i;vozIdi();guarda();[...d.children].forEach(b=>b.setAttribute('aria-pressed',b==e.currentTarget));otraVoz()}}},t)));a.append(d)}}pintaSon()}
  /* configuración */
  const c=$('cfg');c.textContent='';c.append(el('h2',{},L('config')));const rg=(t,a,b,s,v,f,u)=>{const o=el('output',{},u(v)),l=el('label',{},t);l.append(o);const i=el('input',{type:'range',min:a,max:b,step:s,value:v,'aria-label':t,on:{input:e=>{o.textContent=u(+e.target.value);f(+e.target.value)}}});c.append(l,i)},op=(t,A,v,f)=>{c.append(el('label',{},t));const d=el('div',{class:'dos'});A.forEach(([k,n])=>d.append(el('button',{'aria-pressed':v()==k,on:{click:e=>{clic();f(k);[...d.children].forEach(b=>b.setAttribute('aria-pressed',b==e.currentTarget))}}},n)));c.append(d)};
  rg(L('hora'),8,19.5,.25,S.hora,v=>{S.hora=v;C.horaP=1},v=>`${v|0}:${String(Math.round(v%1*60)).padStart(2,'0')}`);rg(L('angulo'),45,85,1,S.fov,v=>{S.fov=v;guarda()},v=>v+'°');rg(L('vel'),.5,2.5,.1,S.vel,v=>{S.vel=v;guarda()},v=>'×'+v.toFixed(1));
  op(L('rio'),[['auto',L('auto')],['lleno',L('lleno')],['normal',L('normal')],['seco',L('seco')]],()=>S.nivel,k=>{S.nivel=k;estado()});op(L('malla'),[[true,L('si')],[false,L('no')]],()=>S.malla,k=>cambia('malla',k));op(L('calidad'),[[1,L('alta')],[0,L('media')]],()=>S.cal,k=>{S.cal=k;guarda();calidad()});c.append(el('p',{style:'margin:8px 0 0;font-size:14px;color:var(--t2)'},L('calnota')));
  const t=$('tec');t.textContent='';t.append(el('h2',{},L('ayuda')));const d=el('dl');for(const[k,x]of TECLAS){const q=k.length==3&&/ /.test(k[0])&&!/^[A-Z] /.test(k[0])||k.length==3&&TECLAS.find(z=>z[0]==k)[2]?[k[S.idi]]:k;d.append(el('dt',{},q.map(s=>`<kbd>${s}</kbd>`).join('')),el('dd',{},Tt(x)))}t.append(d,el('p',{class:'fir'},L('autoria')));
  /* leyendas sobre la imagen */
  $('leyc').innerHTML=[['#ff8a1f','c1'],['#3fa7d6','c2'],['#b9b9b9','c3']].map(([a,k])=>`<div><i style="background:${a}"></i><span>${L(k)}</span></div>`).join('');
  {const q=R?R.tri:{},n=(...k)=>k.reduce((a,b)=>a+(q[b]||0),0),f=[['t_puente',n('puente')],['t_cas',n('casalicis')],['t_casas',n('casas','fondo')],['t_suelo',n('calles','terreno','rocas','barcas')],['t_veg',n('vegetacion','hierbas')]],z=f.reduce((a,b)=>a+b[1],0),m=v=>Math.round(v).toLocaleString(['es-ES','ca-ES','en-GB'][S.idi],{useGrouping:'always'});$('leyt').innerHTML=f.concat([['t_total',z]]).map(([k,v])=>`<div><span>${L(k)}</span><b>${m(v)}</b></div>`).join('')}
  /* sitios, miniaturas y línea del tiempo */
  const s=$('sitios');s.textContent='';for(const z of SITIOS)s.append(el('button',{on:{click:()=>{clic();S.guia=null;C.sitio=SITIOS.indexOf(z);irA(z);pinta()}}},Tt(z.t)));
  /* teclas de la vista 3D a la vista */
  {const d=$('dni');d.textContent='';for(const[k,t,h]of DNI)d.append(el(h?'button':'span',h?{'data-t':L('encuadra'),on:{click:()=>{clic();puenteCerca();volar(.8)}}}:{},`<kbd>${Tt(k)}</kbd> ${Tt(t)}`));$('enc').textContent='';$('enc').append(el('button',{class:'g g2',on:{click:()=>{clic();puenteCerca();volar(.8)}}},ico('vista')+L('encuadra')))}
  const m=$('miras');m.textContent='';m.append(el('button',{'data-i':-1,'data-t':L('generalT'),on:{click:()=>{clic();general()}}},`<img src="img/general.webp" alt=""><span>${L('general')}</span>`));FOTOS.forEach((f,i)=>m.append(el('button',{'data-i':i,on:{click:()=>{clic();foto(i)},pointerenter:()=>resalta(i),pointerleave:()=>resalta(-1)}},`<img src="img/${f.k}.webp" alt=""><span><b>${i+1}</b> ${Tt(f.t)}</span>`)));
  const l=$('linea');l.textContent='';l.append(el('button',{class:'g','data-t':L('docuT'),on:{click:()=>{clic();docu(true)}}},ico('docu')+L('docu')));HISTORIA.forEach((h,i)=>l.append(el('button',{'data-i':i,'data-t':Tt(h.t),on:{click:()=>{clic();evento(i)}}},h.a)));
  l.append(el('div',{id:'carh',class:'carr'}));
  /* mandos del documental */
  const dc=$('dc');dc.textContent='';for(const[k,i,t,f]of[['ant','',L('antv'),()=>pasoDoc(-1)],['pausa','dp',L('pararseguir'),docPausa],['sig','',L('sigv'),()=>pasoDoc(1)],['cerrar','',L('salirdoc'),()=>docu(false)]])dc.append(el('button',{class:'ic',id:i||undefined,'data-t':t,'aria-label':t,on:{click:()=>{clic();f()}}},ico(k)));
  const dl=$('dl');dl.textContent='';HISTORIA.forEach((h,i)=>dl.append(el('button',{'data-t':h.a+' · '+Tt(h.t),'aria-label':h.a,on:{click:()=>{clic();evento(i)}}},'<i><b></b></i>')));
  /* reproductor del paseo guiado */
  const p=$('rep');p.textContent='';p.append(el('button',{class:'ic',id:'rp','data-t':L('pararseguir'),'aria-label':L('pararseguir'),on:{click:()=>{clic();pausa()}}},ico('pausa')));const tl=el('div',{class:'tl'});GUIA.slice(1,-1).forEach(g=>tl.append(el('i',{style:`left:calc(11px + (100% - 22px)*${g[0]/gT})`})));const ra=el('input',{type:'range',min:0,max:gT,step:.05,value:0,id:'rt','aria-label':L('guiado'),on:{input:e=>{const g=S.guia;if(!g)return;calla();g.arr=1;g.t=+e.target.value;aplicaGuia(g.t);C.vuelo=null;dice()},change:()=>{const g=S.guia;if(!g)return;g.arr=0;if(g.on)vozGuia()}}});tl.append(ra);p.append(tl,el('button',{class:'v',id:'rv','data-t':L('velocidad'),on:{click:()=>{clic();const g=S.guia,v=[1,1.5,2,.5];g.v=v[(v.indexOf(g.v)+1)%4];ritmoVoz(g.v);$('rv').textContent='×'+g.v}}},'×1'));{const b=$('salg');b.innerHTML=ico('cerrar')+`<span>${L('salir')}</span>`;b.dataset.t=L('salirT');b.onclick=()=>{clic();guia(false)}}
  creaPins()}
let dicho='';
/* subtítulo de ahora mismo y, al entrar en un tramo nuevo, la voz */
function dice(){const g=S.guia;if(!g)return;const i=guiaEn(g.t).i,k='g'+i,t=NARRA.g[i][S.idi];if(i!==g.i){g.i=i;if(g.on&&!g.arr)habla(k,{vel:g.v});trae('g'+(i+1))}
  const x=frases(t)[cual(t,k,V.k==k?donde():(g.t-GUIA[i][0])/ritmo(i),tramo(i))];if(x!==dicho){dicho=x;$('dicho').textContent=x}$('dicho').hidden=callado(k)}
/* en el móvil, si se oye la voz no hacen falta subtítulos */
const callado=k=>movil()&&hay(k)&&V.idi==S.idi;
/* si se cambia el idioma a media frase, se vuelve a empezar en el nuevo */
function otraVoz(){const k=V.k;if(S.guia){if(S.guia.on)vozGuia()}else if(k)habla(k,{fin:botVoz});if(S.doc){S.doc.L=durDoc();S.doc.t=0;S.doc.n=-1}}
const gesto=on=>{const P=$('pausa');P.innerHTML=ico('play');P.classList.add('v');clearTimeout(gesto.t);if(on)gesto.t=setTimeout(()=>P.classList.remove('v'),420)};
function pausa(){if(S.doc)return docPausa();const g=S.guia;if(!g)return;if(g.t>=gT){g.t=0;g.i=-1;g.on=true}else{g.on=!g.on;if(!g.on)pausaVoz(true);else if(V.k=='g'+g.i)pausaVoz(false);else vozGuia()}gesto(g.on);pinta()}
function pinta(){if(!R)return;const m=S.modo;document.body.dataset.modo=m;document.body.classList.toggle('mira',m=='paseo'&&!S.guia&&!tactil);for(const b of $('modos').children)b.setAttribute('aria-pressed',b.dataset.m==(S.guia?'guiado':m));
  for(const q of[$('uts'),$('menu')])for(const b of q.children){const k=b.dataset.k;if(EST[k])b.setAttribute('aria-pressed',EST[k]())}pintaFijos();
  $('leyc').hidden=!S.cert;$('leyt').hidden=!S.malla;$('leyt').style.marginTop=S.cert?$('leyc').offsetHeight+8+'px':0;lienzo.style.filter=S.antigua?'grayscale(1) sepia(.42) contrast(1.06) brightness(1.06)':'';
  const g=S.guia;$('sitios').hidden=m!='paseo'||!!g;$('rep').hidden=$('salg').hidden=!g;document.body.classList.toggle('guiado',!!g);if(!g){$('dicho').hidden=true;dicho='';if(!S.doc||S.doc.on)$('pausa').classList.remove('v')}else{dice();$('rp').innerHTML=ico(g.on?'pausa':'play');$('rv').textContent='×'+g.v}
  $('miras').hidden=m!='fotos';$('dni').hidden=m!='orbita'||tactil;$('enc').hidden=m!='orbita'||!movil();carruseles();for(const b of $('miras').children)b.setAttribute('aria-pressed',S.gen?b.dataset.i=='-1':+b.dataset.i==S.foto);$('mando').hidden=!(tactil&&m=='paseo'&&!g);$('panel').hidden=m!='historia'||!!S.doc;pintaDoc();if(conos)conos.visible=!!S.gen&&!S.malla;
  const f=$('ficha');f.hidden=m!='fotos'||!!S.gen;if(m=='fotos'&&!S.gen){const o=FOTOS[S.foto],u=o.s&&FUENTE[o.s];f.innerHTML=`<p><b>${S.foto+1}. ${Tt(o.t)}</b>${callado('f'+S.foto)?'':`<span>${limpio(NARRA.f[S.foto][S.idi])}</span>`}${Tt(o.f)}. ${u?`<a href="${u[1]}" target="_blank" rel="noopener">${o.c}</a>`:o.c}</p>`;const b=$('miras').children[S.foto+1];b&&b.scrollIntoView({inline:'center',block:'nearest'})}
  if(m=='historia'&&!S.doc)panel();
  const t=m=='historia'&&!S.doc&&!S.limpia?(movil()?[0,(H*.44)/2]:[390/2,0]):[0,0];C.desp=t;if(m=='fotos'&&!S.gen)requestAnimationFrame(colocaFoto)}
/* carrusel del móvil: un solo nombre, con flechas o arrastrando */
function carrusel(c,n,i,tx,ir){c.textContent='';const b=(k,d,t)=>el('button',{class:'ic','aria-label':L(t),on:{click:()=>{clic();pasa(d)}}},ico(k)),z=el('div',{class:'z'}),e=el('button',{class:'n'},tx(i)),pasa=d=>{const j=(i+d+n)%n;e.style.transition='transform .16s ease-in,opacity .16s';e.style.transform=`translateX(${-d*60}px)`;e.style.opacity=0;setTimeout(()=>ir(j,d),calma?0:140)};z.append(e);c.append(b('izq',-1,'previa'),z,b('der',1,'proxima'));let x0=null,dx=0;
  z.addEventListener('pointerdown',a=>{x0=a.clientX;dx=0;z.setPointerCapture(a.pointerId);e.style.transition='none'});z.addEventListener('pointermove',a=>{if(x0===null)return;dx=a.clientX-x0;e.style.transform=`translateX(${dx}px)`;e.style.opacity=Math.max(.25,1-Math.abs(dx)/220)});
  const fin=a=>{if(x0===null)return;x0=null;if(Math.abs(dx)>36){clic();pasa(dx<0?1:-1)}else{e.style.transition='transform .16s,opacity .16s';e.style.transform='';e.style.opacity=1;if(a.type=='pointerup'&&Math.abs(dx)<6){clic();ir(i,0)}}};z.addEventListener('pointerup',fin);z.addEventListener('pointercancel',fin);e.addEventListener('keydown',a=>{if(a.key=='Enter'||a.key==' '){a.preventDefault();a.stopPropagation();ir(i,0)}});
  if(c.dataset.d){e.style.transform=`translateX(${c.dataset.d*60}px)`;e.style.opacity=0;delete c.dataset.d;requestAnimationFrame(()=>requestAnimationFrame(()=>{e.style.transition='transform .2s ease-out,opacity .2s';e.style.transform='';e.style.opacity=1}))}}
function carruseles(){const c=$('carro'),m=S.modo,v=movil()&&(m=='paseo'&&!S.guia||m=='fotos');c.hidden=!v;const num=(i,n)=>`<small>${i+1}/${n}</small>`;
  if(v&&m=='paseo')carrusel(c,SITIOS.length,C.sitio||0,i=>num(i,SITIOS.length)+Tt(SITIOS[i].t),(i,d)=>{C.sitio=i;c.dataset.d=d||'';S.guia=null;irA(SITIOS[i]);pinta()});
  else if(v)carrusel(c,FOTOS.length+1,S.gen?0:S.foto+1,i=>i?`<img src="img/${FOTOS[i-1].k}.webp" alt="">`+num(i-1,FOTOS.length)+Tt(FOTOS[i-1].t):`<img src="img/general.webp" alt="">`+L('general'),(i,d)=>{c.dataset.d=d||'';i?foto(i-1):general()});
  const h=$('carh');if(h&&movil()&&m=='historia'&&!S.doc)carrusel(h,HISTORIA.length,S.ev,i=>num(i,HISTORIA.length)+HISTORIA[i].a,(i,d)=>{h.dataset.d=d||'';evento(i)})}
function evento(i){S.ev=i;const h=HISTORIA[i],o=S.doc;C.rell=undefined;C.hist=vistaHist(h.v);if(o){o.t=0;o.n=-1;o.fin=0;o.on=true;o.L=durDoc();deriva(0)}estado();volar();vozHist();pinta()}
function panel(){const h=HISTORIA[S.ev],t=$('texto');t.innerHTML=(hay('h'+S.ev)?'<button id="oye"></button>':'')+`<div class="a">${h.a}</div><h2>${Tt(h.t)}</h2>`;t.scrollTop=0;if($('oye'))$('oye').addEventListener('click',()=>{clic();V.k=='h'+S.ev&&V.toca?calla():habla('h'+S.ev,{fin:botVoz});botVoz()});botVoz();
  if(h.desl){const d=el('div',{id:'desl'},`<b>${L('rellenar')}</b>`);d.append(el('input',{type:'range',min:0,max:1,step:.01,value:h.e.relleno,'aria-label':L('rellenar'),on:{input:e=>{C.rell=+e.target.value;E.meta=C.rell}}}),el('div',{},`<span>${L('antes')}</span><span>${L('relleno')}</span><span>${L('hoy')}</span>`));t.append(d)}
  t.append(el('p',{},Tt(h.x)));if(h.img){const s=`img/${h.img}.webp`,f=el('figure',{},`<img src="${s}" alt="${Tt(h.t)}"><figcaption>${h.ic}</figcaption>`);f.firstChild.addEventListener('click',()=>grande(s,Tt(h.t)));t.append(f)}
  t.append(el('p',{class:'s'},`${L('fuentes')}: `+h.s.map(k=>`<a href="${FUENTE[k][1]}" target="_blank" rel="noopener">${FUENTE[k][0]}</a>`).join(', ')));for(const b of $('linea').querySelectorAll('[data-i]')){const on=+b.dataset.i==S.ev;b.setAttribute('aria-pressed',on);if(on)b.scrollIntoView({inline:'center',block:'nearest'})}}
/* ------------------------------------------------ gestos */
const de=new Map();let clics=0,tClic=0,rueda0=0,pinza=null;
const rayo=(x,y)=>{v1.set(x/W*2-1,1-y/H*2,.5).unproject(cam).sub(cam.position).normalize();return v1};
function quieto(){C.vuelo&&S.modo!='fotos'&&(C.vuelo=null,S.modo=='paseo'&&!S.guia&&([C.ya,C.pi]=deGiro(cam.quaternion),C.pi=Math.max(-1.3,Math.min(1.3,C.pi))))}
/* ratón atado: se mira moviéndolo, como en SHADOW & STEEL. Esc lo suelta. Si el visor no lo permite, se mira arrastrando */
const MIRA=.0023,ata={si:false,no:!lienzo.requestPointerLock||tactil,t:0};
const atado=()=>document.pointerLockElement===lienzo;
function ataRaton(n=0){if(ata.no||atado()||S.modo!='paseo'||S.guia)return;let p;try{p=lienzo.requestPointerLock(n?undefined:{unadjustedMovement:true})}catch(e){fallo(n);return}if(p&&p.catch)p.catch(()=>fallo(n))}
function fallo(n){if(n<3)setTimeout(()=>ataRaton(n+1),n?300:20);else if(!ata.ya){ata.no=true;pistaYa()}}
/* al entrar en el paseo se intenta atrapar el ratón con ese mismo clic; si el navegador no deja, basta un clic en la imagen */
function ataYa(){if(ata.no||atado()){if(!atado())pistaYa();return}try{const p=lienzo.requestPointerLock();p&&p.catch&&p.catch(()=>pistaYa())}catch(e){pistaYa()}}
function suelta(){if(atado())document.exitPointerLock()}
document.addEventListener('pointerlockchange',()=>{const a=atado();document.body.classList.toggle('atado',a);if(a){ata.ya=true;C.va=C.vp=0;C.meta=null;if(S.modo!='paseo'||S.guia){suelta();return}aviso3(L('pistaA'),5200)}});
document.addEventListener('mousemove',e=>{if(!atado()||S.modo!='paseo'||S.guia||C.vuelo)return;const x=e.movementX,y=e.movementY;if(Math.abs(x)>420||Math.abs(y)>420)return;quieto();const k=MIRA*Math.tan(cam.fov*Math.PI/360)/Math.tan(31*Math.PI/180);C.ya-=x*k;C.pi=Math.max(-1.42,Math.min(1.40,C.pi-y*k))});
const lapCerca=()=>pin.find(q=>q.e.dataset.l&&!q.e.hidden);
/* vista 3D: la misma navegación que infoGEOMETRIA³ᴰ. Se gira alrededor de lo que hay bajo el cursor y se acerca hacia él */
const NV={p:null,t:0,x:0,y:0},rn=new T.Raycaster();
function bajoCursor(x,y){cam.updateMatrixWorld();rn.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),cam);rn.far=900;const O=[R.puente.gA,R.puente.gB,R.puente.gP,R.calles,R.cas.grupo,R.pueblo.grupo,R.terreno,R.barcas.grupo].filter(o=>o.visible),h=rn.intersectObjects(O,true).find(h=>h.object.visible);let d=h?h.distance:1e9;const y0=rn.ray.direction.y<-.001?(R.agua.position.y-cam.position.y)/rn.ray.direction.y:1e9;if(y0>0&&y0<d)d=y0;if(d>400)d=NV.p?Math.min(120,NV.p.distanceTo(cam.position)):60;return rn.ray.origin.clone().addScaledVector(rn.ray.direction,d)}
const EY=new T.Vector3(0,1,0);
function limita(){const p=C.np;p.x=Math.max(-220,Math.min(220,p.x));p.z=Math.max(-220,Math.min(220,p.z));const g=Math.max(Math.abs(p.x)<120&&Math.abs(p.z)<120?(Math.abs(p.z)<3.6&&Math.abs(p.x)<30?(p.y>-1?rasante(p.x)+.13:-99):piso('o',p.x,-p.z)):-3,R.agua.position.y)+.25;p.y=Math.max(g,Math.min(240,p.y))}
function orbita(dx,dy,P){const a=-dx*.0028,b=Math.max(-1.56,Math.min(1.56,C.nb-dy*.0028))-C.nb;v1.copy(C.np).sub(P).applyAxisAngle(EY,a);C.na+=a;v2.set(Math.cos(C.na),0,-Math.sin(C.na));v1.applyAxisAngle(v2,b);C.nb+=b;C.np.copy(P).add(v1);limita()}
function desplaza(dx,dy,P){giro(q1,C.na,C.nb);v1.set(0,0,-1).applyQuaternion(q1);const d=Math.max(.5,Math.min(260,v2.copy(P).sub(C.np).dot(v1))),k=2*d*Math.tan(cam.fov*Math.PI/360)/H;C.np.addScaledVector(v1.set(1,0,0).applyQuaternion(q1),-dx*k).addScaledVector(v1.set(0,1,0).applyQuaternion(q1),dy*k);limita()}
function acerca(f,P){v1.copy(C.np).sub(P);const l=v1.length();if(f<1&&l*f<.35)return;if(f>1&&l*f>420)return;C.np.copy(P).addScaledVector(v1,f);limita()}
lienzo.addEventListener('mousedown',e=>e.button==1&&e.preventDefault());
lienzo.addEventListener('pointerdown',e=>{despierta();if(atado()&&e.button==0)return;cierra();lienzo.focus({preventScroll:true});
  if(e.pointerType=='mouse'&&(e.button==1||e.button==2)){e.preventDefault();const t=performance.now();
    if(e.button==1&&t-rueda0<380&&S.modo=='orbita'){rueda0=0;de.clear();puenteCerca();volar(.8);return}if(e.button==1)rueda0=t;
    /* apretar la rueda o el botón derecho en el paseo pasa a la vista 3D desde ese mismo punto */
    if(S.modo=='paseo'&&!S.guia){const a=atado();suelta();C.pasa={b:e.button,c:a}}}
  try{lienzo.setPointerCapture(e.pointerId)}catch(x){}
  de.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),b:e.button,m:0});if(S.modo=='orbita'){quieto();NV.p=bajoCursor(e.clientX,e.clientY)}
  if(de.size>=2)pellizca()});
const dedos=()=>{const A=[...de.values()],n=A.length,x=A.reduce((a,p)=>a+p.x,0)/n,y=A.reduce((a,p)=>a+p.y,0)/n;return{n,x,y,d:n>1?Math.hypot(A[0].x-A[1].x,A[0].y-A[1].y):0}},pellizca=()=>{pinza=dedos();if(S.modo=='orbita')NV.p=bajoCursor(pinza.x,pinza.y)};
lienzo.addEventListener('pointermove',e=>{const p=de.get(e.pointerId);if(!p){if(S.gen&&e.pointerType!='touch')sobre(e);return}const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;p.m=Math.max(p.m,Math.hypot(p.x-p.x0,p.y-p.y0));if(p.m<4)return;
  if(C.pasa&&S.modo=='paseo'&&e.pointerType=='mouse'){C.pasa=null;vistaAqui();NV.p=bajoCursor(p.x,p.y);return}
  if(S.modo=='paseo'){if(e.pointerType=='mouse'&&p.b)return;if(de.size>1)return;if(!S.guia){quieto();const k=.0034*cam.fov/62;C.ya+=dx*k;C.pi=Math.max(-1.35,Math.min(1.35,C.pi+dy*k));C.va=dx*k*30;C.vp=dy*k*30}}
  else if(S.modo=='orbita'){quieto();if(de.size>=2){const q=dedos();if(pinza&&pinza.n==q.n){if(q.n==2&&pinza.d>8&&q.d>8)acerca(pinza.d/q.d,NV.p);desplaza(q.x-pinza.x,q.y-pinza.y,NV.p)}pinza=q}else if(p.b==2||p.b==1&&e.shiftKey)desplaza(dx,dy,NV.p);else orbita(dx*(e.pointerType=='touch'?1.7:1),dy*(e.pointerType=='touch'?1.7:1),NV.p)}});
const alza=e=>{const p=de.get(e.pointerId);de.delete(e.pointerId);C.pasa=null;if(de.size<2)pinza=null;else pellizca();if(de.size==1&&S.modo=='orbita'){const q=[...de.values()][0];NV.p=bajoCursor(q.x,q.y)}if(!p)return;if(p.m<7&&performance.now()-p.t<450&&p.b==0){if(S.guia||S.doc)pausa();else if(S.modo=='paseo'){if(e.pointerType=='mouse'&&!ata.no){ataRaton();return}quieto();cam.updateMatrixWorld();const q=toca(C.z,cam.position,rayo(e.clientX,e.clientY).clone());if(q){C.meta=q;marca(q)}}else if(S.gen){const i=bajo(e.clientX,e.clientY);if(i>=0){clic();foto(i)}}}};
lienzo.addEventListener('pointerup',alza);lienzo.addEventListener('pointercancel',e=>{de.delete(e.pointerId);pinza=null});lienzo.addEventListener('contextmenu',e=>e.preventDefault());addEventListener('auxclick',e=>e.button==1&&e.preventDefault());
/* con el ratón atado, un clic junto a la lápida la toca */
document.addEventListener('mousedown',e=>{if(!atado())return;if(e.button==0){const l=lapCerca();if(l){clic();suelta();lapida(l.e.dataset.l)}}});
for(const k of['gesturestart','gesturechange'])document.addEventListener(k,e=>e.preventDefault(),{passive:false});
lienzo.addEventListener('wheel',e=>{e.preventDefault();const y=Math.max(-300,Math.min(300,e.deltaY*(e.deltaMode==1?33:e.deltaMode==2?400:1)));if(S.modo=='orbita'){quieto();if(e.altKey){C.nf=Math.max(12,Math.min(85,C.nf+y*.05));return}const t=performance.now();if(!NV.w||t-NV.t>250||Math.hypot(e.clientX-NV.x,e.clientY-NV.y)>6){NV.w=NV.p=bajoCursor(e.clientX,e.clientY);NV.x=e.clientX;NV.y=e.clientY}NV.t=t;acerca(Math.exp(y*.0012),NV.w)}else if(S.modo=='paseo'&&!S.guia)S.fov=Math.max(30,Math.min(85,S.fov+y/90*3))},{passive:false});
const rc=new T.Raycaster();rc.layers.set(1);const bajo=(x,y)=>{if(!conos||!conos.visible)return -1;rc.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),cam);const h=rc.intersectObjects(conos.children.map(g=>g.userData.pl))[0];return h?h.object.userData.i:-1};
function sobre(e){const i=bajo(e.clientX,e.clientY);if(i!==C.sel){resalta(i);lienzo.style.cursor=i>=0?'pointer':'default'}}
/* señal en el suelo de a dónde se va */
let aro;function marca(q){if(!aro){aro=new T.Mesh(new T.RingGeometry(.20,.27,40),new T.MeshBasicMaterial({color:'#ff9330',transparent:true,depthWrite:false,toneMapped:false,fog:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));aro.rotation.x=-Math.PI/2;aro.layers.set(1);aro.renderOrder=5;R.esc.add(aro)}aro.position.copy(mundo3(q[0],q[1],piso(C.z,...q)+.03));aro.userData.t=1;aro.visible=true}
/* mando táctil */
const J={x:0,y:0};{const m=$('mando'),b=m.firstElementChild;let id=null;const mv=e=>{if(e.pointerId!==id)return;const q=m.getBoundingClientRect(),R0=q.width/2;let x=(e.clientX-q.left)/R0-1,y=(e.clientY-q.top)/R0-1;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}J.x=x;J.y=-y;b.style.transform=`translate(${x*R0*.6}px,${y*R0*.6}px)`},su=()=>{id=null;J.x=J.y=0;b.style.transform=''};m.addEventListener('pointerdown',e=>{despierta();id=e.pointerId;m.setPointerCapture(id);quieto();C.meta=null;mv(e)});m.addEventListener('pointermove',mv);m.addEventListener('pointerup',su);m.addEventListener('pointercancel',su)}
/* teclado */
const K=new Set();addEventListener('keydown',e=>{if(!R||!$('porta').classList.contains('v')||e.target.tagName=='INPUT'&&e.target.type!='range')return;const k=e.key.toLowerCase();if(e.ctrlKey||e.metaKey||e.altKey)return;if(k=='escape'){if(S.limpia)limpia(false);else if(S.guia&&$('carta').hidden&&SALE.every(k=>$(k).hidden))guia(false);cierraCarta();cierra();return}if(e.target.tagName=='INPUT'&&k.startsWith('arrow'))return;
  if(k==' '&&e.target.tagName!='BUTTON'){e.preventDefault();pausa();return}if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k)){if(S.modo=='paseo'&&S.guia){if(k.startsWith('arrow'))e.preventDefault();return}K.add(k);if(k!='shift'){if(S.modo=='paseo'){quieto();C.meta=null}if(k.startsWith('arrow'))e.preventDefault();if(S.modo=='fotos'&&!e.repeat&&(k=='arrowleft'||k=='arrowright'))foto(S.gen?(k=='arrowright'?0:6):(S.foto+(k=='arrowright'?1:6))%7);if(S.modo=='historia'&&!e.repeat&&(k=='arrowleft'||k=='arrowright'))evento(Math.max(0,Math.min(HISTORIA.length-1,S.ev+(k=='arrowright'?1:-1))))}return}
  if(e.repeat)return;if(k=='e'){const l=lapCerca();if(l){clic();suelta();lapida(l.e.dataset.l)}return}const f={1:()=>{S.guia&&guia(false);pon('paseo');ataYa()},2:()=>{S.guia||guia(true,0)},3:()=>pon('orbita'),4:()=>pon('fotos'),5:()=>pon('historia'),t:HAZ.malla,f:HAZ.antigua,r:HAZ.inicio,m:HAZ.mudo,p:HAZ.pantalla}[k];if(f){clic();f()}});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();K.delete(k);if(k=='shift')['w','a','s','d'].forEach(q=>K.delete(q.toUpperCase()))});addEventListener('blur',()=>K.clear());
/* ------------------------------------------------ cada fotograma */
function anda(dt){let f=(K.has('w')||K.has('arrowup')?1:0)-(K.has('s')||K.has('arrowdown')?1:0)+J.y,l=(K.has('d')?1:0)-(K.has('a')?1:0)+J.x;const gi=(K.has('arrowright')?1:0)-(K.has('arrowleft')?1:0);if(gi)C.ya-=gi*dt*1.5;if(!de.size){C.ya+=C.va*dt;C.pi=Math.max(-1.35,Math.min(1.35,C.pi+C.vp*dt));const k=Math.exp(-dt*9);C.va*=k;C.vp*=k}
  /* mismos pasos que en SHADOW & STEEL: 2,75 m/s andando y 5,6 corriendo */const co=K.has('shift'),V=(co?5.6:2.75)*S.vel*(tactil?.8:1);let vx=0,vy=0;const m=Math.hypot(f,l);if(m>.05){const k=Math.min(1,m)/m,s=Math.sin(C.ya),c=Math.cos(C.ya);vx=(-s*f+c*l)*k;vy=(c*f+s*l)*k}
  else if(C.meta){const dx=C.meta[0]-C.x,dy=C.meta[1]-C.y,d=Math.hypot(dx,dy);if(d<.12)C.meta=null;else{const k=Math.min(1.9,d*1.6+.35);vx=dx/d*k*.6;vy=dy/d*k*.6}}
  {const k=1-Math.exp(-dt*(vx||vy?11:14));C.ax=(C.ax||0)+(vx-(C.ax||0))*k;C.ay=(C.ay||0)+(vy-(C.ay||0))*k;vx=C.ax;vy=C.ay;if(Math.hypot(vx,vy)<.02)vx=vy=C.ax=C.ay=0}
  const x0=C.x,y0=C.y;[C.x,C.y]=ajusta(C.z,C.x+vx*V*dt,C.y+vy*V*dt);const a=Math.hypot(C.x-x0,C.y-y0);if(C.meta&&a<.15*V*dt*Math.hypot(vx,vy))C.meta=null;C.anda+=((a>0?1:0)-C.anda)*Math.min(1,dt*8);C.paso+=a;C.zan=co&&a>0?1.25:.86;if(C.paso>C.zan){C.paso=0;paso(C.z=='calle')}C.alt+=(piso(C.z,C.x,C.y)-C.alt)*Math.min(1,dt*9)}
let t0=0,med=16,nf=0,pares=0;
function bucle(t){requestAnimationFrame(bucle);if(document.hidden)return;const dt=Math.min(.06,(t-t0)/1000||.016);t0=t;cuadro(dt,t/1000);
  /* si el equipo no llega, se baja la definición; si sobra, se sube */
  med+=(dt*1000-med)*.05;if(++nf>90){nf=0;const m=maxpr();if(med>24&&pr>.62){pr=Math.max(.62,pr*.86);r.setPixelRatio(pr)}else if(med<17.6&&pr<m-.01&&!C.vuelo){pr=Math.min(m,pr*1.06);r.setPixelRatio(pr)}}}
function cuadro(dt,t){U.t.value=t;R.agua.material.uniforms.t.value=t;
  const c=S.cert?1:0;if(E.cert!=c){E.cert+=Math.sign(c-E.cert)*Math.min(Math.abs(c-E.cert),dt*3);U.cert.value=E.cert;R.agua.material.uniforms.cert.value=E.cert}
  R.barcas.flota.userData.mece(t);if(S.doc)cuadroDoc(dt);
  if(Math.abs((E.meta||0)-E.relleno)>1e-4){const d=E.meta-E.relleno;E.relleno+=C.rell!==undefined?d:Math.sign(d)*Math.min(Math.abs(d),dt*(S.doc&&d>0?.085:.55));if(Math.abs(E.meta-E.relleno)<1e-4)E.relleno=E.meta;aplicaRelleno();r.shadowMap.needsUpdate=true}
  {const z=R.agua.position.y,d=E.niv-z;if(Math.abs(d)>.002)R.nivel(z+Math.sign(d)*Math.min(Math.abs(d),dt*.6))}
  if(C.horaP){C.horaP=0;R.hora(S.hora)}
  if(C.tg>0&&(C.tg-=dt)<=0){C.tg=0;foto(0)}
  const g=S.guia;if(g){if(g.on&&!C.vuelo){const i=guiaEn(g.t).i,f=GUIA[i+1][0];let n=g.t+dt*g.v*ritmo(i);if(V.toca&&V.k=='g'+i&&n>f-.01)n=Math.max(g.t,f-.01);g.t=Math.min(gT,n);if(g.t>=gT){g.on=false;pinta();$('pausa').innerHTML=ico('inicio')}$('rt').value=g.t;dice()}aplicaGuia(g.t);C.anda=0}
  else if(S.modo=='paseo'&&!C.vuelo)anda(dt);
  const d=C.fijo&&S.modo=='fotos'?C.fijo:destino(),v=C.vuelo;if(v){v.t+=dt/v.s;const k=suave(v.t);cam.position.lerpVectors(v.p,d.p,k);cam.position.y+=Math.sin(Math.PI*k)*v.arco;cam.quaternion.slerpQuaternions(v.q,d.q,k);cam.fov=v.f+(d.f-v.f)*k;if(v.t>=1){C.vuelo=null;v.fin&&v.fin()}}
  else{cam.position.copy(d.p);if(S.modo=='paseo'&&C.anda>.01&&!calma)cam.position.y+=Math.sin(C.paso/(C.zan||.86)*Math.PI)*.024*C.anda;cam.quaternion.copy(d.q);cam.fov=d.f}
  for(const i of[0,1])C.despV[i]+=(C.desp[i]-C.despV[i])*Math.min(1,dt*5);if(W<H&&(S.modo!='fotos'||S.gen)){const a=cam.fov*Math.PI/360;cam.fov=Math.min(88,2*Math.atan(Math.tan(a)*Math.min(1.5,Math.sqrt(H/W)))*180/Math.PI)}
  cam.near=cam.position.y>12?.5:.08;cam.aspect=W/H;if(Math.abs(C.despV[0])+Math.abs(C.despV[1])>.5)cam.setViewOffset(W,H,C.despV[0],C.despV[1],W,H);else cam.view&&cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld();
  if(C.anim){const a=C.anim;if(a.esp>0)a.esp-=dt;else{a.t+=a.s?dt/a.s:1;C.cor=a.de+(a.a-a.de)*suave(a.t);colocaFoto();if(a.t>=1)C.anim=null}}
  if(conos&&conos.visible)for(const g of conos.children){const d=g.userData.p.distanceTo(cam.position),q=g.userData.pl.geometry.boundingSphere||(g.userData.pl.geometry.computeBoundingSphere(),g.userData.pl.geometry.boundingSphere);g.visible=d>14&&q.center.distanceTo(cam.position)>12}
  if(aro&&aro.visible){aro.userData.t-=dt*1.1;aro.material.opacity=Math.max(0,aro.userData.t);aro.scale.setScalar(1+(1-aro.userData.t)*.7);if(aro.userData.t<=0)aro.visible=false}
  const q=C.portada||(S.modo=='fotos'&&C.llega?camF:cam);dibuja(q);colocaPins(q);ambiente(t,Math.max(0,1-Math.max(0,cam.position.y+7)/22))}
function dibuja(c){r.info.reset();if(S.malla){r.autoClear=true;const s=R.esc,f=s.fog,v=conos&&conos.visible;s.fog=null;if(conos)conos.visible=false;s.overrideMaterial=plano;r.render(s,c);r.autoClear=false;s.overrideMaterial=alam;const b=s.background;s.background=null;r.render(s,c);s.background=b;s.overrideMaterial=null;s.fog=f;r.autoClear=true;if(conos)conos.visible=v}else r.render(R.esc,c)}
/* ------------------------------------------------ tamaño y calidad */
function mide(){const ve=W<H;W=innerWidth;H=innerHeight;if(R&&ve!=W<H){if(S.modo=='orbita'&&C.npp!==false)puenteCerca();if(S.gen)aerea();if(S.modo=='historia')C.hist=vistaHist(HISTORIA[S.ev].v)}r.setSize(W,H,false);if(S.modo=='fotos'&&C.llega)colocaFoto();if(C.portada)camPortada();if(R)pinta()}
function calidad(){pr=maxpr();r.setPixelRatio(pr);const n=S.cal?4096:2048,s=R.sol.shadow;if(s.mapSize.x!=n){s.mapSize.set(n,n);s.map&&s.map.dispose();s.map=null;r.shadowMap.needsUpdate=true}R.agua.getRenderTarget().setSize(S.cal?1024:512,S.cal?1024:512)}
addEventListener('resize',mide);
/* ------------------------------------------------ portada: la postal y, debajo, el modelo desde el mismo sitio */
function camPortada(){const q=CAM.p2,s=Math.max(W/q.W,H/q.H),w=q.W*s,h=q.H*s;camaraFoto('p2',W,H,(W-w)*.5,(H-h)*.4,w,h,camF);camF.layers.enable(1);C.portada=camF}
(async()=>{$('pt').textContent=L('titulo');$('pp').textContent=L('portada');$('pc').textContent=L('cargando');$('pa').innerHTML=`${L('autor')}: <b>${AUTOR()}</b>`;mide();const QUE={piedra:0,losas:1,adoquines:2,fachadas:3,tejas:4,madera:5,orillas:6,arboles:7,cielo:8,casalicis:9,luz:10,puente:11,pueblo:12,agua:13,fin:14};
  try{let pesos={};try{pesos=await(await fetch('data/pesos.json')).json()}catch(e){}
    await traeVoz();vozIdi();R=await mundo(r,{calidad:S.cal,pesos,avance:(f,q)=>{$('pr').value=f;$('pc').textContent=Math.round(f*100)+' % · '+(QUE[q]!==undefined?I.trae[S.idi][QUE[q]]:L('cargando'))}});
  }catch(e){console.error(e);$('pb').innerHTML='';$('pb').append(el('span',{},L('fallo')+' '+(e&&e.message||'')));return}
  pr=maxpr();r.setPixelRatio(pr);E.niv=NIV.lleno;R.nivel(E.niv);R.hora(14.5);creaConos();montaUI();avisos();C.alt=piso('calle',C.x,C.y);camPortada();estado();
  /* los programas de la tarjeta gráfica se preparan sin bloquear la página */
  try{await Promise.race([r.compileAsync(R.esc,camF),new Promise(k=>setTimeout(k,15000))])}catch(e){}
  /* si el equipo va justo, el reflejo del río se refresca un cuadro sí y otro no */
  {const f=R.agua.onBeforeRender;let n=0;R.agua.onBeforeRender=(...a)=>{const k=med>30?3:tactil||med>23?2:1;if(++n%k&&!C.nuevo)return;f.apply(R.agua,a)}}
  cuadro(.016,0);requestAnimationFrame(bucle);
  const b=$('pb');b.textContent='';const sale=f=>{clic();$('porta').style.opacity=0;$('porta').classList.add('v');const e=ejes('p2');setTimeout(()=>{C.portada=null;cam.position.copy(mundo3(...e.p));cam.quaternion.setFromRotationMatrix(camF.matrixWorld);cam.fov=2*Math.atan(1/camF.projectionMatrix.elements[5])*180/Math.PI;f()},calma?50:1700);setTimeout(()=>$('porta').hidden=true,2200);if(S.mu>=0)setTimeout(()=>musica(true),600)};
  b.append(el('button',{id:'b1',on:{click:()=>sale(()=>guia(true,0))}},L('guiado')),el('button',{id:'b2',on:{click:()=>sale(()=>{pon('paseo',1);irA(SITIOS[0]);pinta();ataYa()})}},L('libre')));$('b1').focus({preventScroll:true});trae('g0');window.PONT={planoG,general,Q,NV,ata,vistaAqui,orbita,desplaza,acerca,bajoCursor,puenteCerca,aerea,S,C,E,R,r,cam,pon,foto,evento,guia,irA,cuadro,cambia,SITIOS,dibuja,estado,ajusta,piso,V,SON,docu,limpia,HAZ,hay,dura}})();
function aviso3(h,ms){const p=$('pista');clearTimeout(aviso3.a);clearTimeout(aviso3.b);p.innerHTML=h;p.hidden=false;p.style.opacity=1;aviso3.a=setTimeout(()=>p.style.opacity=0,ms);aviso3.b=setTimeout(()=>p.hidden=true,ms+600)}
function pistaYa(){aviso3(L(tactil?'pistaM':ata.no?'pistaL':'pista'),7000)}
$('bm').addEventListener('click',()=>{clic();saca('menu')});
