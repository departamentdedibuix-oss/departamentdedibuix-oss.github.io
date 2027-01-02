/* Las barcas del Xúquer: casco de tres tracas solapadas, cuadernas, suelo de tablas, bancadas, regala y remos */
import * as T from 'three';
import {quad,cerrar} from './malla.js';
const mez=(a,b,t)=>a+(b-a)*t,N=12,L=4.3,MV=1.3;
/* forma del casco: t=0 popa, t=1 proa */
const mang=t=>t<.42?.66-.27*((.42-t)/.42)**2:.03+.63*(1-((t-.42)/.58)**2.3),plan=t=>mang(t)*mez(.70,.45,Math.max(0,(t-.55)/.45)),quilla=t=>t<.42?.08*((.42-t)/.42)**2:.17*((t-.42)/.58)**2.5,borda=t=>.45+(t<.42?.07*((.42-t)/.42)**2:.22*((t-.42)/.58)**2);
const U=t=>(t-.5)*L;
/* punto del costado a fracción f de altura; d = hacia fuera */
const lado=(t,f,d=0)=>[plan(t)+(mang(t)-plan(t))*Math.pow(f,.85)+d,quilla(t)+(borda(t)-quilla(t))*f];
function casco(){const g=new T.Group(),c=1,q=(a,b,cc,d,uv,col,no)=>quad('wood2',c,a,b,cc,d,uv,col,no),
  tono=(k,a=1)=>[k*.86*a,k*.83*a,k*.78*a],cara=(a,b,cc,d,w,l,u0,col)=>q(a,b,cc,d,[[u0,0],[u0,l/MV],[u0+w/MV,l/MV],[u0+w/MV,0]],col),ts=Array.from({length:N+1},(_,i)=>i/N),F=[0,.34,.68,1];
  /* normal suave del costado */
  const nor=(t,f,s,d)=>{const e=.02,p=(t,f)=>{const[v,w]=lado(Math.min(1,Math.max(0,t)),f);return[U(t),-s*v,w]},a=p(Math.min(1,t+e),f).map((v,i)=>v-p(Math.max(0,t-e),f)[i]),b=p(t,Math.min(1,f+.1)).map((v,i)=>v-p(t,Math.max(0,f-.1))[i]),n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...n)*s*d;return n.map(v=>v/l)};
  for(const s of[1,-1])for(let i=0;i<N;i++){const a=ts[i],b=ts[i+1],P=(t,f,d)=>{const[v,w]=lado(t,f,d);return[U(t),-s*v,w]},m=(x,y,z,w,uv,col,no)=>s>0?q(x,y,z,w,uv,col,no):q(y,x,w,z,[uv[1],uv[0],uv[3],uv[2]],Array.isArray(col[0])?[col[1],col[0],col[3],col[2]]:col,no&&[no[1],no[0],no[3],no[2]]),l0=a*L/MV,l1=b*L/MV;
      /* tracas por fuera, cada una monta un poco sobre la de abajo */
      for(let k=0;k<3;k++){const u=.07+k*.31+(s>0?.13:0),K=[.50,.64,.60][k];m(P(a,F[k],k?.016:.002),P(b,F[k],k?.016:.002),P(b,F[k+1],.002),P(a,F[k+1],.002),[[u,l0],[u,l1],[u+.16,l1],[u+.16,l0]],[tono(K*(k?.92:.62)),tono(K*(k?.92:.62)),tono(K),tono(K)],[nor(a,F[k],s,1),nor(b,F[k],s,1),nor(b,F[k+1],s,1),nor(a,F[k+1],s,1)]);if(k)m(P(a,F[k],.002),P(b,F[k],.002),P(b,F[k],.016),P(a,F[k],.016),[[u,l0],[u,l1],[u+.01,l1],[u+.01,l0]],tono(.24))}
      /* forro por dentro */
      for(let k=0;k<2;k++){const f0=k*.5,f1=f0+.5,u=.52+k*.2;m(P(b,f0,-.024),P(a,f0,-.024),P(a,f1,-.024),P(b,f1,-.024),[[u,l1],[u,l0],[u+.18,l0],[u+.18,l1]],[tono(k?.58:.34),tono(k?.58:.34),tono(k?.74:.58),tono(k?.74:.58)],[nor(b,f0,s,-1),nor(a,f0,s,-1),nor(a,f1,s,-1),nor(b,f1,s,-1)])}
      /* regala */
      const R=(t,d,h)=>{const[v,w]=lado(t,1,d);return[U(t),-s*Math.max(.004,v),w+h]};m(R(a,.026,.030),R(b,.026,.030),R(b,-.046,.030),R(a,-.046,.030),[[.9,l0],[.9,l1],[.955,l1],[.955,l0]],tono(.94));m(R(a,.026,-.012),R(b,.026,-.012),R(b,.026,.030),R(a,.026,.030),[[.9,l0],[.9,l1],[.93,l1],[.93,l0]],tono(.74));m(R(b,-.046,-.012),R(a,-.046,-.012),R(a,-.046,.030),R(b,-.046,.030),[[.9,l1],[.9,l0],[.93,l0],[.93,l1]],tono(.66))}
  for(let i=0;i<N;i++){const a=ts[i],b=ts[i+1],A=plan(a),B=plan(b),l0=a*L/MV,l1=b*L/MV;
    q([U(a),A,quilla(a)],[U(b),B,quilla(b)],[U(b),-B,quilla(b)],[U(a),-A,quilla(a)],[[0,l0],[0,l1],[B*2/MV,l1],[A*2/MV,l0]],tono(.45));
    /* hondón oscuro y, encima, seis tablas con su junta */
    const f=.085;q([U(a),-A-.02,quilla(a)+f],[U(b),-B-.02,quilla(b)+f],[U(b),B+.02,quilla(b)+f],[U(a),A+.02,quilla(a)+f],[[0,l0],[0,l1],[.3,l1],[.3,l0]],tono(.13));
    if(i<N-1)for(let k=0;k<6;k++){const e=.007,y0=-1+k/3,y1=y0+1/3,z=f+.024,K=.70+.12*Math.sin(k*2.7),A1=A+.012,B1=B+.012,u=k*.17+.03;q([U(a),y0*A1+e,quilla(a)+z],[U(b),y0*B1+e,quilla(b)+z],[U(b),y1*B1-e,quilla(b)+z],[U(a),y1*A1-e,quilla(a)+z],[[u,l0],[u,l1],[u+.16*B/.46,l1],[u+.16*A/.46,l0]],tono(K))}}
  /* cuadernas */
  for(const t of[.10,.24,.38,.52,.66,.79])for(const s of[1,-1]){const e=.021,I=(x,f,d)=>{const[v,w]=lado(t,f,d);return[U(t)+x,-s*v,Math.max(w,quilla(t)+.105)]},m=(a,b,cc,d,col)=>{const uv=[[.2,0],[.24,0],[.24,.34],[.2,.34]];s>0?q(a,b,cc,d,uv,col):q(b,a,d,cc,[uv[1],uv[0],uv[3],uv[2]],col)};
      m(I(e,0,-.062),I(-e,0,-.062),I(-e,1,-.060),I(e,1,-.060),[tono(.55),tono(.55),tono(.84),tono(.84)]);m(I(-e,0,-.062),I(-e,0,-.022),I(-e,1,-.022),I(-e,1,-.060),tono(.50));m(I(e,0,-.022),I(e,0,-.062),I(e,1,-.060),I(e,1,-.022),tono(.56))}
  /* espejo de popa */
  {const t=0,a=lado(t,0,.022),b=lado(t,1,.026),h=.03,x=U(0),o=(e,k)=>[[x+e,a[0],a[1]],[x+e,-a[0],a[1]],[x+e,-b[0],b[1]+h],[x+e,b[0],b[1]+h]],uv=[[.3,0],[.3,a[0]*2/MV],[.68,b[0]*2/MV],[.68,0]],O=o(-.035),I=o(.004);q(...O,uv,[tono(.42),tono(.42),tono(.62),tono(.62)]);q(I[1],I[0],I[3],I[2],[uv[1],uv[0],uv[3],uv[2]],[tono(.36),tono(.36),tono(.68),tono(.68)]);q(O[3],O[2],I[2],I[3],[[.9,0],[.9,.6],[.93,.6],[.93,0]],tono(.9));for(const s of[1,-1]){const k=s>0?[O[0],O[3],I[3],I[0]]:[O[2],O[1],I[1],I[2]];q(...k.reverse(),[[.9,0],[.93,0],[.93,.4],[.9,.4]],tono(.55))}}
  const barra=(a,b,w,h,col)=>{/* listón de a a b, con la veta a lo largo */const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),x=d.map(v=>v/l),n=Math.hypot(x[0],x[1])<.2?[1,0,0]:[-x[1],x[0],0].map(v=>v/Math.hypot(x[0],x[1])),z=[x[1]*n[2]-x[2]*n[1],x[2]*n[0]-x[0]*n[2],x[0]*n[1]-x[1]*n[0]],p=(o,i,j)=>o.map((v,k)=>v+n[k]*i*w/2+z[k]*j*h/2),E=[[-1,-1],[-1,1],[1,1],[1,-1]];
    for(let k=0;k<4;k++){const A=E[k],B=E[(k+1)%4],W=k%2?w:h;cara(p(a,...B),p(b,...B),p(b,...A),p(a,...A),W,l,.1+k*.2,col.map(v=>v*(k==1?1:k==3?.55:.8)))}
    for(const[o,r]of[[a,0],[b,1]]){const Q=E.map(e=>p(o,...e));q(...(r?Q.reverse():Q),[[0,0],[w/MV,0],[w/MV,h/MV],[0,h/MV]],col.map(v=>v*.8))}};
  /* roda de proa, bancadas, escálamos y remos */
  barra([U(1)-.02,0,quilla(1)-.01],[U(1)+.05,0,borda(1)+.07],.075,.085,tono(.62));
  for(const[t,w]of[[.07,.30],[.34,.24],[.63,.24]]){const h=quilla(t)+.315,f=(h-quilla(t))/(borda(t)-quilla(t)),v=lado(t,f,-.026)[0];barra([U(t),-v,h],[U(t),v,h],w,.032,tono(.90))}
  for(const s of[1,-1]){const t=.47;barra([U(t),s*(mang(t)-.01),borda(t)+.02],[U(t),s*(mang(t)-.01),borda(t)+.15],.026,.026,tono(.6))}
  for(const[y0,y1,x]of[[-.20,-.12,-1.55],[.17,.27,-1.42]]){const a=[x,y0,.432],b=[x+2.35,y1,.452];barra(a,b,.036,.036,tono(.98));const d=[b[0]+.50,y1+(y1-y0)*.21,.456];barra(b,d,.125,.018,tono(.94))}
  const n=cerrar(g,'barca');return{g,n}}
/* dos barcas: una varada en la lengua de tierra, como en la postal, y otra a flote junto al Arrabal */
export function barcas(tierra){const grupo=new T.Group(),{g,n}=casco(),rc=new T.Raycaster(),Y=new T.Vector3(0,-1,0),alt=(x,y)=>{rc.set(new T.Vector3(x,30,-y),Y);const h=rc.intersectObject(tierra,true)[0];return h?h.point.y:-99};
  tierra.updateMatrixWorld(true);
  const posa=(x,y,a)=>{/* plano que mejor se ajusta al suelo bajo el fondo; la barca se apoya en lo más alto */const c=Math.cos(a),s=Math.sin(a),S=[];for(const u of[-1.5,-.75,0,.75,1.3])for(const v of[-.4,0,.4])S.push([u,v,alt(x+u*c-v*s,y+u*s+v*c)]);const m=S.reduce((k,p)=>k+p[2],0)/S.length,ub=S.reduce((k,p)=>k+p[0],0)/S.length;let su=0,uu=0,sv=0,vv=0;for(const[u,v,h]of S){su+=(u-ub)*(h-m);uu+=(u-ub)**2;sv+=v*(h-m);vv+=v*v}const i=su/uu,j=sv/vv*.8;let k=-9;for(const[u,v,h]of S)k=Math.max(k,h-(m+i*(u-ub)+j*v)-quilla(u/L+.5));return{z:m-i*ub+k-.045,i,j}};
  const A=new T.Group(),p=posa(-2.6,-23.6,1.15);A.add(...g.children);A.position.set(-2.6,p.z,23.6);A.rotation.set(Math.atan(-p.j),1.15,Math.atan(p.i),'YZX');
  const B=new T.Group();for(const m of A.children){const o=new T.Mesh(m.geometry,m.material);o.castShadow=o.receiveShadow=true;B.add(o)}const bx=12.2,by=-38,f=alt(bx,by);B.position.set(bx,0,-by);B.rotation.y=-1.9;B.userData.nivel=z=>{B.userData.y=Math.max(z-.085,f-.02);B.position.y=B.userData.y;B.userData.flota=z-.085>f+.03};
  B.userData.mece=t=>{if(!B.userData.flota)return;B.position.y=B.userData.y+Math.sin(t*.9)*.008;B.rotation.x=Math.sin(t*.7)*.012;B.rotation.z=Math.sin(t*.53+1)*.006};
  grupo.add(A,B);return{grupo,n:n*2,varada:A,flota:B}}
