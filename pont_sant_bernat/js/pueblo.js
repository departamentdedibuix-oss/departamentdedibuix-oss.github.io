/* Las casas de las dos orillas, situadas por triangulación de las fotos y por la foto aérea de 1956 */
import * as T from 'three';
import {quad,tri,cara,caja,cerrar,MET,auv,vuv,azar,V} from './malla.js';
import {rasante,ACERA,suelo} from './medidas.js';
const TN={cal:[1.06,1.05,1.02],ocre:[.98,.86,.66],rosa:[.97,.83,.73],gris:[.80,.79,.76],azul:[.84,.90,.95],crema:[1.02,.97,.86],pardo:[.82,.74,.62],blanco:[1.16,1.16,1.14]};
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const TEJ=[.80,.76,.72];
/* muro p->q con huecos. tope: [[s,z]…] de p a q. h: {u,z,w,h,t,arco,bal,tol,alf} con u = centro del hueco */
export function muro(k,c,p,q,z0,tope,hs=[],tono=[1,1,1],o={}){const L=Math.hypot(q[0]-p[0],q[1]-p[1]),S=[(q[0]-p[0])/L,(q[1]-p[1])/L,0],N=[S[1],-S[0],0],O=[p[0],p[1],0],Z=[0,0,1],[,mu,mv]=MET(k),du=o.du||0,dv=o.dv||0;
  const at=(s,z,n=0)=>[O[0]+S[0]*s+N[0]*n,O[1]+S[1]*s+N[1]*n,z];
  const zb=Array.isArray(z0)?z0:[z0,z0],zal=Math.max(tope[0][1],tope[tope.length-1][1]);
  const cont=[[0,zb[0]],[L,zb[1]],...[...tope].reverse().map(t=>[t[0],t[1]])];
  const hue=hs.map(h=>{const a=h.u-h.w/2,b=h.u+h.w/2,z=h.z,t=h.z+h.h;if(h.arco){const r=h.w/2,f=[[a,z],[b,z]];for(let i=0;i<=5;i++){const g=Math.PI*i/5;f.push([h.u+r*Math.cos(g),t-r+r*Math.sin(g)])}return f}return[[a,z],[b,z],[b,t],[a,t]]});
  const pie=o.pie===undefined?zb[0]:o.pie;
  cara(k,c,O,S,Z,cont,hue,(s,z)=>[(s+du)/mu,(z+dv)/mv],(s,z)=>tono,(s,z)=>[s+p[0]*1.37+p[1]*2.11+40,zal-z,z-pie]);
  const D=o.d||.17,man=(c<3)&&o.man!==0;
  hs.forEach((h,i)=>{const C=hue[i],n=C.length,re=mul(tono,.74);for(let j=0;j<n;j++){const a=C[j],b=C[(j+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);quad(k,c,at(...a),at(...b),at(...b,-D),at(...a,-D),[[a[0]/mu,a[1]/mv],[(a[0]+l)/mu,a[1]/mv],[(a[0]+l)/mu,a[1]/mv+D/mv],[a[0]/mu,a[1]/mv+D/mv]],j==0?mul(tono,.96):re)}
    const a=h.u-h.w/2,b=h.u+h.w/2,z=h.z,t=h.z+h.h,uv=auv(h.t||'cristal'),cc=h.c||c;quad('atlas',cc,at(a,z,-D+.01),at(b,z,-D+.01),at(b,t,-D+.01),at(a,t,-D+.01),uv,h.k||[.9,.9,.9]);
    if(h.alf!==0&&!h.arco&&!h.bal&&h.z>zb[0]+.5){const e=.05,f=.07,x=a-.07,y=b+.07;quad(k,c,at(x,z-f,e),at(y,z-f,e),at(y,z,e),at(x,z,e),[[0,0],[.1,0],[.1,.01],[0,.01]],mul(tono,1.1));quad(k,c,at(x,z,e),at(y,z,e),at(y,z,-.02),at(x,z,-.02),[[0,0],[.1,0],[.1,.01],[0,.01]],mul(tono,1.12));quad(k,c,at(x,z-f,0),at(y,z-f,0),at(y,z-f,e),at(x,z-f,e),[[0,0],[.1,0],[.1,.01],[0,.01]],mul(tono,.5))}
    /* chorretón bajo cada alféizar */
    if(man&&c==1&&h.alf!==0&&!h.arco&&!h.bal&&h.z>zb[0]+1.6){const n=(Math.abs(h.u*7.1+h.z*3.3+p[0]*1.7)*4|0)%8,u0=n/8+.004,l=.75+.5*(n%3)/2;quad('mancha',c,at(a-.05,z-.07-l,.012),at(b+.05,z-.07-l,.012),at(b+.05,z-.07,.012),at(a-.05,z-.07,.012),[[u0,.505],[u0+.117,.505],[u0+.117,.99],[u0,.99]],[1,1,1])}
    if(h.bal){const e=h.bal.v||.62,x=a-(h.bal.m||.22),y=b+(h.bal.m||.22),g=.09;balcon(at,cc,x,y,z-.02,e,g,h.bal.t||'hierro',tono)}
    if(h.tol){const e=1.35,x=a-.25,y=b+.25,tz=t+.18;quad('atlas',cc,at(x,tz-.62,e),at(y,tz-.62,e),at(y,tz,.03),at(x,tz,.03),auv('toldo'),[.95,.9,.82]);quad('atlas',cc,at(x,tz-.86,e),at(y,tz-.86,e),at(y,tz-.62,e),at(x,tz-.62,e),auv('toldo',0,1,0,.3),[.9,.86,.8])}});
  return{at,L,S,N}}
function balcon(at,c,x,y,z,e,g,t,tono){const w=y-x,G=[.78,.74,.68];
  quad('liso',c,at(x,z-g,e),at(y,z-g,e),at(y,z,e),at(x,z,e),[[0,0],[1,0],[1,1],[0,1]],G);quad('liso',c,at(x,z,e),at(y,z,e),at(y,z,0),at(x,z,0),[[0,0],[1,0],[1,1],[0,1]],mul(G,1.05));quad('liso',c,at(x,z-g,0),at(y,z-g,0),at(y,z-g,e),at(x,z-g,e),[[0,0],[1,0],[1,1],[0,1]],mul(G,.5));
  quad('liso',c,at(x,z-g,0),at(x,z-g,e),at(x,z,e),at(x,z,0),[[0,0],[1,0],[1,1],[0,1]],mul(G,.85));quad('liso',c,at(y,z-g,e),at(y,z-g,0),at(y,z,0),at(y,z,e),[[0,0],[1,0],[1,1],[0,1]],mul(G,.85));
  const H=.98,f=Math.min(1,w/2),n=Math.ceil(w/2),l=Math.min(1,e/2);for(let i=0;i<n;i++){const a=x+w*i/n,b=x+w*(i+1)/n;quad('atlas',c,at(a,z,e-.03),at(b,z,e-.03),at(b,z+H,e-.03),at(a,z+H,e-.03),auv(t,0,Math.min(1,w/n/2)),[1,1,1])}
  quad('atlas',c,at(x+.02,z,0),at(x+.02,z,e-.03),at(x+.02,z+H,e-.03),at(x+.02,z+H,0),auv(t,0,l),[1,1,1]);quad('atlas',c,at(y-.02,z,e-.03),at(y-.02,z,0),at(y-.02,z+H,0),at(y-.02,z+H,e-.03),auv(t,0,l),[1,1,1])}
/* faldón: a,b alero (de izquierda a derecha visto desde fuera), cc,d cumbrera; vuelo ya incluido.
   Número entero de canales de teja, y la primera hilada entera en el alero */
const COL=1/26,FIL=8.5,ANT=.23; // una teja de la foto: 1/26 del ancho; la foto cubre 8,5 m de faldón
function faldon(c,a,b,cc,d,ton,o={}){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),H=Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]),L2=Math.hypot(cc[0]-d[0],cc[1]-d[1]),n0=Math.max(2,Math.round(L/ANT)),ku=n0*COL/L,az=Math.abs(Math.sin(a[0]*12.9+a[1]*78.2+a[2]*3.7)*43758),u0=Math.floor(az%26)*COL,v0=Math.floor(az*7.3%24)/24;
  quad('roof',c,a,b,cc,d,[[u0,v0],[u0+L*ku,v0],[u0+(L/2+L2/2)*ku,v0+H/FIL],[u0+(L/2-L2/2)*ku,v0+H/FIL]],ton);
  const n=V.uni(V.cruz(V.sub(b,a),V.sub(d,a))),g=.09,A=V.mas(a,n,-g),B=V.mas(b,n,-g),C=V.mas(cc,n,-g),D=V.mas(d,n,-g);
  quad('wood2',c,A,D,C,B,[[0,0],[H/1.3,0],[H/1.3,L/1.3],[0,L/1.3]],[.55,.48,.40]);
  if(o.fleco!==0){const m=Math.ceil(n0/16),dz=.165;for(let i=0;i<m;i++){const p=i*16/n0,q=Math.min(1,(i+1)*16/n0),P=[a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p,a[2]+(b[2]-a[2])*p+.035],Q=[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q+.035];quad('atlas',c,[P[0],P[1],P[2]-dz],[Q[0],Q[1],Q[2]-dz],Q,P,auv('fleco',0,(q-p)*n0/16),mul(ton,1.12))}}
  /* canto de los hastiales: una hilera de tejas */
  const u=COL*.12,w=COL*.5,h=H/FIL;quad('roof',c,D,A,a,d,[[u,v0+h],[u,v0],[w,v0],[w,v0+h]],mul(ton,1.02));quad('roof',c,B,C,cc,b,[[u,v0],[u,v0+h],[w,v0+h],[w,v0]],mul(ton,1.02))}
const le=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
/* casa de planta cuadrangular p = [SO,SE,NE,NO]; caras 0 sur, 1 este, 2 norte, 3 oeste */
export function casa(h){const p=h.r?[[h.r[0],h.r[1]],[h.r[2],h.r[1]],[h.r[2],h.r[3]],[h.r[0],h.r[3]]]:h.p,c=h.c||2,k=h.m||'plaster',ton=typeof h.t=='string'?TN[h.t]:h.t||TN.cal,op=h.op||{},L=i=>Math.hypot(p[(i+1)%4][0]-p[i][0],p[(i+1)%4][1]-p[i][1]),o={du:h.du||((p[0][0]*7.3+p[0][1]*3.1)%12),dv:h.dv||((p[1][0]*2.7)%12),pie:h.pie};
  const ov=h.ov===undefined?.34:h.ov,og=.12,tj=h.tj||TEJ,z0=h.z0===undefined?-1:h.z0;let tope=[];
  if(h.plano){for(let i=0;i<4;i++)tope[i]=h.topes&&h.topes[i]||[[0,h.e],[L(i),h.e]]}
  else{const d=h.dir||0,rk=h.rk===undefined?.5:h.rk,e0=h.e0??h.e,e1=h.e1??h.e,r=h.r2;
    /* d=0: aleros en caras 0 (e0) y 2 (e1). d=1: aleros en caras 1 (e0) y 3 (e1) */
    const A=d,B=d+1,C=(d+2)%4,D=(d+3)%4;
    tope[A]=rk<=0?[[0,r],[L(A),r]]:[[0,e0],[L(A),e0]];tope[C]=rk>=1?[[0,r],[L(C),r]]:[[0,e1],[L(C),e1]];
    tope[B]=rk<=0?[[0,r],[L(B),e1]]:rk>=1?[[0,e0],[L(B),r]]:[[0,e0],[rk*L(B),r],[L(B),e1]];
    tope[D]=rk<=0?[[0,e1],[L(D),r]]:rk>=1?[[0,r],[L(D),e0]]:[[0,e1],[(1-rk)*L(D),r],[L(D),e0]];
    const pA=p[A],pB=p[B],pC=p[C],pD=p[D],R1=le(pB,pC,rk),R0=le(pA,pD,rk); // cumbrera de R0 a R1
    const ext=(a,b,m)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[a[0]-(b[0]-a[0])/l*m,a[1]-(b[1]-a[1])/l*m]};
    const fal=(a,b,ra,rb,e)=>{ // alero a->b, cumbrera ra (sobre a), rb (sobre b)
      const ha=Math.hypot(ra[0]-a[0],ra[1]-a[1]),hb=Math.hypot(rb[0]-b[0],rb[1]-b[1]),sl=(r-e)/ha,sl2=(r-e)/hb;let a2=ext(a,ra,ov),b2=ext(b,rb,ov);const a3=ext(a2,b2,og),b3=ext(b2,a2,og),r3=ext(ra,rb,og),s3=ext(rb,ra,og);const up=.05;
      faldon(c,[...a3,e-sl*ov+up],[...b3,e-sl2*ov+up],[...s3,r+up],[...r3,r+up],tj)};
    if(rk>0)fal(pA,pB,R0,R1,e0);if(rk<1)fal(pC,pD,R1,R0,e1);
    if(rk>0&&rk<1){const a=ext(R0,R1,og),b=ext(R1,R0,og),s=V.uni(V.sub([...b,0],[...a,0])),n=[-s[1]*.13,s[0]*.13],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(const g of[1,-1]){const q=[[a[0]+n[0]*g,a[1]+n[1]*g,r+.045],[b[0]+n[0]*g,b[1]+n[1]*g,r+.045],[...b,r+.15],[...a,r+.15]],u=g>0?[[COL*3.1,0],[COL*3.1,l/FIL],[COL*3.5,l/FIL],[COL*3.5,0]]:[[COL*3.9,0],[COL*3.9,l/FIL],[COL*3.5,l/FIL],[COL*3.5,0]];g>0?quad('roof',c,q[1],q[0],q[3],q[2],[u[1],u[0],u[3],u[2]],tj):quad('roof',c,...q,u,tj)}}
  }
  const zz=Array.isArray(z0)&&z0.length==4?z0:null,cm=h.cm||{};
  for(let i=0;i<4;i++){if(h.sin&&h.sin.includes(i))continue;const q=h.mc&&h.mc[i];const w=muro(q?q[0]:k,cm[i]||c,p[i],p[(i+1)%4],zz?[zz[i],zz[(i+1)%4]]:z0,tope[i],op[i]||[],q?q[1]:ton,o);
    /* caras que no salen en ninguna foto: ventanas planas, dos triángulos cada una */
    if(!op[i]&&h.ciego!==1&&!h.plano&&w.L>3.4){const ba=Math.max(z0,-2.4)+1.1,al=Math.min(...tope[i].map(t=>t[1]))-.5,np=Math.max(1,Math.floor((al-ba+.6)/3)),nv=Math.max(1,Math.floor(w.L/3.2));for(let a=0;a<np;a++)for(let v=0;v<nv;v++){const s=(v+.5)*w.L/nv,z=ba+a*3,f=Math.abs(Math.sin(s*12.9+z*7.7+p[i][0]*3.1));if(f<.16)continue;const t=['cerrada','v2','v4m','media'][f*40%4|0],hh=t[0]=='v'?1:1.45;quad('atlas',cm[i]||c,w.at(s-.42,z,.015),w.at(s+.42,z,.015),w.at(s+.42,z+hh,.015),w.at(s-.42,z+hh,.015),auv(t),[.82,.8,.78])}}}
  if(h.plano&&h.azotea!==0){const e=h.az||h.e-.55;quad('brick',c,[...p[0],e],[...p[1],e],[...p[2],e],[...p[3],e],p.map(q=>[q[1]/3.1,q[0]/3.1]),[.92,.84,.76]);if(h.remate){for(let i=0;i<4;i++){const a=p[i],b=p[(i+1)%4],l=L(i),s=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=[s[1],-s[0]],f=(t,m,z)=>[a[0]+s[0]*t+n[0]*m,a[1]+s[1]*t+n[1]*m,z],z=h.e-.5,g=[[0,0],[.3,0],[.3,.02],[0,.02]];quad(k,c,f(-.25,.0,z-.12),f(l+.25,.0,z-.12),f(l+.25,.25,z+.06),f(-.25,.25,z+.06),g,mul(ton,.66));quad(k,c,f(-.25,.25,z+.06),f(l+.25,.25,z+.06),f(l+.25,.25,z+.16),f(-.25,.25,z+.16),g,mul(ton,1.06));quad(k,c,f(-.25,.25,z+.16),f(l+.25,.25,z+.16),f(l+.25,0,z+.2),f(-.25,0,z+.2),g,mul(ton,1.1))}}}
  (h.chi||[]).forEach(([x,y,z,a])=>{caja(k,c,x-.28,y-.28,z,x+.28,y+.28,z+(a||1.3),mul(ton,.92),'B');caja('roof',c,x-.36,y-.36,z+(a||1.3),x+.36,y+.36,z+(a||1.3)+.08,[.8,.8,.8])})}
/* fila de huecos iguales */
const fila=(n,u0,u1,z,w,h,t,o={})=>Array.from({length:n},(_,i)=>({u:n==1?(u0+u1)/2:u0+(u1-u0)*i/(n-1),z,w,h,t:Array.isArray(t)?t[i%t.length]:t,...o}));
/* cuerpo volado de madera o de tabiques */
function volado(c,x0,y0,z0,x1,y1,z1,caras,techo){const f={S:[[x0,y0],[x1,y0]],E:[[x1,y0],[x1,y1]],N:[[x1,y1],[x0,y1]],O:[[x0,y1],[x0,y0]]};
  for(const k in caras){const[a,b]=f[k],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/3.6));const[t,co]=caras[k];if(t=='plaster'){muro('plaster',c,a,b,z0,[[0,z1],[L,z1]],co.op||[],co.t||TN.cal);continue}for(let i=0;i<n;i++){const p=le(a,b,i/n),q=le(a,b,(i+1)/n);quad('atlas',c,[...p,z0],[...q,z0],[...q,z1],[...p,z1],auv(t),co||[1,1,1])}}
  quad('wood2',c,[x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0],[[0,(y1-y0)/1.3],[(x1-x0)/1.3,(y1-y0)/1.3],[(x1-x0)/1.3,0],[0,0]],[.5,.45,.4]);if(techo)quad('roof',c,[x0-.2,y0-.2,z1],[x1+.1,y0-.2,z1+techo],[x1+.1,y1+.2,z1+techo],[x0-.2,y1+.2,z1],[[0,0],[0,1.9/FIL],[(y1-y0)/5.98,1.9/FIL],[(y1-y0)/5.98,0]],TEJ);else quad('brick',c,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[[0,0],[.4,0],[.4,1],[0,1]],[.85,.78,.7])}
export function palo(c,x,y,z0,z1,w=.11,col=[.62,.54,.44]){caja('wood',c,x-w,y-w,z0,x+w,y+w,z1,col,'B')}
export function pueblo(){const g=new T.Group(),zr=x=>rasante(x)+ACERA,f=fila;const H='hierro',Ma='madera';
  /* ================= LA VILA, al sur de la calle ================= */
  // muralla de sillería junto al estribo, con el balcón desde el que se hizo la foto 5
  casa({p:[[-31,-11],[-26.7,-11],[-27.6,-4.5],[-31,-4.5]],m:'ashlar',t:[.94,.9,.84],z0:-7.5,pie:-6,dir:1,rk:1,e0:7.5,r2:8.5,c:1,cm:{2:2},ov:.18,op:{1:[{u:3.9,z:3.6,w:1.15,h:2.3,t:'balcon',bal:{v:.55},c:2},{u:1.9,z:-2.6,w:.7,h:1,t:'reja',c:2}],2:[{u:1.7,z:zr(-29)+.0,w:1.2,h:2.3,t:'portal'},{u:1.7,z:4,w:1,h:2,t:'cerrada',bal:{}}]}});
  // casa estrecha con galerías de madera
  casa({p:[[-33.5,-15.9],[-26.3,-15.9],[-26.72,-11],[-33.5,-11]],t:'crema',z0:-7,pie:-5,dir:1,rk:1,e0:8.8,r2:10.6,c:1,chi:[[-31,-12.4,9.6,1.7]],op:{1:[{u:2.5,z:5.0,w:3.6,h:2.5,t:'hueco',bal:{t:Ma,v:.5,m:.1}},{u:2.5,z:1.6,w:3.4,h:2.3,t:'galM',bal:{t:Ma,v:.5,m:.1}},{u:1.5,z:-2.6,w:1,h:2.6,t:'balcon'},{u:3.7,z:-1.9,w:.8,h:1.1,t:'v4m'}]}});
  // casa larga de ventanas pequeñas en arco
  casa({p:[[-33.5,-34],[-24.3,-34],[-26.3,-15.9],[-34,-15.9]],t:'ocre',z0:-5.5,pie:-3.4,dir:1,e0:6.6,e1:6.6,r2:8.9,c:1,op:{1:[...f(6,2,16.4,4.1,.72,1.25,'v4',{arco:1}),...f(6,2,16.4,.9,.72,1.25,'reja',{arco:1}),{u:5,z:-3,w:1.3,h:2.1,t:'tablas'}],0:f(2,2.5,6.5,3.6,.9,1.3,'v2')}});
  // casa alta de detrás
  casa({r:[-42,-10.7,-31,-4.5],t:'ocre',z0:-1.2,dir:0,e0:13.2,e1:13.2,r2:15.2,c:1,cm:{2:2},chi:[[-33,-8,14.6,1.6],[-39,-7,14.8,1.5]],op:{0:[...f(3,2.2,8.8,10.2,.95,1.5,['cerrada','cristal']),...f(3,2.2,8.8,7,.95,1.7,'cerrada')],1:[{u:3.1,z:11.2,w:.8,h:1.1,t:'v4m'}],2:[...f(3,1.8,9.2,9.6,1,2.1,['cerrada','balcon'],{bal:{}}),...f(3,1.8,9.2,6.3,1,2.2,['balcon','cerrada'],{bal:{}}),...f(3,1.8,9.2,3.2,1,2.2,'balcon',{bal:{}}),{u:1.8,z:zr(-33),w:1.3,h:2.5,t:'portal'},{u:5.5,z:zr(-37)-.02,w:2.1,h:2.6,t:'cochera',tol:1},{u:9.2,z:zr(-40),w:1.2,h:2.4,t:'portal'}]}});
  casa({r:[-42,-17.5,-33.5,-10.7],t:'gris',z0:-3,dir:0,rk:1,e0:7.6,r2:9.6,c:2,op:{0:f(3,1.6,6.9,4.6,.8,1.2,'v2')}});
  // casas que siguen hacia el sur (foto Bivaldi, izquierda)
  casa({p:[[-36,-50],[-22.7,-50],[-23.2,-41.6],[-36,-41.6]],t:'cal',z0:-4,pie:-1.8,dir:0,e:7.9,r2:9.9,c:1,chi:[[-27,-46.6,9.4,1.5]],op:{1:[{u:4.2,z:1.2,w:5.6,h:2.3,t:'galM',bal:{t:Ma,v:.7,m:.2}},...f(3,1.5,6.9,5,.95,1.6,['cerrada','cristal']),{u:2.2,z:-1.7,w:1.1,h:2.2,t:'tablas'},{u:5.6,z:-1.2,w:1.2,h:1.2,t:'v4m'}],0:[...f(3,3,11,5,1,1.6,'cerrada'),...f(2,8,11,1.6,1,1.6,'v2')],2:f(3,2,10,4.8,1,1.6,'v2')}});
  casa({p:[[-38,-62],[-24.6,-62],[-24.2,-50.6],[-38,-50.6]],m:'brick',t:[.95,.9,.86],z0:-4,pie:-1,dir:0,e:4,r2:6.6,c:1,op:{1:[{u:3,z:.6,w:.9,h:1.2,t:'v4m'},{u:8.2,z:.6,w:.9,h:1.2,t:'v2'},{u:5.7,z:3.9,w:.7,h:.8,t:'v4m'},{u:5.6,z:-.9,w:1.2,h:2.1,t:'tablas'}],0:f(3,2.5,11,.8,.9,1.2,'v2')}});
  casa({p:[[-44,-86],[-31.5,-86],[-29,-70],[-44,-70]],t:'pardo',z0:-3,pie:-1,dir:1,e:4.6,r2:6.4,c:2,op:{1:[...f(4,2,13,1.4,.9,1.3,['v2','v4m'])]}});
  // calle de la Vila hacia la plaza
  casa({r:[-54.5,-15,-42,-4.55],t:'cal',z0:-1.5,dir:0,e0:9.8,e1:9.8,r2:12,c:2,op:{2:[...f(4,1.7,10.8,6.3,1,2.1,['cerrada','balcon'],{bal:{}}),...f(4,1.7,10.8,3.1,1.05,2.3,['balcon','persiana'],{bal:{}}),{u:1.7,z:zr(-43),w:1.3,h:2.5,t:'portal'},{u:5,z:zr(-47),w:2,h:2.6,t:'cochera',tol:1},{u:8.2,z:zr(-50),w:1.2,h:2.5,t:'portal'},{u:10.8,z:zr(-53)+.7,w:1.1,h:1.8,t:'reja'}],3:[...f(3,2,8.5,6.3,1,2,'cerrada'),...f(3,2,8.5,3,1,2.1,'persiana')]}});
  casa({r:[-76,-16,-63,-1.2],t:'rosa',z0:-1.5,dir:1,e:10.6,r2:12.6,c:2,op:{1:[...f(4,2,12.8,7,1,2.1,['cerrada','balcon'],{bal:{}}),...f(4,2,12.8,3.5,1.05,2.3,'balcon',{bal:{}}),...f(2,2,12.8,-.72,1.25,2.6,'portal'),...f(2,5.6,9.2,-.72,2,2.7,'cochera',{tol:1})]}});
  casa({r:[-76,-1.2,-63,12],t:'crema',z0:-1.5,dir:1,e:11.6,r2:13.4,c:2,op:{1:[...f(4,1.8,11.4,7.6,1,2.1,['balcon','cerrada'],{bal:{}}),...f(4,1.8,11.4,4,1.05,2.3,'cerrada',{bal:{}}),...f(4,1.8,11.4,-.72,1.25,2.6,['portal','cristal'])]}});
  // torre o miramar que asoma al fondo en la foto 6
  casa({r:[-82,6.2,-77.5,10.8],t:'blanco',z0:8,plano:1,e:16.6,c:1,remate:1,op:{1:[...f(2,1.3,3.3,13.6,.9,1.5,'hueco',{arco:1})],0:f(2,1.3,3.3,13.6,.9,1.5,'hueco',{arco:1})}});
  /* ================= LA VILA, al norte de la calle ================= */
  casa({r:[-38,4.75,-27.7,9.9],m:'rubble',t:[.96,.9,.82],z0:-7,pie:-4,dir:0,e:6.2,r2:8.0,c:1,cm:{0:2},mc:{0:['plaster',TN.crema]},chi:[[-29.6,6.2,7.2,1.5]],op:{1:[{u:2.6,z:4.9,w:.7,h:.9,t:'v4m'},{u:1.5,z:1.6,w:.8,h:1.2,t:'v2'},{u:3.8,z:1.6,w:.8,h:1.2,t:'v4'}],0:[{u:2,z:zr(-36),w:1.2,h:2.4,t:'portal'},{u:5,z:zr(-33),w:1.9,h:2.5,t:'cochera',tol:1},{u:8.3,z:zr(-29.5),w:1.1,h:2.3,t:'portal'},...f(3,2,8.3,3.2,1,1.8,['cerrada','balcon'],{bal:{}})]}});
  casa({r:[-38,9.9,-28.6,15.6],t:'cal',z0:-7,pie:-3.8,dir:1,rk:1,e0:3.9,r2:5.6,c:1,op:{1:[...f(2,1.4,4.3,1,.9,1.3,['v4','v2']),{u:2.8,z:-3.2,w:1.1,h:2,t:'tablas'}]}});
  casa({r:[-40,15.6,-29.1,22.6],t:'cal',z0:-7,pie:-3.4,dir:1,e:8.9,r2:10.8,c:1,op:{1:[...f(2,1.8,5.2,6.2,1.1,1.9,'balcon',{bal:{v:.7}}),{u:3.5,z:2.9,w:5,h:2.2,t:'hueco',bal:{t:Ma,v:.8,m:.2}},...f(2,1.8,5.2,-.3,1,1.7,['persiana','cerrada']),{u:3.5,z:-3.2,w:1.2,h:2.1,t:'tablas'}],0:f(2,7,9.5,6.4,.8,1.3,'v2')}});
  casa({r:[-41,22.6,-30.2,30],t:'blanco',z0:-6,pie:-3.2,dir:1,e:8,r2:9.8,c:1,op:{1:[{u:3.7,z:5,w:6,h:2.1,t:'galB',bal:{t:H,v:.6,m:.1}},...f(3,1.3,6.1,1.9,1,1.8,['cerrada','balcon'],{bal:{}}),...f(2,1.8,5.4,-1.3,.9,1.3,'v4m')]}});
  casa({p:[[-42,30],[-31.6,30],[-33.4,44],[-44,44]],m:'brick',t:[.9,.84,.8],z0:-6,pie:-3,dir:1,e:4.3,r2:6.2,c:1,op:{1:[...f(5,2,12,1.4,.8,1.1,'reja'),{u:4.5,z:-2.9,w:2,h:2.5,t:'cochera'}]}});
  casa({p:[[-46,44],[-34.2,44],[-36.6,57],[-48,57]],t:'pardo',z0:-6,pie:-3,dir:1,e:3.4,r2:5.3,c:2,op:{1:f(4,2,11,.3,.9,1.2,['v2','v4m'])}});
  casa({p:[[-52,62],[-40,62],[-43.5,76],[-55,76]],t:'blanco',z0:-5,pie:-2.7,dir:1,e:3.6,r2:5.2,c:1,op:{1:[...f(5,1.6,12.6,1,.9,1.6,'cerrada'),...f(5,1.6,12.6,-2.2,.95,1.7,['v2','tablas'])]}});
  // casas blancas de la otra orilla, donde el río gira (se ven bajo el arco grande en la foto 2)
  casa({r:[-37,121,-27,130],t:'blanco',z0:-6,pie:-3.8,dir:0,e:1.7,r2:3.3,c:1,op:{0:[...f(4,1.5,8.5,-.6,.9,1.5,'cerrada'),...f(4,1.5,8.5,-3.4,.95,1.8,['tablas','v2'])]}});
  casa({r:[-27,122,-18.5,131],t:'cal',z0:-6,pie:-3.8,dir:0,e:2.6,r2:4.2,c:1,op:{0:[...f(3,1.6,6.9,.2,.9,1.5,['cerrada','cristal']),...f(3,1.6,6.9,-3.2,.95,1.9,['portal','v2'])]}});
  casa({r:[-18.5,121,-8,130],t:'blanco',z0:-6,pie:-3.8,dir:0,e:.7,r2:2.3,c:1,op:{0:f(4,1.6,8.9,-2.6,1,1.6,['v2','tablas'])}});
  casa({r:[-54,4.75,-38,14.5],t:'ocre',z0:-1.5,dir:0,e:9.2,r2:11.2,c:2,chi:[[-45,9,10.6,1.6]],op:{0:[...f(5,1.7,14.3,5.9,1,2.1,['balcon','cerrada'],{bal:{}}),...f(5,1.7,14.3,2.9,1.05,2.2,['cerrada','balcon','persiana'],{bal:{}}),...f(3,1.7,14.3,zr(-46)-.05,1.25,2.45,'portal'),...f(2,4.9,11.1,zr(-46)-.05,2,2.5,'cochera',{tol:1})],3:f(3,2,7.8,5.8,1,2,'cerrada')}});
  casa({r:[-60,14.5,-42,30],t:'gris',z0:-2,dir:1,e:7,r2:9.2,c:2});
  /* ================= EL ARRABAL, al sur ================= */
  // casa colgada sobre el río, pegada al pretil
  casa({r:[17.05,-9.4,19.95,-4.35],m:'plaster',t:'pardo',z0:-8,pie:-1.2,dir:0,rk:0,e1:7.9,r2:9.5,c:1,ov:.2,op:{3:[{u:1.5,z:5.6,w:.9,h:1.1,t:'v2'},{u:3.6,z:5.7,w:1,h:1.3,t:'hueco'}],0:[{u:1.5,z:6.3,w:1,h:1.3,t:'v4m'}]}});
  volado(1,15.5,-8.5,2.25,17.1,-4.45,4.95,{O:['plaster',{t:TN.blanco,op:[{u:1.5,z:2.6,w:.8,h:1.9,t:'tablas'}]}],S:['galM',[1,1,1]],N:['galM',[.95,.9,.85]]},.35);
  volado(1,15.6,-8.3,-.75,17.1,-4.45,2.1,{O:['galB',[1,.97,.9]],S:['galB',[1.02,1,.95]],N:['galB',[1,1,.96]]},.12);
  for(const y of[-8,-6.2,-4.8]){const a=[15.9,y,-.8],b=[17.2,y,-2.3];quad('wood',1,[a[0],y-.07,a[2]],[b[0],y-.07,b[2]],[b[0],y-.07,b[2]+.2],[a[0]+.2,y-.07,a[2]],[[0,0],[0,1.3],[.13,1.3],[.13,0]],[.6,.5,.42]);quad('wood',1,[b[0],y+.07,b[2]],[a[0],y+.07,a[2]],[a[0]+.2,y+.07,a[2]],[b[0],y+.07,b[2]+.2],[[0,0],[0,1.3],[.13,1.3],[.13,0]],[.6,.5,.42]);quad('wood',1,[b[0],y-.07,b[2]],[a[0],y-.07,a[2]],[a[0],y+.07,a[2]],[b[0],y+.07,b[2]],[[0,0],[0,1.3],[.1,1.3],[.1,0]],[.4,.34,.28])}
  // casa alta de la esquina
  casa({p:[[20.5,-12.2],[27,-12.2],[27,-4.75],[19.9,-4.35]],t:'pardo',z0:-8,pie:-1,dir:0,rk:.74,e0:9.6,e1:9.3,r2:11.4,c:1,chi:[[24,-8.4,10.6,1.9]],op:{3:[...f(3,1.5,6.4,7.3,.72,1,['v2','v4m']),...f(3,1.5,6.4,4.2,.75,1.15,['v4','v2']),...f(3,1.5,6.4,1.1,.75,1.15,['v2','v4m']),...f(2,2.6,6.2,-2.2,.7,1,'reja')],2:[...f(2,2,5,6.2,1,2,['cerrada','balcon'],{bal:{}}),...f(2,2,5,2.9,1,2.1,['balcon','cerrada'],{bal:{}}),{u:1.9,z:zr(25),w:1.2,h:2.5,t:'portal'},{u:4.9,z:zr(22),w:2,h:2.6,t:'cochera',tol:1}]}});
  casa({p:[[21.6,-19],[28,-19],[27,-12.2],[20.5,-12.2]],t:'cal',z0:-8,pie:-3.6,dir:1,e:9.1,r2:10.9,c:1,op:{3:[{u:3.4,z:6.1,w:4.6,h:2.1,t:'hueco',bal:{t:Ma,v:.7,m:.2}},{u:3.4,z:-3.5,w:1.1,h:2,t:'tablas'}]}});
  // galerías de madera voladas sobre la orilla (fotos 1 y 4)
  volado(1,18.7,-18.2,2.5,21.6,-12.8,5.1,{O:['galM',[.9,.85,.8]],S:['galM',[.95,.9,.85]],N:['galM',[.8,.76,.7]]},.5);volado(1,19,-17.6,-.4,21.6,-13.2,2.3,{O:['galB',[.92,.88,.8]],S:['galM',[.9,.86,.8]],N:['galM',[.8,.76,.7]]});
  for(const y of[-17.4,-15.4,-13.4])palo(1,19.15,y,suelo(19.15,y)-.3,-.4,.1);
  casa({p:[[22.8,-26.4],[30,-26.4],[28,-19],[21.6,-19]],t:'blanco',z0:-7,pie:-3.3,dir:1,e:7.1,r2:8.9,c:1,op:{3:[...f(2,2,5.4,4.3,1.1,2.1,'balcon',{bal:{v:.75}}),{u:3.7,z:.9,w:5.6,h:2.1,t:'galB',bal:{t:Ma,v:.7,m:.1}},...f(2,2,5.4,-1.9,.9,1.3,'v4m')]}});
  casa({p:[[26.2,-34],[33.5,-34],[30,-26.4],[22.8,-26.4]],m:'brick',t:[.96,.9,.86],z0:-7,pie:-3.2,dir:0,e:7.4,r2:9.4,c:1,op:{3:[...f(2,2,5.6,5,.9,1.3,'v2'),...f(2,2,5.6,1.7,.9,1.3,['v4m','v2']),{u:3.9,z:-3.1,w:1.2,h:2.1,t:'tablas'}]}});
  // almacén largo de ventanas pequeñas
  casa({p:[[31.6,-62],[42,-62],[36.8,-34],[26.4,-34]],t:'pardo',z0:-6.5,pie:-3,dir:1,e:5.7,r2:8.1,c:1,op:{3:[...f(8,2.5,26,3.3,.8,1.35,'reja',{arco:1}),...f(3,6,22,-.2,.8,1.1,'v4m')],0:f(2,3,7.5,3,.8,1.3,'reja',{arco:1})}});
  casa({r:[29.5,-20.5,36,-14],t:'cal',z0:4,dir:1,e:12.7,r2:14,c:1,op:{3:f(2,1.8,4.8,9.6,.95,1.5,'v2'),0:f(1,2.5,2.5,9.6,.95,1.5,'cerrada')}});
  casa({p:[[38.4,-86],[50,-86],[44,-64.5],[32.4,-64.5]],m:'brick',t:[.92,.86,.82],z0:-6,pie:-2.6,dir:1,e:4,r2:6.2,c:2,op:{3:f(6,2.5,19,.8,1,1.3,'reja')}});
  // frente de la calle, acera sur
  casa({p:[[27,-14],[33.5,-14],[33.5,-5.55],[27,-4.75]],t:'rosa',z0:-3,dir:0,e:8.2,r2:10.2,c:2,op:{2:[...f(2,1.8,4.7,5,1,2,'cerrada',{bal:{}}),...f(2,1.8,4.7,1.7,1,2.2,'balcon',{bal:{}}),{u:1.8,z:zr(31.5),w:1.2,h:2.4,t:'portal'},{u:4.7,z:zr(28.8)+.5,w:1,h:1.6,t:'reja'}]}});
  casa({p:[[33.5,-16],[40,-16],[40,-6.55],[33.5,-5.55]],t:'crema',z0:-3.2,dir:0,e:9.8,r2:11.8,c:2,op:{2:[...f(2,1.8,4.7,6,1,2.1,'balcon',{bal:{}}),...f(2,1.8,4.7,2.4,1,2.3,'persiana',{bal:{}}),{u:1.8,z:zr(38.3),w:1.2,h:2.5,t:'portal'},{u:4.6,z:zr(35),w:2,h:2.6,t:'cochera',tol:1}]}});
  casa({p:[[40,-16],[47.5,-16],[47.5,-7.65],[40,-6.55]],t:'cal',z0:-3.4,dir:0,e:6.8,r2:8.8,c:2,op:{2:[...f(3,1.4,6.2,3.1,.95,1.9,['cerrada','balcon'],{bal:{}}),...f(2,1.7,5.9,zr(44),1.3,2.4,['portal','cochera'])]}});
  casa({p:[[47.5,-18],[56.5,-18],[56.5,-8.9],[47.5,-7.65]],t:'azul',z0:-3.6,dir:0,e:8.6,r2:10.6,c:2,op:{2:[...f(3,1.6,7.4,4.9,1,2,'cerrada',{bal:{}}),...f(3,1.6,7.4,1.3,1,2.2,'balcon',{bal:{}}),...f(3,1.6,7.4,zr(52),1.25,2.4,['cochera','portal'])],1:f(3,1.8,7.3,4.6,1,1.9,'cerrada')}});
  /* ================= EL ARRABAL, al norte ================= */
  // tienda de la esquina con toldo y portón negro
  casa({r:[20.4,4.55,22.2,8.6],t:'blanco',z0:-7,pie:-1,plano:1,e:2.35,az:2.1,c:1,op:{3:[{u:2.6,z:rasante(20)+.1,w:2.2,h:2.1,t:'hueco',tol:1},{u:.8,z:rasante(20)+1,w:.7,h:1,t:'v4'}],0:[{u:.9,z:rasante(21)+.13,w:1,h:2.2,t:'tablas'}]}});
  casa({r:[22.2,4.5,26.2,10.9],m:'rubble',t:[1.0,.95,.87],z0:-6,pie:-1,dir:0,e0:7.4,e1:6.7,r2:8.9,rk:.45,c:1,mc:{0:['plaster',TN.crema],3:['plaster',TN.ocre]},op:{3:[{u:1.6,z:4.3,w:.85,h:1,t:'v4m'},{u:3.1,z:4.3,w:.6,h:.9,t:'v4'},{u:1.9,z:1.0,w:1.1,h:2,t:'cerrada'},{u:5.1,z:5.4,w:.55,h:.9,t:'v4m'}],0:[{u:1.3,z:zr(23.5),w:1.6,h:2.7,t:'cochera',k:[.45,.43,.42]},{u:3.2,z:zr(25.4),w:1,h:2.3,t:'portal'},...f(2,1.2,3.1,3.2,.9,1.7,'cerrada')]}});
  casa({r:[26.2,4.25,33,11.2],m:'rubble',t:[1,.95,.88],z0:-4,dir:0,e0:10,e1:9.5,r2:11.4,rk:.42,c:1,mc:{0:['plaster',TN.ocre]},op:{3:[{u:4.6,z:8.8,w:.7,h:.9,t:'v4m'}],0:[...f(2,1.7,5,6.4,1,2,['cerrada','balcon'],{bal:{}}),...f(2,1.7,5,3,1,2.1,['balcon','cerrada'],{bal:{}}),{u:1.7,z:zr(28),w:1.2,h:2.5,t:'portal'},{u:4.9,z:zr(31),w:1.9,h:2.6,t:'cochera',tol:1}]}});
  // casa alta de balcones
  casa({r:[33,4.1,41,14],t:'cal',z0:-4,plano:1,e:13.6,remate:1,c:1,op:{0:[...[9.2,5.9,2.4].flatMap(z=>f(3,1.5,6.5,z,1.05,2.3,['balcon','cerrada'],{bal:{v:.7}})),{u:1.5,z:zr(34.5),w:1.3,h:2.6,t:'portal'},{u:4.6,z:zr(37.5),w:2.2,h:2.7,t:'cochera',tol:1},{u:7,z:zr(40),w:1,h:2.5,t:'portal'}],3:f(2,3,7,10.4,.8,1.2,'v4')}});
  casa({r:[41,3.8,50,13],t:'rosa',z0:-4,dir:0,e:8.4,r2:10.4,c:2,op:{0:[...f(3,1.7,7.3,4.9,1,2,'cerrada',{bal:{}}),...f(3,1.7,7.3,1.5,1,2.2,['balcon','persiana'],{bal:{}}),...f(3,1.7,7.3,zr(45.5)-.04,1.25,2.5,['portal','cochera'])]}});
  casa({r:[50,3.4,60,12],t:'crema',z0:-4,dir:0,e:7,r2:9,c:2,op:{0:[...f(4,1.5,8.5,3.1,1,1.9,['cerrada','balcon'],{bal:{}}),...f(4,1.5,8.5,zr(55)-.04,1.2,2.4,['portal','tablas'])],1:f(3,1.6,7,3,1,1.8,'cerrada')}});
  // fábrica de chocolates El Puente
  {const X=23.2,z5=(y,z,w,h,t)=>({u:25.5-y,z,w,h,t:t||'hueco',alf:0}),op=[];
   for(const[y,z]of[[21.4,9.6],[20.0,9.6],[21.5,6.3],[20.0,6.3],[17.1,10.3],[16.1,10.2],[14.9,10.1],[14,9.9],[12.9,9.8],[17.7,6.3],[16.5,6.4]])op.push(z5(y,z-.28,.5,.55));
   for(const[y,z]of[[17.8,12.9],[14.5,13],[13.3,12.9]])op.push(z5(y,z-.3,.75,1.1,'v4'));
   casa({r:[X,11.25,44,25.5],t:'blanco',z0:-7,pie:-2,plano:1,e:15.4,az:10.2,c:1,cm:{0:2,1:3,2:2},topes:{3:[[0,11.1],[4.4,12.3],[4.4,15.4],[14.25,15.4]],2:[[0,11.1],[20.8,11.1]],1:[[0,11.1],[14.25,11.1]],0:[[0,15.4],[20.8,15.4]]},op:{3:op}});
   caja('brick',1,X+.1,20.4,11,X+1.1,21.4,17.2,[.9,.85,.8],'B');
   const q=[[X-.03,25.15],[X-.03,18.95]];quad('choco',1,[q[0][0],q[0][1],6.8],[q[1][0],q[1][1],6.8],[q[1][0],q[1][1],11.3],[q[0][0],q[0][1],11.3],[[0,0],[1,0],[1,1],[0,1]],[1,1,1])}
  // nave gris larga que la sigue
  casa({r:[22.4,25.5,37,48],t:'gris',z0:-6,pie:-4,plano:1,e:11.6,az:10.9,c:1,cm:{1:3},topes:{3:[[0,12.6],[22.5,11.1]]},op:{}});
  // casa baja del río con el rótulo borrado
  {const p=[[12.3,25],[19,25],[17.6,47],[10.7,47]];casa({p,m:'rubble',t:[1.08,1.02,.94],z0:-8.4,pie:-7,dir:1,e0:3.9,e1:3.35,r2:6.2,rk:.45,c:1,op:{3:[...f(5,2.6,20,-.9,.95,1.35,['v2','hueco','v4m']),...f(3,4,19,1.95,.8,.9,'hueco')]}});
   const a=p[3],b=p[0],L=Math.hypot(a[0]-b[0],a[1]-b[1]),n=[(b[1]-a[1])/L,-(b[0]-a[0])/L],at=(s,z,m)=>[a[0]+(b[0]-a[0])*s/L+n[0]*m,a[1]+(b[1]-a[1])*s/L+n[1]*m,z];
   quad('plaster',1,at(3,.72,.02),at(L-.3,.72,.02),at(L-.3,1.78,.02),at(3,1.78,.02),[[0,.3],[1.6,.3],[1.6,.39],[0,.39]],[.72,.62,.52]);quad('sign2',1,at(L-11.5,.78,.035),at(L-3,.78,.035),at(L-3,1.72,.035),at(L-11.5,1.72,.035),[[0,0],[1,0],[1,1],[0,1]],[1.2,1.2,1.2])}
  casa({r:[12.7,17.4,18.6,25],m:'rubble',t:[1.06,1.0,.92],z0:-8.4,pie:-7,plano:1,e:4.4,az:4.2,c:1,mc:{3:['rubble',[1.1,1.04,.95]]},op:{3:[{u:5.4,z:-.6,w:1.05,h:2,t:'cerrada'},{u:3.2,z:2.9,w:1.4,h:.8,t:'hueco'},{u:1.3,z:.6,w:.8,h:1,t:'v4m'}],0:[{u:2.5,z:2.5,w:.7,h:1,t:'v4'}]}});
  casa({r:[17.4,13.2,22.6,19.4],t:'cal',z0:-2,dir:0,e:4.3,r2:5.5,c:1,op:{3:[{u:1.5,z:1.9,w:.7,h:1,t:'v4m'},{u:3.6,z:1.9,w:.7,h:1,t:'v2'}],0:[{u:2.5,z:.1,w:1,h:2,t:'tablas'}]}});
  // huerto cercado con emparrado, junto al casalici de Sant Bernat
  {const A=[13.0,17.4],B=[17.5,3.5],L=Math.hypot(B[0]-A[0],B[1]-A[1]);muro('rubble',1,A,B,-8.4,[[0,1.0],[L,.55]],[],[.96,.9,.82],{pie:-7});muro('rubble',1,[17.9,3.5],[13.4,17.4],-.9,[[0,.55],[L,1.0]],[],[.9,.84,.76]);quad('slabs',1,[A[0],A[1],1.02],[B[0],B[1],.57],[B[0]+.4,B[1],.57],[A[0]+.4,A[1],1.02],[[0,.19],[1.8,.19],[1.8,.41],[0,.41]],[1,.97,.9]);
   quad('liso',2,[13,17.4,-.8],[17.5,3.5,-.95],[22.4,4.5,-.95],[22.6,17.4,-.8],[[0,0],[1,0],[1,1],[0,1]],[.50,.41,.29]);
   for(const[x,y]of[[15.4,14.8],[16.7,10.4],[20,14.2],[20.2,9.4]])palo(2,x,y,-.9,2.5,.09);
   const r=azar(31);for(let i=0;i<46;i++){const u=r(),v=r(),x=15.2+1.4*(1-v)+u*4.6,y=9.2+v*5.8,z=2.45+r()*.45,s=.8+r()*.5,a=r()*6,c=Math.cos(a)*s,d=Math.sin(a)*s,t=(r()-.5)*.9,k=.6+r()*.5;quad('veg',2,[x-c,y-d,z-t*.4],[x+d*.9,y-c*.9,z-.1],[x+c,y+d,z+t*.4],[x-d*.9,y+c*.9,z+.1],vuv('parra'),[k,k,k],[0,0,1],[.2,.2,.2,.2])}
   for(let i=0;i<22;i++){const t=r(),x=A[0]+(B[0]-A[0])*t,y=A[1]+(B[1]-A[1])*t,s=.45+r()*.5,z=.8+r()*.3,k=.55+r()*.4;const dx=(B[0]-A[0])/L*s,dy=(B[1]-A[1])/L*s;{const u=vuv(i%3?'mata2':'mata');quad('veg',1,[x-dx-.12,y-dy-.1,z-s*1.3],[x+dx-.12,y+dy-.1,z-s*1.3],[x+dx,y+dy,z+s*.35],[x-dx,y-dy,z+s*.35],[u[2],u[3],u[0],u[1]],[k,k,k],[-.6,-.2,.7],[.3,.3,0,0])}}}
  // barandilla de hierro entre el pretil y la tienda
  {const a=[17.2,3.28],b=[20.4,4.5],L=Math.hypot(b[0]-a[0],b[1]-a[1]),z=rasante(18.5)+ACERA;muro('rubble',1,b,a,-8,[[0,z-.02],[L,z+.05]],[],[.9,.84,.78]);quad('atlas',1,[...a,rasante(17.2)+ACERA],[...b,rasante(20.4)+ACERA],[...b,rasante(20.4)+ACERA+.95],[...a,rasante(17.2)+ACERA+.95],auv('hierro',0,1),[1.3,1.3,1.3])}
  /* ================= detalles de la orilla ================= */
  {const P=[[-21.6,-36],[-20.6,-40.4],[-20.3,-45],[-20.8,-50],[-22,-55]];for(let i=0;i<P.length-1;i++){const[a,b]=[P[i],P[i+1]],za=suelo(...a)-.1,zb=suelo(...b)-.1,n=3;for(let j=0;j<n;j++){const p=le(a,b,j/n),q=le(a,b,(j+1)/n),z=t=>za+(zb-za)*t;quad('atlas',1,[...p,z(j/n)],[...q,z((j+1)/n)],[...q,z((j+1)/n)+1.25],[...p,z(j/n)+1.25],auv('cerca',0,.84),[.95,.95,.95])}}
   const t=(x,y,x2,y2)=>{const z=suelo(x,y),z2=suelo(x2,y2);palo(1,x,y,z-.2,z+2.3,.05);palo(1,x2,y2,z2-.2,z2+2.3,.05);quad('atlas',1,[x,y,z+.62],[x2,y2,z2+.62],[x2,y2,z2+2.2],[x,y,z+2.2],auv('ropa'),[1.1,1.1,1.1])};t(-24.4,-33.5,-23.6,-37.2);t(-22.2,-51.4,-22.6,-55.6)}
  const poste=(x,y,h)=>{const z=suelo(x,y);palo(1,x,y,z-.3,z+h,.13,[.5,.43,.35]);for(const k of[.35,.95,1.55])caja('wood',1,x-.9,y-.05,z+h-k-.06,x+.9,y+.05,z+h-k+.06,[.5,.43,.35]);return[x,y,z+h-.35]};
  const ps=[poste(-18.7,-44,9),poste(-23.4,-78,9)];
  const cable=(a,b,dx)=>{const n=8;for(let i=0;i<n;i++){const f=t=>[a[0]+dx+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t-1.5*4*t*(1-t)],p=f(i/n),q=f((i+1)/n),w=.014;quad('liso',2,[p[0],p[1],p[2]-w],[q[0],q[1],q[2]-w],[q[0],q[1],q[2]+w],[p[0],p[1],p[2]+w],[[0,0],[1,0],[1,1],[0,1]],[.12,.11,.1]);quad('liso',2,[q[0],q[1],q[2]-w],[p[0],p[1],p[2]-w],[p[0],p[1],p[2]+w],[q[0],q[1],q[2]+w],[[0,0],[1,0],[1,1],[0,1]],[.12,.11,.1])}};
  for(const d of[-.8,.8]){cable(ps[1],ps[0],d)}

  const n1=cerrar(g,'casas');
  /* ================= fondo: manzanas de la foto aérea, sin detalle ================= */
  const b=new T.Group(),r=azar(99),tn=['cal','ocre','crema','gris','rosa','pardo'],bl=(x0,y0,x1,y1,nx,ny,z,e0,e1)=>{for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const w=(x1-x0)/nx,h=(y1-y0)/ny,a=x0+i*w,c=y0+j*h,e=e0+r()*(e1-e0),d=r()<.5?0:1;if(r()<.08)continue;casa({r:[a,c,a+w-.02,c+h-.02],t:tn[r()*6|0],z0:z,dir:d,e,r2:e+(d?w:h)*.17+.3,c:3,ov:.2,tj:mul(TEJ,.85+r()*.3)})}};
  bl(-120,-60,-64,-18,5,4,-2,6,11);bl(-120,14,-64,58,5,4,-2,6,11);bl(-62,32,-46,58,1,2,-2.5,4,7);bl(-58,-60,-43,-19,1,4,-2,5,9);bl(-120,-16,-84,12,3,3,-2,8,12);
  bl(-116,-100,-44,-66,6,3,-2,4,7);bl(-120,61,-58,78,5,2,-3,4,7);bl(-6,118,40,140,4,2,-4,3,6);
  bl(39,-62,57,-20,2,4,-4,5,9);bl(40,26,62,48,2,2,-4,4,8);bl(26,52,60,74,3,2,-4,4,7);bl(46,14,60,25,1,1,-4,6,8);
  bl(84,-22,98,-4,1,2,-3.4,3.6,5.5);bl(78,14,110,42,3,2,-3.6,4,7);bl(66,-70,110,-34,4,2,-4,4,7);bl(100,-4,122,12,2,1,-3.6,3.6,5);
  // torre de Sant Joan, al fondo de la foto 7
  casa({r:[148,-18,151.6,-14.4],t:'cal',z0:-3,plano:1,e:14.6,remate:1,c:1,op:{3:[{u:1.8,z:10.6,w:1.1,h:2.2,t:'hueco',arco:1}],0:[{u:1.8,z:10.6,w:1.1,h:2.2,t:'hueco',arco:1}]}});casa({r:[148.8,-17.2,150.8,-15.2],t:'cal',z0:14,plano:1,e:17.4,remate:1,c:1,op:{3:[{u:1,z:15,w:.6,h:1.2,t:'hueco',arco:1}]}});casa({r:[151.6,-24,172,-10],t:'ocre',z0:-3,dir:0,e:7.5,r2:10.5,c:2});
  const n2=cerrar(b,'fondo');g.add(b);return{grupo:g,fondo:b,n1,n2}}
