/* El puente de Sant Bernat hacia 1920 */
import * as T from 'three';
import * as M from './medidas.js';
import {quad,cara,cerrar,caja,MET,tex,efectos,vuv,azar,U,LOSA} from './malla.js';
const {pretil,imposta,rasante,ACERA,FONDO,GRANDE:G,CHICO:C}=M;
const est=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
/* puntos del intradós entre los dos arranques, de oeste a este */
function arcoG(n){const a=Math.acos(Math.sqrt(1-((FONDO-G.cz)/G.r)**2)),p=[];for(let i=0;i<=n;i++){const t=Math.PI-a-(Math.PI-2*a)*i/n;p.push([G.cx+G.r*Math.cos(t),G.cz+G.r*Math.sin(t),-Math.cos(t),-Math.sin(t)])}return p}
function arcoC(n){const p=[];for(const[s,o]of[[0,C.i],[1,C.d]]){const cx=C.x+o.d,cz=C.z-Math.sqrt(o.r**2-o.d**2),t0=s?Math.atan2(C.z-cz,C.x-cx):Math.PI-Math.asin((FONDO-cz)/o.r),t1=s?Math.asin((FONDO-cz)/o.r):Math.atan2(C.z-cz,C.x-cx);for(let i=s?0:0;i<=n;i++){const t=t0+(t1-t0)*i/n;p.push([cx+o.r*Math.cos(t),cz+o.r*Math.sin(t),-Math.cos(t),-Math.sin(t)])}}return p}
export function puente(D){const grupo=new T.Group(),esc={},nT={};grupo.name='puente';
  const X0=-30,X1=20.2,aG=arcoG(26),aC=arcoC(9);
  const TX=[-31,20.2,-9,1.6],uvF=s=>(x,z)=>[s*((x-TX[0])/(TX[1]-TX[0])),(z-TX[2])/(TX[3]-TX[2])];
  /* alzados con los dos arcos: un solo plano recortado */
  const top=est(X1,X0,20).map(x=>[x,imposta(x)]);
  const cont=[[X0,FONDO],...aG.map(p=>[p[0],p[1]]),...aC.filter((p,i)=>i!=10).map(p=>[p[0],p[1]]),[X1,FONDO],...top];
  const gA=new T.Group(),gB=new T.Group(),gP=new T.Group(); // arcos y pila · tajamares · pretiles
  const XC=-5.4,ag=x=>G.cz+Math.sqrt(Math.max(0,G.r**2-(x-G.cx)**2)),iz=aG.filter(p=>p[0]<XC-.01).map(p=>[p[0],p[1]]),de=aG.filter(p=>p[0]>XC+.01).map(p=>[p[0],p[1]]),tI=top.filter(p=>p[0]<XC-.01),tD=top.filter(p=>p[0]>XC+.01),chico=aC.filter((p,i)=>i!=10).map(p=>[p[0],p[1]]);
  cara('faceS0',1,[0,-3.4,0],[1,0,0],[0,0,1],[[X0,FONDO],...iz,[XC,ag(XC)],[XC,imposta(XC)],...tI],[],(x,z)=>[(x+31)/25.6,(z+9)/10.6]);
  cara('faceS1',1,[0,-3.4,0],[1,0,0],[0,0,1],[[XC,ag(XC)],...de,...chico,[X1,FONDO],...tD,[XC,imposta(XC)]],[],(x,z)=>[(x-XC)/25.6,(z+9)/10.6]);
  cara('faceN',2,[0,3.4,0],[-1,0,0],[0,0,1],cont.map(([x,z])=>[-x,z]),[],(s,z)=>uvF(1)(-s,z));
  /* bóvedas */
  for(const a of[aG,aC]){let L=0;for(let i=0;i<a.length-1;i++){const p=a[i],q=a[i+1],d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<1e-4)continue;const k=.72;quad('ashlar',1,[p[0],-3.4,p[1]],[p[0],3.4,p[1]],[q[0],3.4,q[1]],[q[0],-3.4,q[1]],[[-3.4/6.5,L/6.5],[3.4/6.5,L/6.5],[3.4/6.5,(L+d)/6.5],[-3.4/6.5,(L+d)/6.5]],[k,k,k],[[p[2],0,p[3]],[p[2],0,p[3]],[q[2],0,q[3]],[q[2],0,q[3]]]);L+=d}}
  nT.fabrica=cerrar(gA,'fabrica');
  /* tajamares: prisma bajo de hiladas, sombrerete escalonado y prisma estrecho que sube hasta el casalici */
  for(const s of[-1,1]){const f=(w,y0,y1)=>[[s*w,s*y0],[0,s*y1],[-s*w,s*y0]].map(p=>s>0?p:p),niv=[[2.55,3.4,5.83,FONDO],[2.55,3.4,5.83,-2.78],[2.12,3.4,5.77,-2.78],[2.12,3.4,5.77,-2.5],[1.70,3.4,5.70,-2.5],[1.70,3.4,5.70,-2.22],[1.285,3.4,5.64,-2.22],[1.285,3.4,5.64,.1]];
    const cer=s<0?1:2;
    for(let i=0;i<niv.length-1;i++){const a=f(...niv[i]),b=f(...niv[i+1]),za=niv[i][3],zb=niv[i+1][3];for(let j=0;j<2;j++){const p=a[j],q=a[j+1],r=b[j+1],t=b[j],L=Math.hypot(q[0]-p[0],q[1]-p[1]);let pts=[[...p,za],[...q,za],[...r,zb],[...t,zb]];
      const llano=Math.abs(za-zb)<1e-6,u0=j?0:-L;if(llano)quad('ashlar2',cer,...pts,[[0,.005],[L/6,.005],[L/6,.08],[0,.08]],[.9,.88,.8]);else quad('ashlar',cer,...pts,[[u0/6.5,za/6.5],[(u0+L)/6.5,za/6.5],[(u0+L)/6.5,zb/6.5],[u0/6.5,zb/6.5]],i==6?[1.02,1,.97]:[.95,.93,.88])}}
    /* lados del prisma alto que asoman junto al pretil */
    for(const e of[-1,1]){const A=[e*1.4,s*3.2],B=[e*1.285,s*3.4];const o=e*s>0?[A,B]:[B,A];quad('ashlar',cer,[...o[0],-1],[...o[1],-1],[...o[1],.1],[...o[0],.1],[[0,0],[.06,0],[.06,.27],[0,.27]])}
    /* lienzo que da a la acera, bajo el zócalo del casalici */
    {const y=s*3.2,a=[1.4,y,-.5],c=[-1.4,y,-.5],d=[-1.4,y,.12],e=[1.4,y,.12];quad('ashlar',1,...(s>0?[c,a,e,d]:[a,c,d,e]),[[.1,.34],[.53,.34],[.53,.435],[.1,.435]],[.80,.76,.68])}}
  nT.tajamares=cerrar(gB,'tajamar');
  /* imposta, pretil y albardilla, a los dos lados y cortados por los casalicis */
  /* cada piedra de la albardilla va suelta, cortada por las juntas de la textura, con su pequeña holgura */
  const junto=x=>Math.abs(Math.abs(x)-1.4)<.005,topa=(x,y)=>junto(x)&&y>3.2?Math.sign(x)*(1.405-(y-3.2)*.598):x; // el pretil muere contra el costado del pedestal, sin hueco ni caras encima
  const rz=azar(77),albardilla=(s,a,b,c)=>{const J=[];for(let k=-5;k<4;k++)for(const j of D.juntas){const x=j+8*k;if(x>a+.25&&x<b-.25)J.push(x)}const X=[a,...J,b],P=[[3.5,-.12],[3.56,-.12],[3.565,-.032],[3.53,0],[3.2,0],[3.02,0],[2.985,-.032],[2.99,-.12],[3.05,-.12]],VV=[.18,.185,.215,.235,.337,.392,.408,.42,.424],SH=[.48,.84,.88,.86,.86,.88,.84,.48];
    for(let i=0;i<X.length-1;i++){const g=.007,x0=X[i]+(i?g:0),x1=X[i+1]-(i<X.length-2?g:0),d0=(rz()-.5)*.016,d1=(rz()-.5)*.016,pega=!i&&junto(a)||i==X.length-2&&junto(b),dy=pega?0:(rz()-.5)*.018,h=(x,d)=>pretil(x)+d,u=x=>x/8;
      for(let k=0;k<8;k++){const A=P[k],B=P[k+1],p=[topa(x0,A[0]),s*(A[0]+dy),h(x0,d0)+A[1]],q=[topa(x1,A[0]),s*(A[0]+dy),h(x1,d1)+A[1]],r=[topa(x1,B[0]),s*(B[0]+dy),h(x1,d1)+B[1]],t=[topa(x0,B[0]),s*(B[0]+dy),h(x0,d0)+B[1]],uv=[[u(p[0]),VV[k]],[u(q[0]),VV[k]],[u(r[0]),VV[k+1]],[u(t[0]),VV[k+1]]],co=[SH[k],SH[k]*.985,SH[k]*.95];s<0?quad('slabs',c,p,q,r,t,uv,co):quad('slabs',c,q,p,t,r,[uv[1],uv[0],uv[3],uv[2]],co)}
      for(const[x,d,e]of[[x0,d0,-1],[x1,d1,1]])cara('slabs',c,[x,s*dy,h(x,d)],[0,e,0],[0,0,1],(junto(x)?[P[4],P[5],P[6],P[7],[3.2,-.12]]:P.slice(1,8)).map(p=>[e*s*p[0],p[1]]),[],(m,n)=>[u(x)-.012*e+n*.05,.2+(Math.abs(m)-3)*.3],()=>[.66,.63,.56])}};
  const tramo=(s,a,b,c)=>{const X=[a,...M.CORTES.filter(x=>x>a+.3&&x<b-.3),b]; // los mismos cortes que la acera: casan sin rendijas
    for(let i=0;i<X.length-1;i++){const x=X[i],y=X[i+1],q=(A,B,mat,v0,v1,col,mu=16)=>{ // A,B = [y,z(x)] inferior y superior vistos desde fuera
        const p=[topa(x,A[0]),s*A[0],A[1](x)],r=[topa(y,A[0]),s*A[0],A[1](y)],t=[topa(y,B[0]),s*B[0],B[1](y)],w=[topa(x,B[0]),s*B[0],B[1](x)],uv=[[x/mu,v0],[y/mu,v0],[y/mu,v1],[x/mu,v1]];
        if(s<0)quad(mat,c,p,r,t,w,uv,col);else quad(mat,c,r,p,w,t,[uv[1],uv[0],uv[3],uv[2]],col)};
      const I=d=>t=>imposta(t)+d,R=d=>t=>pretil(t)+d,S0=t=>rasante(t)+ACERA-.012;
      q([3.4,I(-.07)],[3.57,I(.03)],'slabs',.19,.23,[.62,.58,.52],8);q([3.57,I(.03)],[3.57,I(.19)],'slabs',.22,.31,[1.0,.97,.91],8);q([3.57,I(.19)],[3.5,I(.24)],'slabs',.3,.34,[.84,.83,.72],8);
      q([3.5,I(.24)],[3.5,R(-.12)],'parap',.02,.98,[1,1,1]);q([3.05,R(-.12)],[3.05,S0],'parap',.98,.06,[.99,.98,.96])}
    albardilla(s,a,b,c);
    for(const[x,e]of[[a,-1],[b,1]]){const pe=junto(x),z0=pe?rasante(x)+ACERA-.012:Math.min(imposta(x)+.24,rasante(x)),z1=pretil(x)-.12,ye=pe?3.2:3.5,p=[[x,s*ye,z0],[x,s*3.05,z0],[x,s*3.05,z1],[x,s*ye,z1]];const r=(e*s>0)?[p[1],p[0],p[3],p[2]]:p;quad('parap',c,...r,[[.3,.02],[.328,.02],[.328,.9],[.3,.9]])}};
  tramo(-1,-28.4,-1.4,1);tramo(-1,1.4,17.05,1);tramo(1,-27.8,-1.4,1);tramo(1,1.4,17.2,1);
  /* segundo cordón, solo sobre el arco pequeño */
  for(const s of[-1,1]){const X=est(1.285,17,4),z=x=>-1.91+.09*(x-1.7)/15.3;for(let i=0;i<4;i++){const a=X[i],b=X[i+1],q=(y0,d0,y1,d1,k)=>{const P=[[a,s*y0,z(a)+d0],[b,s*y0,z(b)+d0],[b,s*y1,z(b)+d1],[a,s*y1,z(a)+d1]];if(s>0){P.reverse();P.push(P.shift());P.push(P.shift())}quad('slabs',s<0?1:2,...(s>0?[P[3],P[2],P[1],P[0]].reverse():P),[[a/8,.2],[b/8,.2],[b/8,.25],[a/8,.25]],[k,k*.98,k*.92])};
      if(s<0){q(3.4,-.06,3.5,0,.62);q(3.5,0,3.5,.1,1);q(3.5,.1,3.4,.14,.85)}else{const f=(y0,d0,y1,d1,k)=>quad('slabs',2,[b,y0,z(b)+d0],[a,y0,z(a)+d0],[a,y1,z(a)+d1],[b,y1,z(b)+d1],[[a/8,.2],[b/8,.2],[b/8,.25],[a/8,.25]],[k,k*.98,k*.92]);f(3.4,-.06,3.5,0,.62);f(3.5,0,3.5,.1,1);f(3.5,.1,3.4,.14,.85)}}}
  nT.pretiles=cerrar(gP,'pretil');
  /* hierbas que nacen en la imposta */
  const r=azar(7),gH=new T.Group();for(let i=0;i<86;i++){const s=r()<.72?-1:1,x=-26+r()*41;if(Math.abs(x)<1.9)continue;const t=r(),h=.16+r()*r()*.42,w=h*(1+r()*.5),z=imposta(x)+.2,y=s*(3.55+r()*.02),k=.62+r()*.35,ho=t<.62,cu=t>.38&&ho,uv=vuv(t<.38?'mata':t<.62?'mata2':t<.84?'hierba':'seca');
    /* unas crecen hacia arriba y otras cuelgan de la cornisa */
    for(const a of[-.5,.6]){const dx=Math.cos(a)*w/2,dy=Math.sin(a)*w/2;if(cu)quad('veg',1,[x+dx,y+dy+s*.10,z-h*1.15],[x-dx,y-dy+s*.10,z-h*1.15],[x-dx,y-dy+s*.03,z+.02],[x+dx,y+dy+s*.03,z+.02],[uv[2],uv[3],uv[0],uv[1]],[k,k,k*.95],[0,s*.7,.7],[.25,.25,0,0]);else quad('veg',1,[x-dx,y-dy+s*.05,z-.02],[x+dx,y+dy+s*.05,z-.02],[x+dx,y+dy+s*.14,z+h],[x-dx,y-dy+s*.14,z+h],uv,[k,k,k*.95],[0,s*.6,.8],[0,0,.2,.2])}}
  nT.hierbas=cerrar(gH,'hierba');
  grupo.add(gA,gB,gP,gH);return{grupo,gA,gB,gP,gH,nT}}
/* calzada de adoquín, bordillos y aceras de losa: puente y calles */
export function calles(){const g=new T.Group(),c=1;
  /* semianchos: [calzada, acera hasta] norte y sur */
  const an=(x,s)=>{const b=1.95,k=s>0?[[-62,3.5,4.72],[-30,3.5,4.72],[-27.5,1.95,3.05],[17.4,1.95,3.05],[20,3.1,4.5],[33,3.0,4.1],[41,2.8,3.8],[60,2.3,3.3],[66,7,8],[100,14,15]]:[[-62,3.4,4.52],[-31,3.4,4.52],[-28.2,1.95,3.05],[16.4,1.95,3.05],[19.8,3.1,4.4],[27,3.5,4.8],[33,4.3,5.6],[40,5.3,6.6],[48,6.4,7.7],[56,7.5,8.8],[66,13,14],[100,26,27]];let i=0;while(i<k.length-2&&x>k[i+1][0])i++;const t=Math.min(1,Math.max(0,(x-k[i][0])/(k[i+1][0]-k[i][0])));return[k[i][1]+(k[i+1][1]-k[i][1])*t,k[i][2]+(k[i+1][2]-k[i][2])*t]};
  const XX=M.CORTES;
  const partes={oeste:new T.Group(),tablero:new T.Group(),este:new T.Group()};let nn=0,zona='oeste';
  for(let i=0;i<XX.length-1;i++){const a=XX[i],b=XX[i+1],A=rasante(a),B=rasante(b),za=a<-28?'oeste':a<17?'tablero':'este';if(za!=zona){nn+=cerrar(partes[zona],'calle');zona=za}const ce=(Math.abs(a)<30||a>-45&&a<30)?1:2;
    for(const s of[1,-1]){const[ca,ta]=an(a,s),[cb,tb]=an(b,s),uv=(x,y)=>[x/8.4,y/4.2],nz=(y)=>{const k=-.05*s*Math.min(1,Math.abs(y)/2)*0;return[0,k,1]};
      const q=(...p)=>{const o=s>0?p:[p[1],p[0],p[3],p[2]];return o};
      const P=[[a,0,A+.05],[b,0,B+.05],[b,s*cb,B-.02],[a,s*ca,A-.02]],W=s>0?P:[P[3],P[2],P[1],P[0]];quad('setts',ce,...W,W.map(p=>uv(p[0],p[1])));
      const h=ACERA;let K=[[a,s*ca,A-.03],[b,s*cb,B-.03],[b,s*cb,B+h],[a,s*ca,A+h]];if(s<0)K=[K[1],K[0],K[3],K[2]];quad('slabs',ce,...K,K.map(p=>[p[0]/8+.3,p[2]==A+h||p[2]==B+h?.10:.02]),[.84,.82,.78]);
      let L=[[a,s*ca,A+h],[b,s*cb,B+h],[b,s*tb,B+h],[a,s*ta,A+h]];if(s<0)L=[L[3],L[2],L[1],L[0]];{const v=(x,y)=>{const[c,t]=an(x,s);return LOSA.acera[1]-(LOSA.acera[1]-LOSA.acera[0])*Math.min(1,Math.max(0,(Math.abs(y)-c)/(t-c)))*.98};quad('slabs',ce,...L,L.map(p=>[p[0]/8,v(p[0],p[1])]),[.86,.85,.82])}}}
  nn+=cerrar(partes.este,'calle');
  /* relleno de losa entre los pretiles y los casalicis */
  for(const s of[1,-1]){const z=x=>rasante(x)+ACERA;let L=[[-1.45,s*3.0,z(-1.45)],[1.45,s*3.0,z(1.45)],[1.45,s*3.3,z(1.45)],[-1.45,s*3.3,z(-1.45)]];if(s<0)L=[L[3],L[2],L[1],L[0]];quad('slabs',1,...L,L.map(p=>[p[0]/8,.44+(3.3-Math.abs(p[1]))*.3]))}
  nn+=cerrar(partes.tablero,'calle');g.add(partes.oeste,partes.tablero,partes.este);return{g,tablero:partes.tablero,n:nn}}
/* casalicis: malla de la versión de hoy, con el ancho corregido por las fotos */
const bytes=t=>{const s=atob(t),a=new Uint8Array(s.length);for(let i=0;i<a.length;i++)a[i]=s.charCodeAt(i);return a.buffer};
export const suelta=K=>[K.piezas,bytes(K.d)];
/* deshace el empaquetado en 16 bits y deja cada pieza donde la espera su ficha */
function despliega(K){const J=K.piezas,E=bytes(K.d),B=new ArrayBuffer(K.bytes);let k=0;const u16=n=>{const a=new Uint16Array(E.slice(k,k+n*2));k+=n*2;return a},u8=n=>{const a=new Uint8Array(E,k,n);k+=n;return a};
  for(const o of J){const n=o.v,P=new Float32Array(B,o.p,n*3),p=u16(n*3);for(let i=0;i<p.length;i++)P[i]=o.pm[i%3]+p[i]/65535*o.pr[i%3];const N=new Uint8Array(B,o.nr,n*4),m=u8(n*3);for(let i=0;i<n;i++)N.set(m.subarray(i*3,i*3+3),i*4);
    if(o.uv>=0){const U=new Float32Array(B,o.uv,n*2),q=u16(n*2);for(let i=0;i<q.length;i++)U[i]=o.um[i%2]+q[i]/65535*o.ur[i%2]}if(o.c>=0){const C=new Uint8Array(B,o.c,n*4),c=u8(n*3);for(let i=0;i<n;i++){C.set(c.subarray(i*3,i*3+3),i*4);C[i*4+3]=255}}new Uint16Array(B,o.ix,o.i).set(u16(o.i))}
  return[J,B]}
export function casalicis(K){const[J,B]=despliega(K);
  const P={};let n=0;for(const o of J){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(B,o.p,o.v*3),3));const nn=new T.InterleavedBuffer(new Int8Array(B,o.nr,o.v*4),4);g.setAttribute('normal',new T.InterleavedBufferAttribute(nn,3,0,true));if(o.uv>=0)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(B,o.uv,o.v*2),2));if(o.c>=0){const c=new T.InterleavedBuffer(new Uint8Array(B,o.c,o.v*4),4);g.setAttribute('color',new T.InterleavedBufferAttribute(c,3,0,true))}g.setIndex(new T.BufferAttribute(o.i32?new Uint32Array(B,o.ix,o.i):new Uint16Array(B,o.ix,o.i),1));
    /* la piedra de los casalicis es la misma de la foto: sin juntas, tomada en los tres ejes, con el tono de cada sillar */
    const est=/bernat|maria|gracia|rem/.test(o.n),pie=o.map===0,hoj=o.map===1;g.computeBoundingBox();let vm=1;if(pie){let t=0,n=0;const a=new Uint8Array(B,o.c,o.v*4);for(let i=0;i<o.v;i++){const l=(.3*a[i*4]+.59*a[i*4+1]+.11*a[i*4+2])/255;if(l>.35){t+=l;n++}}vm=n/Math.max(t,1e-3)}
    const m=new T.MeshStandardMaterial({roughness:o.rough,metalness:0,side:o.side?T.DoubleSide:T.FrontSide,shadowSide:T.DoubleSide,vertexColors:o.c>=0,map:o.map!=null&&!pie?tex['c'+o.map]:null,normalMap:o.nrm!=null?tex['c'+o.nrm]:null});if(hoj){m.alphaTest=.5;m.color.setRGB(1.12,1.16,1.22)}if(est)m.color.setRGB(.98,.97,.93);
    efectos(m,{cert:est?2:1,macro:.90,...(pie?{pie:1}:est?{est:1}:hoj?{hoj:1}:{}),al:{value:new T.Vector2(g.boundingBox.max.y,o.n=='zocalo'?1.5:est?1.1:o.n=='pilares'?1.9:.7)},vm:{value:vm}});P[o.n]={g,m,t:o.i/3}}
  const grupo=new T.Group(),sac=[],rem=[];
  for(const s of[1,-1]){const h=new T.Group();h.position.set(0,0,-s*4.03);if(s<0)h.rotation.y=Math.PI;h.name=s>0?'bernat':'germanes';
    for(const k in P){if(/bernat|maria|gracia/.test(k)&&(s>0)!=(k=='bernat'))continue;const at=k=='rem'?[[0,0,-1.185,0],[-1.02,0,.582,2.1],[1.02,0,.582,-2.1],[0,.87,-1.185+1.185,0]]:[[0,0,0,0]];
      for(const a of at){const m=new T.Mesh(P[k].g,P[k].m);m.position.set(a[0],a[1]+(k=='rem'?5.82:0),a[2]);m.rotation.y=a[3];m.castShadow=m.receiveShadow=true;m.name='cas:'+k;h.add(m);n+=P[k].t;if(/bernat|maria|gracia/.test(k))sac.push(m);if(k=='rem')rem.push(m)}}
    grupo.add(h)}
  return{grupo,santos:sac,remates:rem,n}}
