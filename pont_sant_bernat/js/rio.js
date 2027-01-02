/* El Xúquer, las orillas, la vegetación y el cielo */
import * as T from 'three';
import {Reflector} from './lib/Reflector.js';
import {perfil,suelo,isla,ISLA,AGUA,rasante,CORTES} from './medidas.js';
import {quad,tri,caja,libre,cerrar,efectos,vuv,azar,tex,U,CERT,V} from './malla.js';
const RU=`float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}`;
/* ------------------------------------------------ cielo: foto real, girada para que el sol caiga donde toca */
export const CIELO={map:{value:null},giro:{value:0},tarde:{value:0},niebla:{value:new T.Color()},brillo:{value:1}};
export const SOLFOTO=.5947; // acimut del sol dentro de la foto, en vueltas
export function cielo(){CIELO.map.value=tex.cielo;const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{...CIELO,dir:U.sol,t:U.t},vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader:`varying vec3 d;uniform sampler2D map;uniform vec3 dir,niebla;uniform float giro,tarde,brillo,t;${RU}
void main(){vec3 v=normalize(d);float a=atan(v.z,v.x);/* las nubes se van moviendo: una vuelta cada hora y cuarto */vec3 c=texture2D(map,vec2(a/6.2831853+giro+t/4500.,clamp(asin(clamp(v.y,0.,1.))/1.5707963,.002,.998))).rgb;c*=brillo;
 c=mix(c,niebla*1.06,smoothstep(.16,.0,v.y)*.62);float s=max(dot(v,dir),0.);c=mix(c,c*vec3(1.28,.90,.62)+vec3(.10,.03,.0),tarde*(1.-.5*smoothstep(0.,.8,v.y)));c+=vec3(1.,.93,.78)*(pow(s,7.)*.07+pow(s,70.)*.20+smoothstep(.9994,.9998,s)*2.5);
 /* sierras al fondo: la de Corbera y les Agulles, al este y sureste */
 float q=a*57.2958;float e=exp(-pow((q-(-8.))/46.,2.)),w=exp(-pow((q-38.)/20.,2.));
 float r1=1.-abs(2.*n2(vec2(a*7.+3.,2.))-1.),r2=1.-abs(2.*n2(vec2(a*19.,7.))-1.);float z=.004+e*(.026+.034*r1*r1+.012*r2)+w*.020*(.6+.6*r2)+.0035*n2(vec2(a*80.,3.))+.0016*n2(vec2(a*310.,8.));
 float mo=1.-smoothstep(z-.0009,z+.0009,v.y),h=clamp(v.y/max(z,.004),0.,1.);float lu=.82+.36*(n2(vec2(a*60.,v.y*260.))-.5)+.30*(n2(vec2(a*17.-v.y*40.,4.))-.5);vec3 mc=mix(vec3(.250,.300,.275)*lu,niebla,.50+.20*(1.-h));c=mix(c,mc,mo*step(0.,v.y+.01));
 float z2=.0035+.010*n2(vec2(a*23.+9.,3.))+.004*n2(vec2(a*120.,5.));c=mix(c,mix(vec3(.17,.20,.12)*(.7+.6*n2(vec2(a*210.,v.y*700.))),niebla,.60),1.-smoothstep(z2-.0006,z2+.0006,v.y));
 c=mix(niebla,c,smoothstep(-.012,.002,v.y));c*=1.+(h2(gl_FragCoord.xy+fract(t)*61.)-.5)*.022;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});const c=new T.Mesh(new T.SphereGeometry(10,48,24),m);c.frustumCulled=false;c.renderOrder=-10;c.name='cielo';return c}
/* ------------------------------------------------ orillas: un perfil barrido a lo largo del cauce */
export function terreno(){const Y=[-900,-400,-240,-215,-190,-168,-150,-136,-123,-112,-102,-93,-85,-77,-70,-63,-57,-51,-46,-41,-36.5,-32,-28,-24,-20.5,-17,-14,-11,-8.5,-6,-4,-2,0,2,4,6.5,9,12,15.5,19,23,28,34,41,49,58,68,80,94,110,128,150,175,205,240,420,900];
  const g=new T.Group(),mat=efectos(new T.MeshStandardMaterial({map:tex.dirt,roughness:1}),{suelo:1,cert:2,macro:.84});let nt=0;
  const malla=(F,f,nom)=>{const p=[],uv=[],a=[],ix=[];F.forEach((r,i)=>r.forEach((q,j)=>{p.push(q[0],q[2],-q[1]);uv.push((q[6]??q[0])/3.4,q[1]/3.4);a.push(q[3],q[4],q[5])}));const m=F[0].length;for(let i=0;i<F.length-1;i++)for(let j=0;j<m-1;j++){const k=i*m+j;f>0?ix.push(k,k+1,k+m+1,k,k+m+1,k+m):ix.push(k,k+m+1,k+1,k,k+m,k+m+1)}
    const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(p,3));b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));b.setAttribute('aP',new T.Float32BufferAttribute(a,3));b.setIndex(ix);b.computeVertexNormals();const o=new T.Mesh(b,mat);o.receiveShadow=true;o.castShadow=nom!='isla';o.name='suelo:'+nom;g.add(o);nt+=ix.length/3};
  const hierba=[.75,.45,.12,.10,.24,.34,.40,.40,.28,.02,0],hum=[0,0,0,0,0,.0,.03,.10,.50,.9,1],canto=[0,0,.12,.30,.48,.52,.42,.30,.25,.3,0],pico=(y,a,b)=>Math.max(0,1-Math.abs(y-(a+b)/2)/((b-a)/2));
  for(const l of[-1,1]){const F=Y.map(y=>{const P=perfil(l,y),z=l<0?.25+1.1*pico(y,-52,-6)+.8*pico(y,3,44):.35+.45*pico(y,-30,-4)+.4*pico(y,4,40);let d=P[2][0];return P.map((q,i)=>{if(i>2)d-=l*Math.hypot(q[0]-P[i-1][0],q[1]-P[i-1][1]);return[q[0],y,q[1],(i<3&&Math.abs(y)>88?Math.max(.55,hierba[i]):hierba[i])*(.75+.5*Math.abs(Math.sin(y*.31+i))),hum[i],canto[i]*z,i<3?q[0]:d]})});malla(F,l<0?1:-1,l<0?'oeste':'este')}
  /* lengua de tierra de la pila */
  const J=[-1.5,-1.16,-.86,-.55,-.2,.2,.55,.86,1.16,1.5],F=[];for(let y=-4.9;y>-77;y-=3.05){let i=0;while(i<ISLA.length-2&&y<ISLA[i+1][0])i++;const a=ISLA[i],b=ISLA[i+1],t=Math.min(1,(y-a[0])/(b[0]-a[0])),c=a[1]+(b[1]-a[1])*t,w=Math.max(.3,a[2]+(b[2]-a[2])*t)*(1+.12*Math.sin(y*.9));F.push(J.map((u,k)=>{const e=k==0||k==9,o=k==1||k==8;return[c+u*w+(e||o?0:.5*Math.sin(y*.5+k)),y,e?AGUA-1.1:o?AGUA-.35:isla(c+u*w,y)+.1*Math.sin(y*1.3+k*2),e||o?0:k==2||k==7?.30:.92,e?1:o?.95:k==2||k==7?.62:.16,k==2||k==7?.34:.12]}))}F.forEach(f=>{let d=0;f.forEach((q,i)=>{if(i)d+=Math.hypot(q[0]-f[i-1][0],q[2]-f[i-1][2]);q[6]=d});const m=d/2;f.forEach(q=>q[6]-=m)});F.push(F[F.length-1].map(q=>[q[0],q[1]-1.5,AGUA-1.5,0,1,0,q[6]]));malla(F,-1,'isla');
  return{g,nt}}
/* ------------------------------------------------ agua: refleja la escena y deja ver el fondo en la orilla */
export function agua(calidad){const r=new Reflector(new T.PlaneGeometry(2400,2400),{textureWidth:calidad?1024:512,textureHeight:calidad?1024:512,clipBias:.02,multisample:calidad?4:0,shader:{name:'rio',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},t:{value:0},onda:{value:null},fondo:{value:null},niv:{value:AGUA},sol:{value:new T.Vector3()},cert:{value:0},luz:{value:1},bajo:{value:new T.Color()}},
  vertexShader:`uniform mat4 textureMatrix;varying vec4 u;varying vec3 w;void main(){u=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse,onda,fondo;uniform float t,cert,luz,niv;uniform vec3 sol,bajo;varying vec4 u;varying vec3 w;${RU}
void main(){vec2 p=w.xz;vec3 v=normalize(cameraPosition-w);float d=length(cameraPosition-w);
 vec2 fu=vec2((p.x+64.)/128.,(-p.y+140.)/256.);float de=step(0.,fu.x)*step(fu.x,1.)*step(0.,fu.y)*step(fu.y,1.);float pr=mix(3.,niv-(texture2D(fondo,fu).r*3.-9.5),de);if(pr<.004)discard;
 float cal=mix(.30,1.,smoothstep(.40,.64,fb(p*.045+vec2(2.,t*.01))));
 vec2 a=texture2D(onda,p*.115+vec2(t*.006,t*.030)).xy*2.-1.,b=texture2D(onda,mat2(.8,-.6,.6,.8)*p*.29+vec2(-t*.012,t*.046)).xy*2.-1.,c0=texture2D(onda,p*.74+vec2(t*.05,t*.10)).xy*2.-1.;
 vec2 g=(a*.55+b*.32+c0*.20*(1./(1.+d*.05)))*cal;vec3 n=normalize(vec3(-g.x*.14,1.,-g.y*.14));
 vec2 q=u.xy/u.w+vec2(g.x*.028,g.y*.050)*(7./(7.+d*.12));vec3 r=texture2D(tDiffuse,q).rgb;
 float f=.022+.978*pow(1.-max(dot(v,n),0.),4.6);
 /* agua verdosa y algo turbia: la luz se pierde con la profundidad */
 float ca=pr/max(.16,v.y)*.75;vec3 tr=exp(-vec3(1.15,.95,1.9)*ca);vec3 ag=mix(vec3(.082,.088,.046),vec3(.128,.120,.068),fb(p*.10))*luz*1.25;
 float li=smoothstep(.58,.72,fb(p*.16+11.))*smoothstep(.42,.58,n2(p*.9))*step(.25,pr)*(1.-smoothstep(1.4,2.6,pr)*.5);
 vec3 c=mix(ag,r*vec3(.95,.95,.90),clamp(f*.98+.055,0.,.95));c=mix(c,vec3(.10,.12,.035)*luz*1.3+r*.10,li*.55);
 vec3 h=normalize(v+sol);c+=vec3(1.,.93,.78)*(pow(max(dot(n,h),0.),900.)*3.2+pow(max(dot(n,h),0.),90.)*.05)*luz;
 float lu=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(.05,.38,.67)*(.25+1.1*lu),cert*.75);
 float al=1.-tr.y*(1.-f)*(1.-li*.5);al=max(al,smoothstep(.0,.05,pr)*.28);al*=smoothstep(.004,.03,pr);
 c=mix(c,bajo,1.-exp(-pow(d*.0011,1.7)));gl_FragColor=vec4(c,mix(al,1.,smoothstep(120.,260.,d)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}});r.material.transparent=true;r.material.depthWrite=false;r.material.uniforms.onda.value=tex.onda;r.material.uniforms.fondo.value=tex.fondo;r.rotation.x=-Math.PI/2;r.position.y=AGUA;r.name='agua';r.renderOrder=1;return r}
/* ------------------------------------------------ árboles con tronco, ramas y ramilletes de hojas */
function tubo(c,P,W,n,k){const v=[],no=[],uv=[],ix=[];let a=null,L=0;for(let i=0;i<P.length;i++){const t=V.uni(V.sub(P[Math.min(i+1,P.length-1)],P[Math.max(i-1,0)]));if(!a)a=V.uni(V.cruz(Math.abs(t[2])>.9?[0,1,0]:[0,0,1],t));let b=V.uni(V.cruz(t,a));a=V.uni(V.cruz(b,t));if(i)L+=Math.hypot(...V.sub(P[i],P[i-1]));for(let j=0;j<=n;j++){const g=j/n*Math.PI*2,x=Math.cos(g),y=Math.sin(g),q=[a[0]*x+b[0]*y,a[1]*x+b[1]*y,a[2]*x+b[2]*y];v.push(V.mas(P[i],q,W[i]));no.push(q);uv.push([j/n*Math.max(1,Math.round(W[0]*6.28/1.1)),L/2.2])}}
  for(let i=0;i<P.length-1;i++)for(let j=0;j<n;j++){const q=i*(n+1)+j;ix.push(q,q+1,q+n+2,q,q+n+2,q+n+1)}libre('bark',c,v,no,uv,ix,[k,k,k*.97])}
const TIPO={platano:{h:['hoja','hoja2'],ang:[.95,.75],hij:[7,4],lon:[.52,.50],gir:[.10,.20],sube:[.02,.05],tr:.34,c:[1,1,1]},olmo:{h:['olmo','mata2'],ang:[.75,.7],hij:[8,4],lon:[.50,.48],gir:[.13,.22],sube:[.03,.02],tr:.30,c:[.95,.95,.95]},chopo:{h:['chopo','chopo2'],ang:[.34,.42],hij:[15,3],lon:[.26,.42],gir:[.05,.14],sube:[.03,.16],tr:.14,c:[.92,.95,.95]},redondo:{h:['chopo2','olmo'],ang:[.85,.7],hij:[9,4],lon:[.46,.46],gir:[.12,.22],sube:[.03,.02],tr:.22,c:[.84,.9,.9]}};
let esf=null;
function hoja(c,p,d,N,s,cel,k,r,v=.8){let w=V.uni([r()-.5,r()-.5,r()-.5]);w=V.uni(V.cruz(d,w));const q=(i,j)=>[p[0]+w[0]*s*i+d[0]*s*j,p[1]+w[1]*s*i+d[1]*s*j,p[2]+w[2]*s*i+d[2]*s*j];const Q=[q(-.5,0),q(.5,0),q(.5,1),q(-.5,1)],nn=esf?Q.map(p=>V.uni([(p[0]-esf[0])/esf[3]+N[0]*.25,(p[1]-esf[1])/esf[3]+N[1]*.25,((p[2]-esf[2])/esf[4])*.9+.34])):N;quad('veg',c,...Q,vuv(cel),k,nn,[v*.4,v*.4,v,v])}
export function arbol(x,y,o){const r=azar((x*131+y*17)|0),Z=(o.z??suelo(x,y))-.15,c=o.c||1,H=o.h,R=o.r,K=TIPO[o.t||'platano'],C=[x,y,Z+H*(.30+.70*K.tr+.28)],s0=(o.s||1.15)*1.42,_=esf=[x,y,Z+H*(.30+.70*K.tr+.28),R,H*.42],den=o.den||1;
  const tr=[],tw=[];let p=[x,y,Z],d=[(r()-.5)*.12,(r()-.5)*.12,1];const nT=6,w0=o.w||H*.021;for(let i=0;i<=nT;i++){tr.push([...p]);tw.push(w0*(1-.74*i/nT)*(i==0?1.35:1));d=V.uni([d[0]+(r()-.5)*.14,d[1]+(r()-.5)*.14,1]);p=V.mas(p,d,H*.86/nT)}tubo(c,tr,tw,7,.95);
  const en=(P,t)=>{const u=t*(P.length-1),i=Math.min(P.length-2,Math.floor(u)),f=u-i;return[P[i].map((v,k)=>v+(P[i+1][k]-v)*f),V.uni(V.sub(P[i+1],P[i]))]};
  const rama=(p0,d0,l,w,niv)=>{const n=niv?3:4,P=[p0],W=[w];let p=p0,d=d0;for(let i=1;i<=n;i++){d=V.uni([d[0]+(r()-.5)*2*K.gir[niv],d[1]+(r()-.5)*2*K.gir[niv],d[2]+(r()-.5)*2*K.gir[niv]+K.sube[niv]]);p=V.mas(p,d,l/n);P.push(p);W.push(w*(1-.72*i/n))}tubo(c,P,W,niv?3:5,.95);
    const pon=(t,e)=>{const[q,dd]=en(P,t),u=[(q[0]-C[0])/R,(q[1]-C[1])/R,(q[2]-C[2])/(H*.42)],N=V.uni([u[0],u[1],u[2]*.8+.42]),k=Math.min(1.08,.66+.34*Math.hypot(...u))*(.9+.2*r()),s=s0*e*(.78+.44*r()),di=V.uni([dd[0]+(r()-.5)*.9,dd[1]+(r()-.5)*.9,dd[2]+(r()-.5)*.9]);hoja(c,V.mas(q,di,-s*.06),di,N,s,K.h[r()<.5?0:1],K.c.map(v=>v*k),r)};
    if(niv<1){const m=K.hij[1];for(let i=0;i<m;i++){const t=.38+.62*(i+.6)/m,[q,dd]=en(P,t),g=i*2.4+r()*1.2;rama(q,gira(dd,K.ang[1]*(.75+.5*r()),g),l*K.lon[1]*(1.15-.45*t)*(.8+.4*r()),w*.42,1)}for(let i=0;i<Math.round(2*den);i++)pon(.72+.28*r(),1)}
    else{const m=Math.round((o.hj||4)*den);for(let i=0;i<m;i++)pon(.25+.75*(i+.7)/m,1)}};
  const gira=(d,a,g)=>{const u=V.uni(V.cruz(d,Math.abs(d[2])>.9?[1,0,0]:[0,0,1])),v=V.cruz(d,u),s=Math.sin(a);return V.uni([d[0]*Math.cos(a)+(u[0]*Math.cos(g)+v[0]*Math.sin(g))*s,d[1]*Math.cos(a)+(u[1]*Math.cos(g)+v[1]*Math.sin(g))*s,d[2]*Math.cos(a)+(u[2]*Math.cos(g)+v[2]*Math.sin(g))*s])};
  const m=K.hij[0];for(let i=0;i<m;i++){const f=(i+.5)/m,t=(K.tr+(1-K.tr)*Math.pow(f,.9))*.97,[q,dd]=en(tr,t),per=o.t=='chopo'?Math.pow(Math.sin(Math.PI*Math.min(1,.16+.84*f)),.7):Math.pow(Math.sin(Math.PI*(.22+.70*f)),.6),l=R*per*(o.t=='chopo'?1.9:1.08)*(.85+.3*r());rama(q,gira(dd,K.ang[0]*(1.12-.55*f),i*2.4+r()*.7),l,w0*.42*(1-.5*f),0)}
  for(let i=0;i<6*den;i++){const N=[(r()-.5)*1.3,(r()-.5)*1.3,1];hoja(c,V.mas(tr[nT],[(r()-.5)*.5,(r()-.5)*.5,-(r())*1.1]),V.uni(N),V.uni(N),s0*.95,K.h[i&1],K.c,r)}}
/* sauce llorón: ramas en arco y cortinas */
export function sauce(x,y,o){esf=null;const r=azar(91),Z=o.z-.2,H=o.h,R=o.r,c=1,tr=[[x,y,Z],[x+.1,y,Z+H*.16],[x+.25,y+.1,Z+H*.34],[x+.3,y+.1,Z+H*.5]];tubo(c,tr,[.46,.34,.30,.24],8,.9);
  for(let i=0;i<9;i++){const a=i*2.4+r()*.5,e=.55+.45*r(),P=[],W=[];for(let j=0;j<=5;j++){const t=j/5,q=t*R*.86*e;P.push([x+.3+Math.cos(a+t*.3)*q,y+.1+Math.sin(a+t*.3)*q,Z+H*(.42+(.50*e+.06)*Math.sin(t*2.0))]);W.push(.15*(1-.85*t)+.012)}tubo(c,P,W,5,.9)}
  for(let i=0;i<o.n;i++){const a=i*2.39996+r()*.3,f=Math.sqrt((i+.5)/o.n),d=f*R,X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d,top=Z+H*(1-.36*Math.pow(f,2.4))+(r()-.5)*.7-(f<.5?r()*1.2:0),l=Math.min(6.4,(top-Z)*(.50+.34*r())*(f>.6?1.06:.9)),s=l/3*(1.05+.35*r())/2,b=a+Math.PI/2+(r()-.5)*1.1,cx=Math.cos(b)*s,cy=Math.sin(b)*s,k=(.80+.26*f+(r()-.5)*.14)*.60,ou=.16*l*f;
    quad('veg',c,[X-cx+Math.cos(a)*ou*.4,Y-cy+Math.sin(a)*ou*.4,top-l],[X+cx+Math.cos(a)*ou*.4,Y+cy+Math.sin(a)*ou*.4,top-l],[X+cx,Y+cy,top],[X-cx,Y-cy,top],vuv('sauce'+(i%3)),[k*.86,k,k*.90],V.uni([Math.cos(a)*f,Math.sin(a)*f,.55]),[1.7,1.7,.15,.15])}
  for(let i=0;i<74;i++){const a=i*2.39996,f=Math.sqrt((i+.5)/74)*.86,N=V.uni([Math.cos(a)*f,Math.sin(a)*f,1.1]);hoja(c,[x+Math.cos(a)*(f*R+1.5),y+Math.sin(a)*(f*R+.9),Z+H*(1-.33*f*f)-.35+(r()-.5)*.5],V.uni([-Math.cos(a+r()-.5),-Math.sin(a+r()-.5),.45]),N,1.25+r()*.7,'sauce'+(i%3),[.44+r()*.14,.52+r()*.14,.47+r()*.1],r)}}
/* árbol lejano: pocas tarjetas grandes */
function lejos(x,y,z,h,R,cel,r){esf=[x,y,z+h*.6,R,h*.38];tubo(3,[[x,y,z-.3],[x+.1,y,z+h*.45]],[.16,.09],4,.9);for(let i=0;i<13;i++){let u,v,w;do{u=r()*2-1;v=r()*2-1;w=r()*2-1}while(u*u+v*v+w*w>1);const p=[x+u*R*.8,y+v*R*.8,z+h*.62+w*h*.36],N=V.uni([u,v,w*.7+.5]),k=.74+.3*Math.hypot(u,v,w);const di=V.uni([u*.6+(r()-.5)*.5,v*.6+(r()-.5)*.5,.75]);hoja(3,V.mas(p,di,-R*.55),di,N,R*1.25,cel,[k,k,k],r)}}
/* naranjo: copa baja y redonda, casi hasta el suelo */
function naranjo(x,y,z,h,R,r){esf=[x,y,z+h*.5,R,h*.5];for(let i=0;i<9;i++){const a=i*2.4+r()*.8,t=i<6?.25+.3*r():.75,f=i<6?.62:.25,n=[Math.cos(a)*f*1.3,Math.sin(a)*f*1.3,i<6?.35:1],k=.60+.26*t+r()*.1,di=V.uni([Math.cos(a)*.35,Math.sin(a)*.35,.9]);hoja(3,[x+Math.cos(a)*R*f,y+Math.sin(a)*R*f,z+h*(i<6?.02:.34)],di,V.uni(n),h*(i<6?.86:.72),i&1?'chopo2':'olmo',[k*.86,k*.92,k*.8],r)}}
export function vegetacion(){const g=new T.Group(),rib=new T.Group(),jun=new T.Group(),tap=new T.Group(),r=azar(5),pc=(x,y,z,t,w,h,k,c=1,v=.5,a=r()*3.14,pie=0)=>{for(const b of[a,a+1.57]){const X=Math.cos(b)*w/2,Y=Math.sin(b)*w/2;const iX=(r()-.5)*.28*h,iY=(r()-.5)*.28*h,ca=k*(.94+.16*r()),cb=k*(.78+.2*r());quad('veg',c,[x-X,y-Y,z-pie],[x+X,y+Y,z-pie],[x+X+iX,y+Y+iY,z+h],[x-X+iX,y-Y+iY,z+h],vuv(t),[[ca*.5,k*.5,cb*.5],[ca*.5,k*.5,cb*.5],[ca,k,cb],[ca,k,cb]],[0,-.25,.95],[0,0,v,v])}};
  /* los que se reconocen en las fotos */
  sauce(17.6,-14.6,{h:12.6,r:4.3,n:104,z:-4.9});arbol(23.1,-30.8,{t:'chopo',h:12.8,r:2.5,c:1,s:1.0,den:1.3});arbol(20.4,-24.4,{t:'redondo',h:3.2,r:1.4,c:1,s:.62,hj:3});
  arbol(-21.4,-38.6,{t:'redondo',h:10.4,r:3.1,c:1,s:1.1,den:1.35});arbol(-20.2,-46.4,{t:'olmo',h:11.6,r:3.5,c:1,s:.95,den:.75});const nR=cerrar(rib,'ribera');
  arbol(-27.5,-67,{t:'olmo',h:8.6,r:3.3,c:2});arbol(-27,-92,{t:'platano',h:9.5,r:3.6,c:2});arbol(-34,-99,{t:'olmo',h:10,r:4,c:2});arbol(-32.6,56,{t:'redondo',h:7,r:2.9,c:2});arbol(-26.8,34,{t:'redondo',h:5,r:2,c:2,hj:3});arbol(13,52,{t:'olmo',h:9.4,r:3.5,c:2});arbol(11,64,{t:'chopo',h:13.4,r:2.4,c:2});arbol(14,72,{t:'platano',h:9,r:3.6,c:2});arbol(8,84,{t:'chopo',h:14,r:2.5,c:2});
  arbol(20.6,15.9,{z:-.9,t:'redondo',h:5.4,r:2.1,c:2,hj:3});
  /* arboleda de la plaza del Arrabal (foto 7) */
  for(const[x,y]of[[63.5,.6],[67,-5.2],[69.5,1.6],[73,-3.4],[76,3.2],[72,-11],[66,8.5],[79.5,-8]])arbol(x,y,{z:rasante(x),t:'platano',h:8+r()*1.6,r:3.2,c:1,w:.19});
  /* huertos y ribera lejana */
  for(let i=0;i<44;i++){const l=r()<.5?-1:1,y=(r()<.5?-1:1)*(92+r()*130),p=perfil(l,y)[2],x=p[0]+l*(1+r()*14);lejos(x,y,p[1]-.3,6+r()*7,2.2+r()*1.6,['hoja','olmo','chopo','chopo2'][r()*4|0],r)}
  /* huertos de naranjos en filas, como los que rodeaban el pueblo */
  const naranjal=(x0,y0,a,nx,ny)=>{const c=Math.cos(a),q=Math.sin(a);for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(r()<.10)continue;const u=i*4.6+(r()-.5)*.7,v=j*4.6+(r()-.5)*.7,x=x0+u*c-v*q,y=y0+u*q+v*c,l=x<(perfil(-1,y)[3][0]+perfil(1,y)[3][0])/2?-1:1,p=perfil(l,y);if(l<0?x>p[2][0]-1:x<p[2][0]+1)continue;const d=Math.abs(x-p[2][0]),z=d<20?p[2][1]+(p[1][1]-p[2][1])*d/20:p[1][1];naranjo(x,y,z-.15,2.7+r()*.8,1.75+r()*.4,r)}};
  naranjal(-46,-196,.35,9,18);naranjal(-64,-134,.2,7,6);naranjal(56,-178,-.25,13,16);naranjal(-58,142,.1,20,6);naranjal(-6,150,.35,12,7);
  for(let i=0;i<34;i++){const x=112+r()*130,y=-110+r()*220;lejos(x,y,-2.6,4.5+r()*5,2.6+r(),['hoja2','olmo','chopo2'][r()*3|0],r)}
  const nA=cerrar(g,'arboles');
  /* carrizo de la foto Bivaldi, matas de las orillas */
  const c=new T.Group(),carr=(cx,cy,rx,ry,n,cc=1)=>{for(let i=0;i<n;i++){const a=r()*6.283,d=Math.sqrt(r())*1.25,x=cx+Math.cos(a)*d*rx,y=cy+Math.sin(a)*d*ry,z=Math.max(AGUA-.35,suelo(x,y)-.1);/* borde irregular y calvas, como crece de verdad */if(z>AGUA+1.1||d>.84+.20*Math.sin(a*3+cx)+.14*Math.sin(a*5-cy)+.10*Math.sin(a*11+cx*2)||Math.sin(x*.55+cy)*Math.sin(y*.47-x*.21+cx)>.84)continue;const n1=.5+.5*Math.sin(x*1.3+y*.7)*Math.sin(x*.6-y*1.1+2),q=r(),e=q<.90,h=(1.35+.95*n1+r()*.75)*(1-.30*d*d);pc(x,y,z,e?'enea'+(i&1):q<.96?'seca':'hierba',e?.50+r()*.34:1.1+r()*.5,h*(e?1:.6),(.66+r()*.42)*(.84+.24*n1),cc,1.3)}};
  carr(-12.5,-99,9.6,8.4,1900);carr(-17,-80,3.8,10.5,620);carr(-3.4,-36,1.3,7,64);carr(-12.6,-30,1,7,80);carr(20.6,-50,1.4,6,100);carr(14,-66,3,5,130);carr(9.3,34,1.2,8,100,2);carr(-25.4,38,1.3,7,100,2);carr(-14.5,-60,1.8,7,160);carr(27.5,-74,1.7,9,150);
  const nJ=cerrar(jun,'juncos');
  /* alfombra de plantas bajas que cubre la lengua de tierra en la foto 1 */
  for(let i=0;i<3600;i++){const y=-5.5-r()*69;let k=0;while(k<ISLA.length-2&&y<ISLA[k+1][0])k++;const A=ISLA[k],B=ISLA[k+1],t=(y-A[0])/(B[0]-A[0]),cx=A[1]+(B[1]-A[1])*t,w=A[2]+(B[2]-A[2])*t,u=r()*2-1,x=cx+u*w*.98;if(Math.abs(x-(cx+w*.28+Math.sin(y*.16)*.5))<.34)continue;const z=isla(x,y);if(z<AGUA-.1||Math.hypot((x+2.6)*.9,y+23.6)<2.6)continue;const s=.42+r()*.5,a=r()*3.14,X=Math.cos(a)*s*.62,Yy=Math.sin(a)*s*.62,k2=.52+r()*.36,h=s*(.42+r()*.3);quad('veg',1,[x-X,y-Yy,z-.05],[x+X,y+Yy,z-.05],[x+X,y+Yy,z+h],[x-X,y-Yy,z+h],vuv(r()<.6?'mata2':r()<.7?'mata':'hierba'),[[k2*.5,k2*.5,k2*.5],[k2*.5,k2*.5,k2*.5],[k2,k2,k2],[k2,k2,k2]],[0,-.2,.98],[0,0,.3,.3])}
  cerrar(tap,'tapiz');tap.visible=false;
  /* ninguna mata dentro de las barcas */
  const barca=(x,y)=>Math.hypot((x+2.6)*.9,y+23.6)<2.9||Math.hypot(x-12.2,y+38)<2.6;
  const tp=u=>u<.30?'hierba':u<.62?'seca':u<.80?'mata':'mata2';
  for(let i=0;i<820;i++){const l=r()<.5?-1:1,y=-95+r()*165,p=perfil(l,y),j=3+r()*4.6,k=j|0,t=j-k,x=p[k][0]+(p[k+1][0]-p[k][0])*t,z=p[k][1]+(p[k+1][1]-p[k][1])*t;if(y>-6&&y<6||barca(x,y))continue;const s=.30+r()*r()*.95,q=tp(r()),m=q[0]=='m';pc(x,y,z-.04,q,s*1.3,m?s*.8:s*.95,.78+r()*.3,2,.5,undefined,m?s*.06:0)}
  for(let i=0;i<430;i++){const q=ISLA[1+(r()*8|0)],y=q[0]-r()*8,x=q[1]+(r()*2-1)*q[2]*.95,z=isla(x,y);if(z<AGUA+.1||barca(x,y))continue;const s=.28+r()*r()*.75,u=r();pc(x,y,z-.04,u<.62?'hierba':'seca',s*1.5,s*.9,.74+r()*.3,2,.5)}
  /* maleza al pie de las casas */
  for(const[a,b,o]of[[[-24.3,-34],[-26.3,-16],1],[[-28.6,10],[-30.2,30],1],[[26.2,-34],[22.8,-26.4],-1],[[22.8,-26.4],[21.6,-19.4],-1],[[12.3,26],[10.8,46],-1],[[-24.6,-62],[-24.2,-51],1]])for(let i=0;i<30;i++){const t=r(),x=a[0]+(b[0]-a[0])*t+o*(.35+r()*.8),y=a[1]+(b[1]-a[1])*t,s=.35+r()*.6,q=tp(r()),m=q[0]=='m';pc(x,y,suelo(x,y)-.05,q,s*1.1,m?s*.85:s,.72+r()*.3,2,.5,undefined,m?s*.06:0)}
  const nM=cerrar(c,'matas');g.add(c,rib,jun,tap);return{grupo:g,matas:c,ribera:rib,juncos:jun,tapiz:tap,n:nA+nM+nR+nJ}}
/* ------------------------------------------------ rocas escaneadas, repartidas por las orillas */
export function rocas(J,B){const g=new T.Group(),r=azar(63),mat=efectos(new T.MeshStandardMaterial({map:tex.roca,roughness:.95}),{cert:2,agua:1,macro:.8}),L=J.map(()=>[]);const pon=(x,y,s,h=0)=>{const z=suelo(x,y);L[r()*J.length|0].push([x,y,z-s*(.10+.12*r())+h,s,r()*6.28,(r()-.5)*.5,.75+.5*r()])};
  const ban=(l,y0,y1,j0,j1,n,a,b)=>{for(let i=0;i<n;i++){const y=y0+r()*(y1-y0),p=perfil(l,y),j=j0+r()*(j1-j0),k=j|0,t=j-k;pon(p[k][0]+(p[k+1][0]-p[k][0])*t,y,a+(b-a)*r()*r()*r())}};
  ban(-1,-50,-8,4,8.3,54,.16,1.3);ban(-1,4,16,4.4,8.6,34,.35,2.3);ban(-1,14,44,4,8.3,38,.2,1.7);ban(1,-40,-6,4.4,8.3,30,.16,1.1);ban(1,4,46,4,8.3,26,.2,1.2);ban(-1,-95,-52,6,8.3,14,.2,.9);ban(1,-95,-42,5,8.3,20,.2,1.1);
  for(let i=0;i<22;i++){const q=ISLA[1+(r()*8|0)];pon(q[1]+(r()<.5?-1:1)*q[2]*(.8+r()*.3),q[0]-r()*6,.14+r()*r()*.6)}
  for(let i=0;i<14;i++){const s=r()<.5?-1:1;pon(s*(2.3+r()*1.6)*(r()<.5?1:.4),(r()<.5?-1:1)*(4.2+r()*2.2),.3+r()*.7)}
  let n=0;const M=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();J.forEach((o,i)=>{const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(new Float32Array(B,o.p,o.v*3),3));b.setAttribute('normal',new T.BufferAttribute(new Float32Array(B,o.n,o.v*3),3));b.setAttribute('uv',new T.BufferAttribute(new Float32Array(B,o.u,o.v*2),2));b.setIndex(new T.BufferAttribute(new Uint16Array(B,o.x,o.i),1));
    const m=new T.InstancedMesh(b,mat,L[i].length);L[i].forEach((t,k)=>{e.set(t[5],t[4],t[5]*.6);q.setFromEuler(e);M.compose(new T.Vector3(t[0],t[2],-t[1]),q,new T.Vector3(t[3],t[3]*t[6],t[3]));m.setMatrixAt(k,M)});m.castShadow=m.receiveShadow=true;m.name='roca';m.computeBoundingSphere();g.add(m);n+=L[i].length*o.i/3});return{grupo:g,n}}
/* sombras de contacto: degradados pegados al suelo al pie de muros y pretiles */
export function contacto(){const c=document.createElement('canvas');c.width=4;c.height=64;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.55,'rgba(0,0,0,.18)');g.addColorStop(1,'rgba(0,0,0,.62)');x.fillStyle=g;x.fillRect(0,0,4,64);const t=new T.CanvasTexture(c),p=[],u=[],ix=[];let n=0;
  const q=(a,b,w,dz=.012)=>{const A=(s,y)=>p.push(s[0],s[2]+dz,-y);const s=Math.sign(w);p.push(a[0],a[2]+dz,-a[1],b[0],b[2]+dz,-b[1],b[0],b[2]+dz,-(b[1]-w),a[0],a[2]+dz,-(a[1]-w));u.push(0,0,1,0,1,1,0,1);w<0?ix.push(n,n+1,n+2,n,n+2,n+3):ix.push(n,n+2,n+1,n,n+3,n+2);n+=4};
  const z=(x,a)=>rasante(x)+(a?.13:0),E=(a,b)=>[a,...CORTES.filter(x=>x>a&&x<b),b],S=(a,b,y,w,k,d)=>{const X=E(a,b);for(let i=0;i<X.length-1;i++){const Y=t=>Array.isArray(y)?y[0]+(y[1]-y[0])*(X[i+t]-a)/(b-a):y;q([X[i],Y(0),z(X[i],k)],[X[i+1],Y(1),z(X[i+1],k)],w,d)}};
  for(const s of[1,-1]){S(-27.5,-1.45,s*3.05,s*.5,1);S(1.45,17,s*3.05,s*.5,1);S(-1.45,1.45,s*3.2,s*.45,1,.016);S(-27.5,17.4,s*1.95,s*.2,0,-.008)}
  S(-54,-31,4.75,.8,1);S(20.5,33,[4.5,4.1],.8,1);S(33,60,[4.1,3.3],.8,1);S(-54,-31,-4.5,-.8,1);S(20,27,[-4.4,-4.8],-.8,1);S(27,56,[-4.8,-8.8],-.8,1);
  const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(p,3));b.setAttribute('uv',new T.Float32BufferAttribute(u,2));b.setIndex(ix);const m=new T.Mesh(b,new T.MeshBasicMaterial({map:t,color:0x000000,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,fog:false}));m.name='contacto';m.renderOrder=2;return m}
/* relleno de 1966 y esquema de la avenida de hoy: una lámina que sube entre las dos orillas */
export function avenida(){const grupo=new T.Group(),Y=[-240,-190,-150,-125,-100,-80,-62,-50,-40,-32,-24,-16,-8,0,8,16,24,34,44,60,70,80,90,100,115,135,170,240],ej=y=>{const a=perfil(-1,y)[3][0],b=perfil(1,y)[3][0];return[a,(a+b)/2,b]};
  const banda=(f,mat,n,e=3.4)=>{const p=[],u=[],a=[],ix=[],w=f(0).length;Y.forEach(y=>f(y).forEach(([x,h])=>{p.push(x,h,-y);u.push(x/e,y/e);a.push(0,.10,.55)}));for(let i=0;i<Y.length-1;i++)for(let j=0;j<w-1;j++){const k=i*w+j;ix.push(k,k+1,k+w+1,k,k+w+1,k+w)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('aP',new T.Float32BufferAttribute(a,3));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,mat);m.receiveShadow=true;m.name='avenida:'+n;return m};
  const t=banda(y=>{const[a,c,b]=ej(y);return[[a-5,-.12],[c-6,0],[c+6,-.02],[b+5,-.85]]},efectos(new T.MeshStandardMaterial({map:tex.dirt,roughness:1}),{suelo:1,cert:2,macro:.84}),'tierra');grupo.add(t);
  /* la avenida de hoy, en esquema: dos calzadas, paseo central y aceras */
  const h=new T.Group(),pl=(c,m)=>efectos(new T.MeshStandardMaterial({color:c,map:m?tex[m]:null,roughness:.95}),{cert:3,macro:.9,...(m?{mamp:1}:{})}),losa=pl('#d9d2c4','ashlar2'),asf=pl('#5d5d60','canto'),ray=pl('#e8e4da');
  const s=(o,z0)=>y=>{const[a,c,b]=ej(y),k=Math.min(1,Math.max(0,(Math.abs(y-2)-9)/30)),q=c*k;return o.map(d=>[q+d,z0-.02*Math.abs(d)*(d>0?1.6:.4)])};
  h.add(banda(s([-16.5,-13.6],.1),losa,'acera',5),banda(s([-13.6,-6.8],.03),asf,'calzada',1.6),banda(s([-6.8,6.8],.11),losa,'paseo',5),banda(s([6.8,13.6],.03),asf,'calzada',1.6),banda(s([13.6,16.5],.1),losa,'acera',5),banda(s([-10.28,-10.12],.05),ray,'raya'),banda(s([10.12,10.28],.05),ray,'raya'));
  h.visible=false;grupo.add(h);return{grupo,tierra:t,hoy:h}}
